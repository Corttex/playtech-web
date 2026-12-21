import { MetadataRoute } from "next";
import importedProducts from "@/data/imported-products.json";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://playtechbr.com.br";
  const now = new Date();
  const products = Array.isArray(importedProducts) ? (importedProducts as any[]) : [];

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/ofertas`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/politica-de-devolucao`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/privacidade`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: `${baseUrl}/termos`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: `${baseUrl}/llms.txt`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${baseUrl}/api/feeds/google-merchant.xml`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
  ];

  // Categorias reais extraídas do catálogo
  const categorySet = new Set<string>();
  for (const prod of products) {
    if (prod?.category && typeof prod.category === "string") {
      categorySet.add(prod.category.trim());
    }
  }

  const categoryRoutes: MetadataRoute.Sitemap = Array.from(categorySet).map((cat) => ({
    url: `${baseUrl}/?categoria=${encodeURIComponent(cat)}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  // Todos os produtos do catálogo
  const productRoutes: MetadataRoute.Sitemap = products
    .filter((prod) => prod && (prod.sku || prod.id))
    .map((prod) => ({
      url: `${baseUrl}/?produto=${encodeURIComponent(String(prod.sku || prod.id))}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
