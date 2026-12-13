import fs from "node:fs";
import path from "node:path";

const PRODUCTS_CSV = "c:\\Users\\Corttex\\Desktop\\produtos.csv";
const CONTACTS_CSV = "c:\\Users\\Corttex\\Desktop\\contatos.csv";
const PROJECT_ROOT = process.cwd();
const PRODUCTS_JSON = path.join(PROJECT_ROOT, "src", "data", "imported-products.json");
const CUSTOMERS_JSON = path.join(PROJECT_ROOT, "src", "data", "imported-customers.json");

function parseSemicolonCsv(content) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ";") {
        row.push(field.trim());
        field = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = "";
        i++;
      } else if (ch === "\n") {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }
  return rows;
}

function toNumber(val, fallback = 0) {
  if (!val) return fallback;
  const normalized = val.replace(/\./g, "").replace(",", ".");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : fallback;
}

// 1. Import Products (prioritize existing with photos, avoid duplicates by SKU)
const existingProducts = fs.existsSync(PRODUCTS_JSON)
  ? JSON.parse(fs.readFileSync(PRODUCTS_JSON, "utf8"))
  : [];

const productBySku = new Map();
for (const p of existingProducts) {
  const key = String(p.sku || "").trim().toUpperCase();
  if (key) productBySku.set(key, p);
}

let addedProducts = 0;
let skippedDuplicateProducts = 0;
let updatedPhotoProducts = 0;

if (fs.existsSync(PRODUCTS_CSV)) {
  const raw = fs.readFileSync(PRODUCTS_CSV, "utf8");
  const rows = parseSemicolonCsv(raw);
  const headers = rows[0] || [];
  const idx = (name) => headers.indexOf(name);

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length < 5) continue;

    const sku = (r[idx("Código")] || "").trim();
    const situacao = (r[idx("Situação")] || "").trim();
    if (!sku || (situacao && situacao.toLowerCase() !== "ativo")) continue;

    const skuKey = sku.toUpperCase();
    const urlsRaw = (r[idx("URL Imagens Externas")] || "").trim();
    const csvGallery = urlsRaw
      ? urlsRaw.split(/[|,;\s]+/).filter((u) => u.startsWith("http"))
      : [];

    const existing = productBySku.get(skuKey);
    if (existing) {
      const hasPhoto = Boolean(existing.imageUrl && existing.imageUrl.startsWith("http"));
      if (!hasPhoto && csvGallery.length > 0) {
        existing.imageUrl = csvGallery[0];
        existing.gallery = csvGallery;
        updatedPhotoProducts++;
      } else {
        skippedDuplicateProducts++;
      }
      continue;
    }

    const title = (r[idx("Descrição")] || sku).trim();
    const basePrice = toNumber(r[idx("Preço")], 0);
    const costPrice = toNumber(r[idx("Preço de custo")], 0);
    const stockQuantity = Math.max(0, Math.round(toNumber(r[idx("Estoque")], 0)));
    const category = (r[idx("Grupo de produtos")] || r[idx("Categoria do produto")] || "Diversos").trim() || "Diversos";

    const newProduct = {
      id: (r[idx("ID")] || sku).trim(),
      sku,
      title,
      storefrontTitle: title,
      category,
      baseSalePrice: basePrice,
      bfSalePrice: basePrice,
      compareAtPrice: basePrice > 0 ? Number((basePrice * 1.15).toFixed(2)) : 0,
      costPrice,
      stockQuantity,
      bfSoldPercent: 0,
      imageUrl: csvGallery[0] || "",
      gallery: csvGallery,
      shortDescription: (r[idx("Descrição Curta")] || "").trim(),
      description: (r[idx("Descrição Complementar")] || "").trim(),
      ncm: (r[idx("NCM")] || "").trim(),
    };

    productBySku.set(skuKey, newProduct);
    addedProducts++;
  }

  fs.writeFileSync(PRODUCTS_JSON, JSON.stringify(Array.from(productBySku.values()), null, 2), "utf8");
}

// 2. Import Customers (deduplicate by CPF/CNPJ or Email)
const customerMap = new Map();
let skippedCustomers = 0;

if (fs.existsSync(CONTACTS_CSV)) {
  const raw = fs.readFileSync(CONTACTS_CSV, "utf8");
  const rows = parseSemicolonCsv(raw);
  const headers = rows[0] || [];
  const idx = (name) => headers.indexOf(name);

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length < 5) continue;

    const name = (r[idx("Nome")] || "").trim();
    const doc = (r[idx("CNPJ / CPF")] || "").replace(/\D/g, "");
    const email = (r[idx("E-mail")] || "").trim().toLowerCase();

    if (!name || name.toLowerCase() === "consumidor final") {
      skippedCustomers++;
      continue;
    }

    const dedupKey = doc || email || name.toLowerCase();
    if (customerMap.has(dedupKey)) {
      skippedCustomers++;
      continue;
    }

    customerMap.set(dedupKey, {
      id: (r[idx("ID")] || dedupKey).trim(),
      name,
      document: (r[idx("CNPJ / CPF")] || "").trim(),
      personType: (r[idx("Tipo pessoa")] || "Pessoa Física").trim(),
      email,
      phone: (r[idx("Celular")] || r[idx("Fone")] || "").trim(),
      address: {
        street: (r[idx("Endereço")] || "").trim(),
        number: (r[idx("Número")] || "").trim(),
        complement: (r[idx("Complemento")] || "").trim(),
        neighborhood: (r[idx("Bairro")] || "").trim(),
        zip: (r[idx("CEP")] || "").trim(),
        city: (r[idx("Cidade")] || "").trim(),
        state: (r[idx("UF")] || "").trim(),
      },
      customerSince: (r[idx("Cliente desde")] || "").trim(),
    });
  }

  fs.writeFileSync(CUSTOMERS_JSON, JSON.stringify(Array.from(customerMap.values()), null, 2), "utf8");
}

console.log(
  JSON.stringify(
    {
      products: {
        totalAfter: productBySku.size,
        added: addedProducts,
        updatedPhotos: updatedPhotoProducts,
        skippedDuplicates: skippedDuplicateProducts,
      },
      customers: {
        totalImported: customerMap.size,
        skippedOrDuplicates: skippedCustomers,
      },
    },
    null,
    2
  )
);
