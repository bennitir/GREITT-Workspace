import { assertReceiptContent, assertReceiptSize } from "./file-limits";
import { isTableFile } from "./table-source";
import { readTableSource } from "./table-reader";

// Server-only extension of the existing media boundary. Never pass a workbook
// to the image/PDF validator or trust a client-supplied MIME as evidence.
export function validateReceiptUpload(file: Pick<File, "name" | "size" | "type">, bytes: Uint8Array) {
  if (!isTableFile(file.name)) return { contentType: assertReceiptContent(file, bytes), table: null };
  assertReceiptSize(file.size);
  if (file.size !== bytes.length) throw new Error("Skráarstærð passar ekki við innihald.");
  const xlsx = /\.xlsx$/i.test(file.name);
  const contentType = xlsx ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "text/csv";
  const mime = file.type.split(";", 1)[0].trim().toLowerCase();
  if (mime && ![contentType, "application/octet-stream", ...(xlsx ? [] : ["text/plain", "application/vnd.ms-excel"])].includes(mime)) throw new Error("Skráartegund passar ekki við endinguna.");
  return { contentType, table: readTableSource(file.name, bytes) };
}
