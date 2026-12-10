const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");

function loadTypeScript(relativePath) {
  const file = path.join(root, relativePath);
  const source = fs.readFileSync(file, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const module = { exports: {} };
  new Function("exports", "require", "module", output)(module.exports, require, module);
  return module.exports;
}

const { CATEGORY_ITEMS } = loadTypeScript("lib/items.ts");
const { SHOP_CATEGORIES, SERVICE_CATEGORIES } = loadTypeScript("lib/categories.ts");
const productsById = new Map();
for (const [categoryId, items] of Object.entries(CATEGORY_ITEMS)) {
  for (const item of items) {
    if (!productsById.has(item.id)) {
      productsById.set(item.id, {
        id: item.id,
        name_en: item.en,
        name_hi: item.hi,
        unit: item.unit,
        icon: item.icon,
        category: categoryId,
      });
    }
  }
}

const catalog = {
  version: 1,
  locale: ["en", "hi"],
  shop_categories: SHOP_CATEGORIES,
  service_categories: SERVICE_CATEGORIES,
  products: Array.from(productsById.values()),
};
const outputPath = path.join(root, "public", "catalog.json");
fs.writeFileSync(outputPath, `${JSON.stringify(catalog)}\n`, "utf8");
console.log(`Exported ${catalog.products.length} products and ${catalog.service_categories.length} service categories to public/catalog.json`);
