const fs = require("fs");
const path = require("path");

const assets = ["opentool.json"];
const srcDir = path.join(__dirname, "..", "src");
const distDir = path.join(__dirname, "..", "dist");

fs.mkdirSync(distDir, { recursive: true });

for (const asset of assets) {
  fs.copyFileSync(path.join(srcDir, asset), path.join(distDir, asset));
}
