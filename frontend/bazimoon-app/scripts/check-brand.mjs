import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const oldBrand = /\bnightfall\b|نایت[‌ ]?فال/i;

function checkFile(path) {
  if (oldBrand.test(readFileSync(path, "utf8"))) {
    console.error(`${path} contains the former brand name. Use Bazimoon or بازیمون.`);
    process.exitCode = 1;
  }
}

function checkDirectory(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!["bin", "obj", "node_modules"].includes(entry.name)) checkDirectory(path);
    } else if (/\.(tsx?|cs|resx)$/.test(entry.name)) {
      checkFile(path);
    }
  }
}

checkDirectory("src/i18n");
checkFile("src/admin/i18n.tsx");
checkDirectory("../../src");
