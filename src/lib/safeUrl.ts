/** Only http(s), mailto and tel links reach the page — blocks javascript:/data: URLs typed by users. */
export function safeUrl(url: string): string | undefined {
  const u = url.trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(u)) return u;
  return undefined;
}
