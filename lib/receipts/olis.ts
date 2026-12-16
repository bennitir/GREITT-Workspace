/** Compatibility entry point; all parsing and validation live in the shared reader. */
import { tryParseStructuredReceipt } from "./reading/detailed-reader";
export { OLIS_TEMPLATE } from "./reading/detailed-layout";
export { isOlisText } from "./reading/suppliers";
export function tryParseOlisReceipt(input: { pages: string[]; onReview?: (reason: string) => void }) {
  return tryParseStructuredReceipt({ ...input, legacyOlis: true });
}
