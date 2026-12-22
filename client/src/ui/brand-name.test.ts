import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanBrandName, DEFAULT_NAME, loadBrandName } from './brand-name';

afterEach(() => vi.unstubAllGlobals());
const reply = (r: Response) => vi.stubGlobal('fetch', () => Promise.resolve(r));

describe('nome da marca no título da aba', () => {
  it('usa a primeira linha com texto, aparada e curta', () => {
    expect(cleanBrandName('\uFEFF\n  ACME  \r\noutra')).toBe('ACME');
    expect(cleanBrandName('x'.repeat(100))).toHaveLength(40);
    expect(cleanBrandName(' \n ')).toBe(DEFAULT_NAME);
  });

  it('lê o name.txt; sem ele, com HTML ou sem rede, fica o padrão', async () => {
    reply(new Response('ACME\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
    expect(await loadBrandName()).toBe('ACME');
    reply(new Response(null, { status: 204 }));
    expect(await loadBrandName()).toBe(DEFAULT_NAME);
    reply(new Response('<!doctype html>', { headers: { 'Content-Type': 'text/html' } }));
    expect(await loadBrandName()).toBe(DEFAULT_NAME);
    vi.stubGlobal('fetch', () => Promise.reject(new Error('rede')));
    expect(await loadBrandName()).toBe(DEFAULT_NAME);
  });
});
