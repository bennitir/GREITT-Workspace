/** Applies only to the new deterministic table path. Existing documents keep
 * their established policy. A payment row may represent one partial payment,
 * but cannot be used to settle a larger statement/invoice by absolute amount. */
export function isTableMovement(metadata: unknown): boolean {
  return Boolean(metadata && typeof metadata === "object" && !Array.isArray(metadata) && (metadata as {tableRow?:{version?:string}}).tableRow?.version === "TABLE_ROW_V1");
}
export function tableBankMatchAllowed(metadata: unknown, bankAmount: string | number) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return true;
  const row=(metadata as {tableRow?:{version?:string;kind?:string;draft?:{cashDirection?:string}}}).tableRow;
  if(row?.version!=="TABLE_ROW_V1")return true;
  if(!["PAYMENT","REFUND"].includes(row.kind??""))return false;
  const amount=Number(bankAmount);
  if(!Number.isSafeInteger(amount)||amount===0)return false;
  return row.draft?.cashDirection==="IN" ? amount>0 : row.draft?.cashDirection==="OUT" ? amount<0 : false;
}
