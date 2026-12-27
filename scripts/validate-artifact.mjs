import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { assets } from "./assets.mjs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const config = JSON.parse(await readFile(resolve(projectRoot, "vercel.json"), "utf8"));
const output = resolve(projectRoot, config.outputDirectory);
assert.deepEqual((await readdir(output)).sort(), assets, "Unexpected Vercel output files");
assert(assets.includes("index.html"), "Missing Vercel entry point");
for (const file of assets) {
  assert.deepEqual(await readFile(resolve(output, file)), await readFile(resolve(projectRoot, file)), file);
}
for (const route of ["/api/race", "/api/duel"]) {
  const endpoint = await import(pathToFileURL(resolve(projectRoot, "." + route + ".js")));
  assert.equal(typeof endpoint.default.fetch, "function");
  const response = await endpoint.default.fetch(new Request("https://pixel.test" + route));
  assert.equal(response.status, 405);
  assert(!config.rewrites?.some(rule => rule.source === route));
}
console.log("Vercel output matches all " + assets.length + " browser assets and both room routes are configured");

const workerPath = resolve(projectRoot, "dist/server/index.js");
const source = await readFile(workerPath, "utf8");

// A data URL forces ESM parsing even though the generated output has no package.json.
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  "function",
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

console.log("Artifact is valid ESM and exports default.fetch");
