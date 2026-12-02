import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "golden");
const required = ["id", "topic", "question", "expectedAnswer", "keyPoints"];
let errors = 0;
let count = 0;
const ids = new Set();

for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  let data;
  try {
    data = JSON.parse(readFileSync(join(dir, file), "utf8"));
  } catch (e) {
    console.error(`FAIL ${file}: invalid JSON — ${e.message}`);
    errors++;
    continue;
  }

  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    console.error(`FAIL ${file}: missing questions[]`);
    errors++;
    continue;
  }

  for (const q of data.questions) {
    count++;
    const label = `${file}#${q.id ?? "?"}`;
    for (const field of required) {
      const v = q[field];
      const empty =
        v === undefined ||
        v === null ||
        (typeof v === "string" && v.trim() === "") ||
        (Array.isArray(v) && v.length === 0);
      if (empty) {
        console.error(`FAIL ${label}: empty or missing "${field}"`);
        errors++;
      }
    }
    if (q.keyPoints && (!Array.isArray(q.keyPoints) || q.keyPoints.length < 2)) {
      console.error(`FAIL ${label}: keyPoints needs at least 2 entries`);
      errors++;
    }
    if (ids.has(q.id)) {
      console.error(`FAIL ${label}: duplicate id across golden set`);
      errors++;
    }
    ids.add(q.id);
  }
  console.log(`OK   ${file}: ${data.questions.length} questions`);
}

console.log(`\n${count} questions total, ${errors} error(s).`);
if (count < 30) {
  console.error("FAIL: golden set must have at least 30 questions (NFR/acceptance).");
  process.exit(1);
}
process.exit(errors > 0 ? 1 : 0);
