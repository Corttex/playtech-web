import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function cleanStr(val) {
  if (val == null) return "";
  return Array.from(String(val))
    .filter((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      return cp !== 0 && !(cp >= 0xd800 && cp <= 0xdfff);
    })
    .join("");
}

function safeSlice(val, maxLen) {
  return Array.from(cleanStr(val)).slice(0, maxLen).join("");
}

function slugify(str) {
  return cleanStr(str || "item")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function main() {
  const dataDir = path.join(process.cwd(), "src", "data");
  const productsPath = path.join(dataDir, "imported-products.json");
  const customersPath = path.join(dataDir, "imported-customers.json");

  // 1. Seed Products + Categories
  if (fs.existsSync(productsPath)) {
    const products = JSON.parse(fs.readFileSync(productsPath, "utf8"));
    let prodCount = 0;

    for (const p of products) {
      const catName = p.category || "Diversos";
      const catSlug = slugify(catName) || "diversos";

      const category = await prisma.category.upsert({
        where: { slug: catSlug },
        update: {},
        create: { name: catName, slug: catSlug },
      });

      const sku = String(p.sku || p.id).trim();
      const prodSlug = `${slugify(p.storefrontTitle || p.title || sku)}-${slugify(sku)}`.slice(0, 120);

      const saved = await prisma.product.upsert({
        where: { sku },
        update: {
          storefrontTitle: cleanStr(p.storefrontTitle || p.title || sku),
          baseSalePrice: Number(p.baseSalePrice || 0),
          bfSalePrice: p.bfSalePrice ? Number(p.bfSalePrice) : null,
          compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
          costPrice: Number(p.costPrice || 0),
          stockPhysical: Number(p.stockQuantity || 0),
          ncm: p.ncm ? cleanStr(p.ncm) : null,
        },
        create: {
          sku,
          invoiceTitle: safeSlice(p.title || p.storefrontTitle || sku, 120),
          storefrontTitle: cleanStr(p.storefrontTitle || p.title || sku),
          slug: prodSlug,
          shortHeadline: p.shortDescription ? safeSlice(p.shortDescription, 200) : null,
          descriptionHtml: cleanStr(p.description || ""),
          technicalSpecsJson: {},
          costPrice: Number(p.costPrice || 0),
          baseSalePrice: Number(p.baseSalePrice || 0),
          bfSalePrice: p.bfSalePrice ? Number(p.bfSalePrice) : null,
          compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
          stockPhysical: Number(p.stockQuantity || 0),
          weightKg: 0.3,
          lengthCm: 15,
          widthCm: 15,
          heightCm: 10,
          ncm: p.ncm ? cleanStr(p.ncm) : null,
          categoryId: category.id,
        },
      });

      const gallery = Array.isArray(p.gallery) && p.gallery.length > 0 ? p.gallery : p.imageUrl ? [p.imageUrl] : [];
      if (gallery.length > 0) {
        const existingImgs = await prisma.productImage.count({ where: { productId: saved.id } });
        if (existingImgs === 0) {
          await prisma.productImage.createMany({
            data: gallery
              .filter((u) => typeof u === "string" && u.startsWith("http"))
              .map((url, idx) => ({
                productId: saved.id,
                url,
                position: idx,
                isThumbnail: idx === 0,
              })),
          });
        }
      }
      prodCount++;
    }
    console.log(`Produtos sincronizados no PostgreSQL: ${prodCount}`);
  }

  // 2. Seed Customers
  if (fs.existsSync(customersPath)) {
    const customers = JSON.parse(fs.readFileSync(customersPath, "utf8"));
    let custCount = 0;

    for (const c of customers) {
      const email = (c.email || `${c.id}@cliente.playtechbr.com.br`).toLowerCase();
      const doc = c.document ? c.document.trim() : null;

      await prisma.customer.upsert({
        where: { email },
        update: {
          name: c.name,
          phone: c.phone || null,
          addressJson: c.address || {},
        },
        create: {
          externalId: String(c.id),
          name: c.name,
          email,
          document: doc,
          personType: c.personType || "Pessoa Física",
          phone: c.phone || null,
          addressJson: c.address || {},
        },
      });
      custCount++;
    }
    console.log(`Clientes sincronizados no PostgreSQL: ${custCount}`);
  }
}

main()
  .catch((err) => {
    console.error("Erro no seed PostgreSQL:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
