import { prepareReceiptAiContext, ReceiptAiBlocked } from "@/lib/receipts/ai-policy";
import { readingWorkSnapshot } from "@/lib/receipts/reading-work-snapshot";
import { lockDocumentIdentityCompany } from "@/lib/receipts/document-instance-service";
import { prisma } from "@/lib/prisma";
import { recordAiUsage } from "@/lib/ai/usage";
import { resolveCanonicalInsightEntity } from "@/lib/insight/entity-identity";

import {
  analyzeDocumentForInsight,
  type InsightDocumentAnalysisResult,
} from "@/lib/insight/document-analyzer";

import {
  claimNextInsightProcessingItem,
  completeInsightProcessingItem,
  failInsightProcessingItem,
  recoverStaleInsightProcessingItems,
} from "@/lib/insight/processing-service";

type ProcessNextInsightItemOptions = {
  jobId?: number;
};

type RunInsightWorkerOptions = {
  jobId?: number;
  maxItems?: number;
};

function cleanWorkerError(
  error: unknown,
) {
  if (error instanceof Error) {
    return error.message.slice(0, 4000);
  }

  if (typeof error === "string") {
    return error.slice(0, 4000);
  }

  return "Óþekkt villa í Innsýn-worker.";
}

function parseOptionalDate(
  value: string | null,
) {
  if (!value) {
    return null;
  }

  const parsed = new Date(
    `${value}T00:00:00.000Z`,
  );

  if (
    Number.isNaN(parsed.getTime())
  ) {
    return null;
  }

  return parsed;
}

function buildSemanticSource(
  processingVersion: string,
) {
  return `AI_INNSYN:${processingVersion}`;
}

async function findOrCreateInsightEntity(
  tx: Parameters<
    Parameters<
      typeof prisma.$transaction
    >[0]
  >[0],
  input: {
    companyId: number;
    processingVersion: string;
    processingItemId: number;

    entity: {
      entityType: string;
      name: string;
      identifierType: string | null;
      identifierValue: string | null;
      confidence: number;
    };
  },
) {
  const {
    companyId,
    processingVersion,
    processingItemId,
    entity,
  } = input;

  const resolved = await resolveCanonicalInsightEntity(tx, {
    companyId,
    entityType: entity.entityType,
    name: entity.name,
    identifierType: entity.identifierType,
    identifierValue: entity.identifierValue,
    relationshipStatus: "UNCONFIRMED",
    metadata: {
      source: buildSemanticSource(processingVersion),
      processingVersion,
      firstSeenProcessingItemId: processingItemId,
      aiConfidence: entity.confidence,
    },
  });

  return resolved.entity;
}

async function persistInsightAnalysis(
  input: {
    expectedSnapshot: string;
    companyId: number;
    requestedById:
      | number
      | null;
    jobId: number;
    itemId: number;
    receiptId: number;
    documentId:
      | number
      | null;
    processingVersion: string;
    analysis:
      InsightDocumentAnalysisResult;
  },
) {
  const {
    companyId,
    requestedById,
    jobId,
    itemId,
    receiptId,
    documentId,
    processingVersion,
    analysis,
  } = input;

  const source =
    buildSemanticSource(
      processingVersion,
    );

  return prisma.$transaction(
    async (tx) => {
      await lockDocumentIdentityCompany(tx, companyId);
      if ((await readingWorkSnapshot(tx, receiptId)) !== input.expectedSnapshot) throw new Error("Fylgiskjalið breyttist í vinnslu. Nýrri vinna bókara er varðveitt.");
      /*
       * ENDURVINNSLA
       *
       * Ef sama processingVersion er keyrt aftur
       * á sama skjal eigum við ekki að safna
       * tvöföldum AI-staðreyndum.
       *
       * Við eyðum AÐEINS gögnum sem þessi
       * Innsýn-útgáfa hefur sjálf búið til.
       *
       * Við snertum ekki:
       * - bókun,
       * - voucherNumber,
       * - disposition,
       * - staðfest tengsl,
       * - eða semantic gögn frá öðrum source.
       */
      await tx.insightFact.deleteMany({
        where: {
          companyId,
          receiptId,
          documentId,
          source,
        },
      });

      await tx.documentEntityLink.deleteMany({
        where: {
          receiptId,
          documentId,
          source,
        },
      });

      let entityLinkCount = 0;

      const persistedEntities: Array<{
        id: number;
        entityType: string;
        name: string;
        identifierType: string | null;
        identifierValue: string | null;
        confidence: number;
      }> = [];

      for (
        const detectedEntity
        of analysis.entities
      ) {
        const entity =
          await findOrCreateInsightEntity(
            tx,
            {
              companyId,
              processingVersion,
              processingItemId:
                itemId,

              entity: {
                entityType:
                  detectedEntity.entityType,

                name:
                  detectedEntity.name,

                identifierType:
                  detectedEntity.identifierType,

                identifierValue:
                  detectedEntity.identifierValue,

                confidence:
                  detectedEntity.confidence,
              },
            },
          );

        persistedEntities.push({
          id: entity.id,
          entityType: entity.entityType,
          name: entity.name,
          identifierType: entity.identifierType,
          identifierValue: entity.identifierValue,
          confidence: detectedEntity.confidence,
        });

        /*
         * Ekki yfirskrifa eldri eða staðfest
         * DocumentEntityLink ef sama tenging
         * er þegar til frá öðrum source.
         */
        const existingLink =
          await tx.documentEntityLink.findFirst({
            where: {
              receiptId,
              documentId,
              entityId:
                entity.id,
              role:
                detectedEntity.role,
            },
          });

        if (!existingLink) {
          await tx.documentEntityLink.create({
            data: {
              receiptId,
              documentId,
              entityId:
                entity.id,

              role:
                detectedEntity.role,

              confidence:
                detectedEntity.confidence,

              source,
            },
          });

          entityLinkCount += 1;
        }
      }

      /*
       * VARFÆRIN ENTITY -> ENTITY TENGING
       *
       * Fyrsta deterministic reglan tengir tryggingarskírteini
       * við ökutæki þegar skráningarnúmer ökutækisins kemur
       * skýrt fram í heiti tryggingarskírteinisins.
       *
       * Við ályktum EKKI tengingu eingöngu af því að tvær
       * einingar komi fyrir í sama skjali. AI má því ekki
       * para saman tryggingu og bíl án sterks auðkennis.
       *
       * Tengingin er PROPOSED þar til notandi/bókari hefur
       * staðfest hana.
       */
      let entityRelationCount = 0;

      const normalizeRegistrationNumber = (value: string) =>
        value
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "");

      const vehicles = persistedEntities.filter(
        (entity) =>
          entity.entityType === "VEHICLE" &&
          entity.identifierType === "REGISTRATION_NUMBER" &&
          entity.identifierValue,
      );

      const insurancePolicies = persistedEntities.filter(
        (entity) =>
          entity.entityType === "INSURANCE_POLICY",
      );

      for (const policy of insurancePolicies) {
        const normalizedPolicyName =
          normalizeRegistrationNumber(policy.name);

        for (const vehicle of vehicles) {
          const registrationNumber =
            normalizeRegistrationNumber(
              vehicle.identifierValue ?? "",
            );

          if (
            !registrationNumber ||
            !normalizedPolicyName.includes(registrationNumber)
          ) {
            continue;
          }

          const confidence = Math.min(
            policy.confidence,
            vehicle.confidence,
          );

          const relationMetadata = {
            processingVersion,
            processingItemId: itemId,
            matchMethod:
              "POLICY_NAME_CONTAINS_REGISTRATION_NUMBER",
            registrationNumber:
              vehicle.identifierValue,
          };

          const existingRelation =
            await tx.insightEntityRelation.findUnique({
              where: {
                fromEntityId_toEntityId_relationType: {
                  fromEntityId: policy.id,
                  toEntityId: vehicle.id,
                  relationType: "INSURES",
                },
              },
            });

          if (!existingRelation) {
            await tx.insightEntityRelation.create({
              data: {
                fromEntityId: policy.id,
                toEntityId: vehicle.id,
                relationType: "INSURES",
                status: "PROPOSED",
                source,
                confidence,
                metadata: relationMetadata,
              },
            });

            entityRelationCount += 1;
            continue;
          }

          /*
           * AI má aðeins endurnýja eigin óstaðfesta
           * tillögu. CONFIRMED, REJECTED og tengingar
           * frá öðrum source eru varðveittar óbreyttar.
           */
          if (
            existingRelation.status === "PROPOSED" &&
            existingRelation.source === source
          ) {
            await tx.insightEntityRelation.update({
              where: {
                id: existingRelation.id,
              },
              data: {
                confidence,
                metadata: relationMetadata,
              },
            });

            entityRelationCount += 1;
          }
        }
      }

      /*
       * DETERMINISTIC FACT -> VEHICLE TENGING
       *
       * 1. Sterkasta reglan:
       *    Ef fact nefnir nákvæmlega eitt skráningarnúmer
       *    ökutækis sem þegar var greint/vistað úr sama skjali,
       *    tengjum við factið beint við það VEHICLE entity.
       *
       * 2. Eins-bíls samhengi:
       *    Ef nákvæmlega eitt ökutæki kemur fyrir í skjalinu má
       *    tengja facts sem greinilega lýsa ökutækinu eða gjöldum
       *    þess við það ökutæki, þótt fastanúmerið sé ekki
       *    endurtekið í hverju facti.
       *
       * Almenn skjala-/greiðslufacts, svo sem gjalddagi,
       * eindagi, keyrsludagur, seðilnúmer og greiðsluháttur,
       * eru ekki tengd við ökutækið eingöngu vegna eins-bíls
       * samhengis.
       */
      const singleVehicleEntityId =
        vehicles.length === 1
          ? vehicles[0]?.id ?? null
          : null;

      const isSingleVehicleContextFact = (fact: {
        factType: string;
        label: string;
      }) => {
        if (!singleVehicleEntityId) {
          return false;
        }

        if (
          fact.factType === "FEE" ||
          fact.factType === "ASSET_IDENTIFIER"
        ) {
          return true;
        }

        const normalizedLabel =
          fact.label
            .trim()
            .toLocaleLowerCase("is-IS");

        const vehicleDetailLabels = new Set([
          "tegund ökutækis",
          "árgerð ökutækis",
          "eiginþyngd ökutækis",
          "co2-losun",
          "eldsneyti",
        ]);

        return vehicleDetailLabels.has(
          normalizedLabel,
        );
      };

      const findVehicleEntityIdForFact = (fact: {
        factType: string;
        label: string;
        valueText: string | null;
      }) => {
        const searchableText = [
          fact.label,
          fact.valueText ?? "",
        ]
          .join(" ")
          .toUpperCase();

        const matchedVehicleIds = new Set<number>();

        for (const vehicle of vehicles) {
          const registrationNumber =
            normalizeRegistrationNumber(
              vehicle.identifierValue ?? "",
            );

          if (!registrationNumber) {
            continue;
          }

          const normalizedSearchableText =
            normalizeRegistrationNumber(
              searchableText,
            );

          if (
            normalizedSearchableText.includes(
              registrationNumber,
            )
          ) {
            matchedVehicleIds.add(vehicle.id);
          }
        }

        if (matchedVehicleIds.size === 1) {
          return [...matchedVehicleIds][0] ?? null;
        }

        if (
          matchedVehicleIds.size === 0 &&
          isSingleVehicleContextFact({
            factType: fact.factType,
            label: fact.label,
          })
        ) {
          return singleVehicleEntityId;
        }

        return null;
      };

      let factCount = 0;

      for (
        const fact
        of analysis.facts
      ) {
        const matchedVehicleEntityId =
          findVehicleEntityIdForFact({
            factType: fact.factType,
            label: fact.label,
            valueText: fact.valueText,
          });

        await tx.insightFact.create({
          data: {
            companyId,
            receiptId,
            documentId,

            /*
             * Aðeins deterministic VEHICLE samsvörun er
             * tengd sjálfkrafa. Önnur facts haldast ótengd
             * þar til jafn örugg matching-regla er til.
             */
            entityId: matchedVehicleEntityId,
            eventId: null,

            factType:
              fact.factType,

            label:
              fact.label,

            numberValue:
              fact.valueNumber,

            textValue:
              fact.valueText,

            dateValue:
              parseOptionalDate(
                fact.valueDate,
              ),

            booleanValue:
              null,

            unit:
              fact.unit,

            currency: null,

            periodStart:
              parseOptionalDate(
                fact.periodStart,
              ),

            periodEnd:
              parseOptionalDate(
                fact.periodEnd,
              ),

            confidence:
              fact.confidence,

            source,

            metadata: {
              processingVersion,
              processingItemId:
                itemId,
            },
          },
        });

        factCount += 1;
      }

      /*
       * FinancialEventCandidate er vísvitandi
       * EKKI breytt í FinancialEvent hér.
       *
       * Áður þarf matching-lag sem getur
       * ákvarðað hvort:
       *
       * reikningur
       * greiðsluseðill
       * greiðslustaðfesting
       * bankahreyfing
       *
       * lýsi sama fjárhagsatburði.
       *
       * Þangað til er candidate varðveitt
       * í resultMetadata vinnsluatriðisins.
       */

      await tx.auditEvent.create({
        data: {
          companyId,

          userId:
            requestedById,

          entityType:
            documentId != null
              ? "AiDetectedDocument"
              : "Receipt",

          entityId:
            documentId ??
            receiptId,

          action:
            "PERSIST_INSIGHT_ANALYSIS",

          parentEntityType:
            "InsightProcessingJob",

          parentEntityId:
            jobId,

          source,

          description:
            "Innsýn-greining varðveitt án breytinga á bókun.",

          metadata: {
            processingVersion,
            processingItemId:
              itemId,

            detectedEntities:
              analysis.entities.length,

            createdEntityLinks:
              entityLinkCount,

            insightFacts:
              factCount,

            entityRelations:
              entityRelationCount,

            hasFinancialEventCandidate:
              analysis.financialEventCandidate !==
              null,
          },
        },
      });

      return {
        entityLinkCount,
        entityRelationCount,
        factCount,
      };
        },
    {
      timeout: 30_000,
    },
  );
}

export async function processNextInsightItem(
  options: ProcessNextInsightItemOptions = {},
) {
  const item =
    await claimNextInsightProcessingItem(
      options.jobId,
    );

  if (!item) {
    return {
      processed: false as const,
      item: null,
    };
  }

  const insightStartedAt = Date.now();

  try {
    if (
      !item.receipt.filePath &&
      !item.receipt.storagePath
    ) {
      throw new Error(
        `Fylgiskjal ${item.receiptId} er ekki með tengt frumskjal.`,
      );
    }

    const company =
      await prisma.company.findUnique({
        where: {
          id: item.job.companyId,
        },

        select: {
          id: true,
          name: true,
          vatNumber: true,
          vatRegistered: true,
          rskRegisteredActivities:
            true,
          activeActivities: true,
        },
      });

    if (!company) {
      throw new Error(
        `Fyrirtæki ${item.job.companyId} fannst ekki.`,
      );
    }

    /*
     * Öryggisvörn gegn því að job/item
     * fari óvart yfir fyrirtækjamörk.
     */
    if (
      item.receipt.companyId !==
      company.id
    ) {
      throw new Error(
        "Innsýn-vinnsluatriði og fylgiskjal tilheyra ekki sama fyrirtæki.",
      );
    }

    if (
      item.document &&
      item.document.receiptId !==
        item.receiptId
    ) {
      throw new Error(
        "Greint skjal tilheyrir ekki réttu fylgiskjali.",
      );
    }

    const expectedSnapshot = await readingWorkSnapshot(prisma, item.receiptId);
    const jobMetadata = item.job.metadata as Record<string, unknown> | null;
    const aiContext = await prepareReceiptAiContext(item.receiptId, "INSIGHT", item.job.requestedById,
      typeof jobMetadata?.aiConsentId === "number" ? jobMetadata.aiConsentId : null);
    aiContext.attemptId = `INSIGHT_ITEM:${item.id}`;
    if (typeof jobMetadata?.aiPolicyVersion === "number" && jobMetadata.aiPolicyVersion !== aiContext.policyVersion) throw new ReceiptAiBlocked("POLICY_CHANGED");
    const analysis =
      await analyzeDocumentForInsight({
        aiContext,
        filePath:
          item.receipt.filePath ?? "",

        storagePath:
          item.receipt.storagePath,

        sourceText:
          item.receipt.sourceText,

        processingVersion:
          item.processingVersion,

        company: {
          name:
            company.name,

          vatNumber:
            company.vatNumber,

          vatRegistered:
            company.vatRegistered,

          rskRegisteredActivities:
            company.rskRegisteredActivities,

          activeActivities:
            company.activeActivities,
        },

        existingDocument:
          item.document
            ? {
                documentId:
                  item.document.id,

                pageNumber:
                  item.document.pageNumber,

                merchantName:
                  item.document.merchantName,

                merchantKennitala:
                  item.document.merchantKennitala,

                date:
                  item.document.date,

                receiptNumber:
                  item.document.receiptNumber,

                totalAmount:
                  item.document.totalAmount,

                summary:
                  item.document.summary,

                documentType:
                  item.document.documentType,

                documentRole:
                  item.document.documentRole,
              }
            : null,
      });

    await recordAiUsage({
      companyId: company.id,
      userId: item.job.requestedById,
      receiptId: item.receiptId,
      action: "INSIGHT_DOCUMENT_ANALYSIS",
      pipelineStage: "INSIGHT_DEEP",
      operationKey: `INSIGHT:${item.documentId ?? `RECEIPT-${item.receiptId}`}:${item.processingVersion}`,
      model: analysis.usage.model,
      usage: {
        inputTokens: analysis.usage.inputTokens,
        cachedInputTokens: analysis.usage.cachedInputTokens,
        outputTokens: analysis.usage.outputTokens,
        totalTokens: analysis.usage.totalTokens,
      },
      durationMs: Date.now() - insightStartedAt,
      metadata: {
        processingVersion: item.processingVersion,
        jobId: item.jobId,
        itemId: item.id,
        documentId: item.documentId,
      },
    }).catch((usageError) => {
      console.error("Ekki tókst að skrá AI-kostnað Innsýnar:", usageError);
    });

    const persisted =
      await persistInsightAnalysis({
        expectedSnapshot,
        companyId:
          company.id,

        requestedById:
          item.job.requestedById,

        jobId:
          item.jobId,

        itemId:
          item.id,

        receiptId:
          item.receiptId,

        documentId:
          item.documentId,

        processingVersion:
          item.processingVersion,

        analysis,
      });

    const completion =
      await completeInsightProcessingItem({
        itemId:
          item.id,

        resultMetadata: {
          processingVersion:
            analysis.processingVersion,

          document: {
            merchantName:
              analysis.document.merchantName,

            merchantKennitala:
              analysis.document.merchantKennitala,

            date:
              analysis.document.date,

            receiptNumber:
              analysis.document.receiptNumber,

            totalAmount:
              analysis.document.totalAmount,

            pageNumber:
              analysis.document.pageNumber,

            summary:
              analysis.document.summary,

            documentType:
              analysis.document.documentType,

            documentRole:
              analysis.document.documentRole,

            classificationConfidence:
              analysis.document
                .classificationConfidence,
          },

          entities:
            analysis.entities.map(
              (entity) => ({
                entityType:
                  entity.entityType,

                name:
                  entity.name,

                identifierType:
                  entity.identifierType,

                identifierValue:
                  entity.identifierValue,

                role:
                  entity.role,

                confidence:
                  entity.confidence,
              }),
            ),

          facts:
            analysis.facts.map(
              (fact) => ({
                factType:
                  fact.factType,

                label:
                  fact.label,

                valueText:
                  fact.valueText,

                valueNumber:
                  fact.valueNumber,

                valueDate:
                  fact.valueDate,

                unit:
                  fact.unit,

                periodStart:
                  fact.periodStart,

                periodEnd:
                  fact.periodEnd,

                confidence:
                  fact.confidence,
              }),
            ),

          financialEventCandidate:
            analysis.financialEventCandidate
              ? {
                  eventType:
                    analysis
                      .financialEventCandidate
                      .eventType,

                  description:
                    analysis
                      .financialEventCandidate
                      .description,

                  date:
                    analysis
                      .financialEventCandidate
                      .date,

                  amount:
                    analysis
                      .financialEventCandidate
                      .amount,

                  currency:
                    analysis
                      .financialEventCandidate
                      .currency,

                  confidence:
                    analysis
                      .financialEventCandidate
                      .confidence,
                }
              : null,

          persisted: {
            entityLinks:
              persisted.entityLinkCount,

            entityRelations:
              persisted.entityRelationCount,

            facts:
              persisted.factCount,
          },

          usage: {
            model:
              analysis.usage.model,

            inputTokens:
              analysis.usage.inputTokens,

            cachedInputTokens:
              analysis.usage
                .cachedInputTokens,

            outputTokens:
              analysis.usage.outputTokens,

            totalTokens:
              analysis.usage.totalTokens,
          },
        },
      });

    return {
      processed: true as const,
      success: true as const,

      itemId:
        item.id,

      jobId:
        item.jobId,

      analysis,
      persisted,
      completion,
    };
  } catch (error) {
    const errorMessage =
      cleanWorkerError(error);

    if (!(error instanceof ReceiptAiBlocked)) await recordAiUsage({
      companyId: item.job.companyId,
      userId: item.job.requestedById,
      receiptId: item.receiptId,
      action: "INSIGHT_DOCUMENT_ANALYSIS",
      pipelineStage: "INSIGHT_DEEP",
      operationKey: `INSIGHT:${item.documentId ?? `RECEIPT-${item.receiptId}`}:${item.processingVersion}`,
      model: "gpt-5.6",
      durationMs: Date.now() - insightStartedAt,
      success: false,
      errorMessage,
      metadata: {
        processingVersion: item.processingVersion,
        jobId: item.jobId,
        itemId: item.id,
        documentId: item.documentId,
      },
    }).catch(() => undefined);

    try {
      const failure =
        await failInsightProcessingItem({
          itemId:
            item.id,

          errorMessage,

          resultMetadata: {
            processingVersion:
              item.processingVersion,

            aiBlocked: error instanceof ReceiptAiBlocked,
            workerError:
              errorMessage,
          },
        });

      return {
        processed: true as const,
        success: false as const,

        itemId:
          item.id,

        jobId:
          item.jobId,

        error:
          errorMessage,

        failure,
      };
    } catch (
      failureError
    ) {
      /*
       * Ef jafnvel skráning FAILED stöðu bregst
       * eigum við að kasta villunni áfram.
       *
       * Þá liggur item áfram í gagnagrunni og
       * má greina sem fast/stale PROCESSING
       * síðar.
       */
      const failureMessage =
        cleanWorkerError(
          failureError,
        );

      throw new Error(
        `${errorMessage} Ekki tókst heldur að merkja vinnsluatriðið FAILED: ${failureMessage}`,
      );
    }
  }
}

export async function runInsightWorker(
  options: RunInsightWorkerOptions = {},
) {
  const maxItems =
    options.maxItems ?? 1;

  if (
    !Number.isInteger(maxItems) ||
    maxItems <= 0
  ) {
    throw new Error(
      "maxItems verður að vera jákvæð heiltala.",
    );
  }

  /*
   * Endurheimtum fyrst PROCESSING atri??i sem hafa
   * seti?? f??st lengur en stale-m??rkin.
   *
   * ??etta gerist ????ur en worker claim-ar n??sta item.
   */
  const recovery =
    await recoverStaleInsightProcessingItems({
      jobId: options.jobId,
    });

  const results: Awaited<
    ReturnType<
      typeof processNextInsightItem
    >
  >[] = [];

  for (
    let index = 0;
    index < maxItems;
    index += 1
  ) {
    const result =
      await processNextInsightItem({
        jobId:
          options.jobId,
      });

    results.push(result);

    if (!result.processed) {
      break;
    }

    /*
     * Villa í einu skjali stöðvar ekki bunkann.
     *
     * Næsta item er tekið óháð success/failure.
     */
  }

  return {
    recovery,

    processedItems:
      results.filter(
        (result) =>
          result.processed,
      ).length,

    succeededItems:
      results.filter(
        (result) =>
          result.processed &&
          "success" in result &&
          result.success === true,
      ).length,

    failedItems:
      results.filter(
        (result) =>
          result.processed &&
          "success" in result &&
          result.success === false,
      ).length,

    results,
  };
}
