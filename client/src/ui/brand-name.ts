// Nome da marca no título da aba: um name.txt na pasta da marca (~/.habblaud/brand/) troca o "Habblaud".

export const DEFAULT_NAME = 'Habblaud';
const MAX = 40;

/** Primeira linha com texto, sem espaços sobrando e com até 40 caracteres; vazio = nome padrão. */
export function cleanBrandName(raw: string): string {
  const line = raw.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? '';
  return [...line].slice(0, MAX).join('').trim() || DEFAULT_NAME;
}

export async function loadBrandName(): Promise<string> {
  try {
    const r = await fetch('/assets/brand/name.txt', { cache: 'no-cache' });
    // sem o arquivo: 204; o Vite sozinho devolve a página (HTML)
    if (r.status !== 200 || !(r.headers.get('content-type') ?? '').startsWith('text/plain')) return DEFAULT_NAME;
    return cleanBrandName(await r.text());
  } catch {
    return DEFAULT_NAME;
  }
}
