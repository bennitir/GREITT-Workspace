import test from "node:test";
import assert from "node:assert/strict";
import { readImageCrop, saveImageCrop } from "./image-crop-preference";

test("confirmed crop follows refreshed signed URLs, but never another company or changed image dimensions", () => {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "window", { configurable: true, value: { location: { origin: "http://localhost:3126" } } });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  } });
  const source = "https://storage.example/object/sign/fylgiskjol/5/immutable.jpg?token=old";
  const crop = { x: 100, y: 20, width: 300, height: 900 };
  saveImageCrop(source, 600, 1000, crop);
  assert.deepEqual(readImageCrop(source.replace("old", "new"), 600, 1000), crop);
  assert.equal(readImageCrop(source.replace("/5/", "/6/"), 600, 1000), null);
  assert.equal(readImageCrop(source, 601, 1000), null);
  saveImageCrop(source, 600, 1000, { ...crop, width: 1000 });
  assert.equal(readImageCrop(source, 600, 1000), null);
  saveImageCrop(source, 600, 1000, null);
  assert.equal(readImageCrop(source, 600, 1000), null);
  values.set([...values.keys()][0] ?? "unused", "invalid json");
  assert.equal(readImageCrop(source, 600, 1000), null);
  Reflect.deleteProperty(globalThis, "window");
  Reflect.deleteProperty(globalThis, "localStorage");
});
