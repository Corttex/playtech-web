import { prisma } from "@/lib/db/prisma";
import importedProducts from "@/data/imported-products.json";

export interface UnifiedCatalogProduct {
  id: string;
  sku: string;
  title: string;
  storefrontTitle: string;
  category: string;
  baseSalePrice: number;
  bfSalePrice: number;
  compareAtPrice: number;
  stockQuantity: number;
  imageUrl: string;
  gallery: string[];
  shortDescription: string;
  description: string;
}

/**
 * Carrega os produtos da fonte única: PostgreSQL (Prisma) primeiro,
 * com fallback automático para imported-products.json caso o banco esteja vazio/indisponível.
 */
export async function loadUnifiedProducts(): Promise<UnifiedCatalogProduct[]> {
  try {
    const dbProducts = await prisma.product.findMany({
      where: { isActive: true },
      include: { images: true, category: true },
      orderBy: { createdAt: "desc" },
    });

    if (dbProducts.length > 0) {
      return dbProducts.map((p) => {
        const imgs = p.images.map((i) => i.url).filter(Boolean);
        return {
          id: p.id,
          sku: p.sku,
          title: p.storefrontTitle || p.invoiceTitle,
          storefrontTitle: p.storefrontTitle || p.invoiceTitle,
          category: p.category?.name || "Eletrônicos & Tecnologia",
          baseSalePrice: Number(p.baseSalePrice || 0),
          bfSalePrice: Number(p.bfSalePrice || p.baseSalePrice || 0),
          compareAtPrice: Number(p.compareAtPrice || p.baseSalePrice || 0),
          stockQuantity: p.stockPhysical ?? 0,
          imageUrl: imgs[0] || "",
          gallery: imgs,
          shortDescription: p.shortHeadline || "",
          description: p.descriptionHtml || p.shortHeadline || p.storefrontTitle || "",
        };
      });
    }
  } catch {
    // Fallback silencioso para o catálogo JSON estático
  }

  const list = Array.isArray(importedProducts) ? (importedProducts as any[]) : [];
  return list.map((p) => ({
    id: String(p.id || p.sku || ""),
    sku: String(p.sku || p.id || ""),
    title: String(p.storefrontTitle || p.title || ""),
    storefrontTitle: String(p.storefrontTitle || p.title || ""),
    category: String(p.category || "Eletrônicos & Tecnologia"),
    baseSalePrice: Number(p.baseSalePrice || 0),
    bfSalePrice: Number(p.bfSalePrice || p.baseSalePrice || 0),
    compareAtPrice: Number(p.compareAtPrice || p.baseSalePrice || 0),
    stockQuantity: Number(p.stockQuantity ?? 1),
    imageUrl: String(p.imageUrl || (Array.isArray(p.gallery) ? p.gallery[0] : "") || ""),
    gallery: Array.isArray(p.gallery) ? p.gallery : [],
    shortDescription: String(p.shortDescription || ""),
    description: String(p.description || p.shortDescription || p.storefrontTitle || ""),
  }));
}
