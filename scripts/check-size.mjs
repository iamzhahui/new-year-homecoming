import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
const root = process.argv[2] || "public";
let max = 0;
for (const file of readdirSync(root, { recursive: true })) {
  const size = statSync(join(root, file)).size;
  max = Math.max(max, size);
  if (size > 25 * 1024 ** 2) {
    console.error(file, size, "over 25 MiB");
    process.exitCode = 1;
  }
}
console.log(root, "largest entry", max, "bytes");
