import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { latestBilling, parseBillingLine, readGrokBilling } from './billing';

const LINE = JSON.stringify({
  ts: '2026-12-22T17:40:09.383Z',
  msg: 'billing: fetched credits config',
  ctx: {
    config: {
      creditUsagePercent: 42,
      currentPeriod: {
        type: 'USAGE_PERIOD_TYPE_WEEKLY',
        start: '2026-12-16T18:15:18.755+00:00',
        end: '2026-12-23T18:15:18.755+00:00',
      },
      billingPeriodEnd: '2026-12-23T18:15:18.755+00:00',
    },
    subscriptionTier: 'SuperGrok',
  },
});

describe('limite do plano no registro do Grok Build', () => {
  it('lê o percentual semanal, o reset e o plano da linha do /usage', () => {
    const got = parseBillingLine(LINE);
    expect(got?.plan).toBe('SuperGrok');
    expect(got?.usage).toEqual({
      source: 'grok',
      fetchedAt: Date.parse('2026-12-22T17:40:09.383Z'),
      windows: [
        {
          windowMinutes: 10_080,
          usedPercent: 42,
          resetsAt: Date.parse('2026-12-23T18:15:18.755+00:00'),
        },
      ],
    });
  });

  it('janela mensal vira 30 dias; linha sem percentual e outro evento ficam de fora', () => {
    const month = parseBillingLine(
      JSON.stringify({
        ts: '2026-12-01T00:00:00.000Z',
        msg: 'billing: fetched credits config',
        ctx: { config: { creditUsagePercent: 150, currentPeriod: { type: 'USAGE_PERIOD_TYPE_MONTHLY', end: '2027-01-01T00:00:00.000Z' } } },
      }),
    );
    expect(month?.usage.windows).toEqual([{ windowMinutes: 43_200, usedPercent: 100, resetsAt: Date.parse('2027-01-01T00:00:00.000Z') }]);
    expect(parseBillingLine(JSON.stringify({ msg: 'turn.phase_transition', ts: '2026-12-22T17:40:09.383Z' }))).toBeUndefined();
    expect(parseBillingLine('{')).toBeUndefined();
    expect(parseBillingLine(JSON.stringify({ msg: 'billing: fetched credits config', ts: '2026-12-22T17:40:09.383Z', ctx: { config: {} } }))).toBeUndefined();
  });

  it('vale a última linha do arquivo, e uma pasta sem o registro não tem uso', () => {
    const text = ['{"msg":"turn.phase_transition"}', LINE.replace('"creditUsagePercent":42', '"creditUsagePercent":7'), LINE].join('\n');
    expect(latestBilling(text)?.usage.windows?.[0]?.usedPercent).toBe(42);
    const dir = mkdtempSync(join(tmpdir(), 'habblaud-grok-billing-'));
    expect(readGrokBilling(dir)).toBeUndefined();
    mkdirSync(join(dir, 'logs'));
    writeFileSync(join(dir, 'logs', 'unified.jsonl'), `${text}\n`);
    expect(readGrokBilling(dir)?.plan).toBe('SuperGrok');
    expect(readGrokBilling(dir)?.usage.windows?.[0]?.usedPercent).toBe(42);
  });
});
