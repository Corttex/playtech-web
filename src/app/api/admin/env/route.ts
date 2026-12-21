import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

export const dynamic = "force-dynamic";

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
]);

function getEnvLocalPath(): string {
  return path.join(process.cwd(), ".env.local");
}

function readEnvFile(filePath: string): Map<string, string> {
  const map = new Map<string, string>();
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
  return map;
}

function maskValue(key: string, value: string): string {
  if (!value) return "";
  if (key.startsWith("NEXT_PUBLIC_") || key.startsWith("EMAIL_") || key === "CLOUDFLARE_ZONE_ID" || key === "CORREIOS_USER" || key === "CORREIOS_POSTING_CARD" || key === "CORREIOS_CEP_ORIGEM") {
    return value;
  }
  if (value.length <= 6) return "••••••";
  return `••••••${value.slice(-4)}`;
}

export async function GET() {
  try {
    const envPath = getEnvLocalPath();
    const fileMap = readEnvFile(envPath);
    const status: Record<string, { configured: boolean; isPublic: boolean; preview: string }> = {};

    for (const key of ALLOWED_KEYS) {
      const val = fileMap.get(key) ?? process.env[key] ?? "";
      status[key] = {
        configured: Boolean(val && val.trim().length > 0),
        isPublic: key.startsWith("NEXT_PUBLIC_") || key.startsWith("EMAIL_") || key === "CLOUDFLARE_ZONE_ID" || key === "CORREIOS_USER" || key === "CORREIOS_POSTING_CARD" || key === "CORREIOS_CEP_ORIGEM",
        preview: maskValue(key, val),
      };
    }

    return NextResponse.json({
      ok: true,
      envFileExists: fs.existsSync(envPath),
      keys: status,
      readOnlyNotice:
        "Em produção (Coolify/Docker), replique as variáveis no painel de Environment Variables do servidor.",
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

    const envPath = getEnvLocalPath();
    let lines = fs.existsSync(envPath)
      ? fs.readFileSync(envPath, "utf8").split(/\r?\n/)
      : [];

    const savedKeys: string[] = [];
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
      process.env[key] = val;
      savedKeys.push(key);
    }

    fs.writeFileSync(envPath, lines.join("\n"), "utf8");

    return NextResponse.json({
      ok: true,
      savedKeys,
      message: `${savedKeys.length} chave(s) salva(s) em .env.local! Para variáveis NEXT_PUBLIC_*, reinicie o host ou refaça o deploy para atualizar no navegador.`,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao salvar .env.local" },
      { status: 500 }
    );
  }
}
