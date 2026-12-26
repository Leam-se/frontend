import { CURRENCIES, type CurrencyCode } from "@/shared/currency";
import { useCurrency } from "@/shared/currency";

export function CurrencySwitcher({ value, onChange }: { value?: CurrencyCode; onChange?: (c: CurrencyCode) => void }) {
  const [cur, setCur] = useCurrency();
  const v = value ?? cur;
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Moeda</span>
      <select
        value={v}
        onChange={(e) => (onChange ?? setCur)(e.target.value as CurrencyCode)}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-line-2 bg-panel pl-3 pr-8 text-sm text-white transition-colors hover:border-cyan focus:border-cyan focus:outline-none"
        data-testid="currency-switcher"
      >
        {CURRENCIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.flag} {c.code}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-2.5 text-xs text-dim">▾</span>
    </label>
  );
}
