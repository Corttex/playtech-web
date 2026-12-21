import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

const SITE_SETTING_KEY = "env_overrides";

const ALLOWED_KEYS = new Set([
  "NEXT_PUBLIC_GA4_ID",
  "NEXT_PUBLIC_GTM_ID",
  "NEXT_PUBLIC_GOOGLE_ADS_ID",
  "NEXT_PUBLIC_META_PIXEL_ID",
  "META_CAPI_ACCESS_TOKEN",
  "META_AD_ACCOUNT_ID",
  "META_ACCESS_TOKEN",
  "GOOGLE_ADS_CUSTOMER_ID",
  "GA4_PROPERTY_ID",
  "NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN",
  "CLOUDFLARE_ZONE_ID",
  "CLOUDFLARE_API_TOKEN",
  "CORREIOS_USER",
  "CORREIOS_ACCESS_CODE",
  "CORREIOS_POSTING_CARD",
  "CORREIOS_CEP_ORIGEM",
  "ASAAS_WEBHOOK_TOKEN",
  "AURIONMAIL_API_URL",
  "AURIONMAIL_API_KEY",
  "EMAIL_DOMAIN",
  "EMAIL_NOREPLY",
  "EMAIL_PEDIDOS",
  "EMAIL_ATENDIMENTO",
  "EMAIL_EMPRESAS",
  "EMAIL_COMERCIAL",
  "GOOGLE_SITE_VERIFICATION",
  "META_DOMAIN_VERIFICATION",
  "MERCADO_LIVRE_APP_ID",
  "MERCADO_LIVRE_CLIENT_SECRET",
  "MERCADO_LIVRE_ACCESS_TOKEN",
  "MERCADO_LIVRE_REFRESH_TOKEN",
  "SHOPEE_PARTNER_ID",
  "SHOPEE_PARTNER_KEY",
  "SHOPEE_SHOP_ID",
  "SHOPEE_ACCESS_TOKEN",
  "AMAZON_CLIENT_ID",
  "AMAZON_CLIENT_SECRET",
  "AMAZON_REFRESH_TOKEN",
  "AMAZON_SELLER_ID",
  "AMAZON_MARKETPLACE_ID",
]);

function getEnvLocalPath(): string {
  return path.join(process.cwd(), ".env.local");
}

function readEnvFile(filePath: string): Map<string, string> {
  const map = new Map<string, string>();
  try {
    if (!fs.existsSync(filePath)) return map;
    const content = fs.readFileSync(filePath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      map.set(key, val);
    }
  } catch {}
  return map;
}

async function readDbOverrides(): Promise<Record<string, string>> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: SITE_SETTING_KEY } });
    if (row?.valueJson && typeof row.valueJson === "object" && !Array.isArray(row.valueJson)) {
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(row.valueJson as Record<string, unknown>)) {
        if (ALLOWED_KEYS.has(k) && typeof v === "string") {
          out[k] = v;
        }
      }
      return out;
    }
  } catch {}
  return {};
}

function isPublicKey(key: string): boolean {
  return (
    key.startsWith("NEXT_PUBLIC_") ||
    key.startsWith("EMAIL_") ||
    key === "CLOUDFLARE_ZONE_ID" ||
    key === "CORREIOS_USER" ||
    key === "CORREIOS_POSTING_CARD" ||
    key === "CORREIOS_CEP_ORIGEM" ||
    key === "AURIONMAIL_API_URL"
  );
}

function maskValue(key: string, value: string): string {
  if (!value) return "";
  if (isPublicKey(key)) return value;
  if (value.length <= 6) return "••••••";
  return `••••••${value.slice(-4)}`;
}

export async function GET() {
  try {
    const envPath = getEnvLocalPath();
    const fileMap = readEnvFile(envPath);
    const dbMap = await readDbOverrides();

    // Hidrata process.env com overrides do banco se ainda não estiverem definidos
    for (const [k, v] of Object.entries(dbMap)) {
      if (v && !process.env[k]) {
        process.env[k] = v;
      }
    }

    const status: Record<string, { configured: boolean; isPublic: boolean; preview: string }> = {};
    for (const key of ALLOWED_KEYS) {
      const val = dbMap[key] || fileMap.get(key) || process.env[key] || "";
      status[key] = {
        configured: Boolean(val && val.trim().length > 0),
        isPublic: isPublicKey(key),
        preview: maskValue(key, val),
      };
    }

    return NextResponse.json({
      ok: true,
      envFileExists: fs.existsSync(envPath),
      keys: status,
      readOnlyNotice:
        "Em produção (Coolify/Docker), as chaves salvas aqui ficam persistidas no banco PostgreSQL e aplicadas imediatamente no servidor.",
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao ler configurações" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const values = body?.values as Record<string, unknown> | undefined;
    if (!values || typeof values !== "object") {
      return NextResponse.json({ ok: false, error: "Envie o objeto values." }, { status: 400 });
    }

    const updates: [string, string][] = [];
    for (const [k, raw] of Object.entries(values)) {
      if (!ALLOWED_KEYS.has(k)) continue;
      if (typeof raw !== "string") continue;
      const clean = raw.trim();
      if (/[\r\n]/.test(clean)) {
        return NextResponse.json(
          { ok: false, error: `Valor inválido para ${k} (quebra de linha não permitida).` },
          { status: 400 }
        );
      }
      updates.push([k, clean]);
    }

    if (updates.length === 0) {
      return NextResponse.json({ ok: false, error: "Nenhuma chave válida enviada." }, { status: 400 });
    }

    const savedKeys: string[] = [];
    const currentDb = await readDbOverrides();
    const nextDb: Record<string, string> = { ...currentDb };

    for (const [key, val] of updates) {
      nextDb[key] = val;
      process.env[key] = val;
      savedKeys.push(key);
    }

    // 1. Persiste no PostgreSQL (funciona em produção Docker/Coolify sem precisar escrever em /app/.env.local)
    let savedToDb = false;
    try {
      await prisma.siteSetting.upsert({
        where: { key: SITE_SETTING_KEY },
        update: { valueJson: nextDb },
        create: { key: SITE_SETTING_KEY, valueJson: nextDb },
      });
      savedToDb = true;
    } catch {}

    // 2. Também tenta atualizar .env.local localmente (ignora EACCES/EROFS em produção Docker)
    let savedToFile = false;
    try {
      const envPath = getEnvLocalPath();
      const lines = fs.existsSync(envPath)
        ? fs.readFileSync(envPath, "utf8").split(/\r?\n/)
        : [];
      for (const [key, val] of updates) {
        const formatted = `${key}="${val.replace(/"/g, '\\"')}"`;
        const idx = lines.findIndex((l) => {
          const t = l.trim();
          return t.startsWith(`${key}=`) || t.startsWith(`${key} =`);
        });
        if (idx >= 0) {
          lines[idx] = formatted;
        } else {
          lines.push(formatted);
        }
      }
      fs.writeFileSync(envPath, lines.join("\n"), "utf8");
      savedToFile = true;
    } catch {}

    if (!savedToDb && !savedToFile) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Sem permissão para gravar .env.local e banco indisponível. Adicione as variáveis direto no painel do Coolify.",
        },
        { status: 500 }
      );
    }

    const where =
      savedToDb && savedToFile
        ? "no banco PostgreSQL e em .env.local"
        : savedToDb
        ? "no banco PostgreSQL (produção)"
        : "em .env.local";

    return NextResponse.json({
      ok: true,
      savedKeys,
      savedToDb,
      savedToFile,
      message: `${savedKeys.length} chave(s) salva(s) ${where}! Aplicadas imediatamente no servidor.`,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao salvar configurações" },
      { status: 500 }
    );
  }
}
