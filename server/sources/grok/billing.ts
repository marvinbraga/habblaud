// Limite do plano do Grok Build, a mesma leitura da aba Usage limit de /usage.
// O shell grava em `<GROK_HOME>/logs/unified.jsonl` a linha
// `billing: fetched credits config`, com creditUsagePercent, a janela (semanal ou mensal) e o reset.
// Só essa linha entra aqui. O resto do registro não é interpretado. Nada abre auth nem chama a rede.
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import { join } from 'node:path';
import type { AccountUsage } from '../../../shared/types';

/** Quanto do fim do registro ler. A linha nova fica no fim; o arquivo inteiro não entra na varredura. */
const TAIL_BYTES = 512 * 1024;
const WEEK_MINUTES = 10_080;
const MONTH_MINUTES = 43_200;

export interface GrokBilling {
  usage: AccountUsage;
  /** Nome do plano, quando a linha traz (ex.: "SuperGrok"). */
  plan?: string;
}

function rec(v: unknown): Record<string, unknown> | undefined {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
}

function windowMinutes(type: string): number {
  return type.includes('MONTH') ? MONTH_MINUTES : WEEK_MINUTES;
}

/** Uma linha do registro. Outras linhas, e uma linha de cobrança sem percentual, devolvem undefined. */
export function parseBillingLine(line: string): GrokBilling | undefined {
  let raw: unknown;
  try {
    raw = JSON.parse(line);
  } catch {
    return undefined;
  }
  const row = rec(raw);
  if (!row || row.msg !== 'billing: fetched credits config') return undefined;
  const ctx = rec(row.ctx);
  const cfg = rec(ctx?.config);
  const pct = cfg?.creditUsagePercent;
  const fetchedAt = typeof row.ts === 'string' ? Date.parse(row.ts) : NaN;
  if (typeof pct !== 'number' || !Number.isFinite(pct) || !Number.isFinite(fetchedAt)) return undefined;
  const period = rec(cfg?.currentPeriod);
  const type = typeof period?.type === 'string' ? period.type : '';
  const endRaw = typeof period?.end === 'string' ? period.end : typeof cfg?.billingPeriodEnd === 'string' ? cfg.billingPeriodEnd : '';
  const resetsAt = endRaw ? Date.parse(endRaw) : NaN;
  const usage: AccountUsage = {
    source: 'grok',
    fetchedAt,
    windows: [
      {
        windowMinutes: windowMinutes(type),
        usedPercent: Math.min(100, Math.max(0, pct)),
        ...(Number.isFinite(resetsAt) ? { resetsAt } : {}),
      },
    ],
  };
  const tier = typeof ctx?.subscriptionTier === 'string' ? ctx.subscriptionTier.trim() : '';
  return tier ? { usage, plan: tier } : { usage };
}

/** A última linha de cobrança do texto (o registro só acrescenta). */
export function latestBilling(text: string): GrokBilling | undefined {
  let found: GrokBilling | undefined;
  for (const line of text.split('\n')) {
    if (!line.includes('billing: fetched credits config')) continue;
    const parsed = parseBillingLine(line);
    if (parsed) found = parsed;
  }
  return found;
}

/** A última leitura do plano na pasta do Grok. Arquivo ausente ou sem essa linha: undefined. */
export function readGrokBilling(homeDir: string): GrokBilling | undefined {
  const path = join(homeDir, 'logs', 'unified.jsonl');
  let fd: number | undefined;
  try {
    fd = openSync(path, 'r');
    const size = fstatSync(fd).size;
    if (size <= 0) return undefined;
    const length = Math.min(size, TAIL_BYTES);
    const buf = Buffer.alloc(length);
    readSync(fd, buf, 0, length, size - length);
    let text = buf.toString('utf8');
    if (size > length) {
      const nl = text.indexOf('\n');
      if (nl >= 0) text = text.slice(nl + 1);
    }
    return latestBilling(text);
  } catch {
    return undefined;
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}
