import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth, useUser } from "@clerk/react";
import { toast } from "sonner";
import { ShieldCheck, Coins } from "lucide-react";
import { Link } from "react-router-dom";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { fieldCls } from "@/components/common/ui";
import { errorMessage } from "@/shared/SubscriptionContext";
import type { GeoOut, OnboardRequest, Profile } from "@/shared/types";

const CURRENCY_OF: Record<string, { code: string; label: string }> = {
  BR: { code: "BRL", label: "Real brasileiro (R$)" },
  AO: { code: "AOA", label: "Kwanza angolano (Kz)" },
  PT: { code: "EUR", label: "Euro (€)" },
  US: { code: "USD", label: "Dólar americano (US$)" },
  OTHER: { code: "EUR", label: "Euro (€)" },
};

const COUNTRIES: { code: string; name: string; docs: { id: string; label: string; ph: string }[] }[] = [
  { code: "BR", name: "🇧🇷 Brasil", docs: [{ id: "CPF", label: "CPF", ph: "000.000.000-00" }, { id: "CNPJ", label: "CNPJ", ph: "00.000.000/0000-00" }] },
  { code: "AO", name: "🇦🇴 Angola", docs: [{ id: "BI", label: "Bilhete de Identidade", ph: "000000000LA000" }, { id: "NIF", label: "NIF", ph: "0000000000" }] },
  { code: "PT", name: "🇵🇹 Portugal", docs: [{ id: "NIF", label: "NIF", ph: "000000000" }, { id: "CC", label: "Cartão de Cidadão", ph: "00000000 0 ZZ0" }] },
  { code: "US", name: "🇺🇸 Estados Unidos", docs: [{ id: "SSN", label: "SSN", ph: "000-00-0000" }, { id: "EIN", label: "EIN", ph: "00-0000000" }] },
  { code: "OTHER", name: "🌍 Outro país", docs: [{ id: "PASSPORT", label: "Passaporte", ph: "AB1234567" }] },
];
const SEGMENTS = ["Geral", "Varejo / E-commerce", "Serviços", "Saúde", "Educação", "Tecnologia", "Alimentação", "Criador de conteúdo"];

export default function Onboarding() {
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: () => apiGet<Profile>("/me"), retry: false, enabled: !!isSignedIn });
  const geo = useQuery({ queryKey: ["geo"], queryFn: () => apiGet<GeoOut>("/geo"), staleTime: Infinity });
  const [f, setF] = useState<OnboardRequest>({ full_name: "", company_name: "", segment: "Geral", country: "BR", doc_type: "CPF", doc_number: "", passport_country: "", accepted_terms: false });

  useEffect(() => {
    const c = geo.data?.country;
    if (c) {
      const code = COUNTRIES.some((x) => x.code === c) ? c : "OTHER";
      setF((p) => ({ ...p, country: code, doc_type: COUNTRIES.find((x) => x.code === code)!.docs[0].id }));
    }
  }, [geo.data?.country]);
  useEffect(() => {
    if (user?.fullName) setF((p) => (p.full_name ? p : { ...p, full_name: user.fullName ?? "" }));
  }, [user?.fullName]);

  const save = useMutation({
    mutationFn: (b: OnboardRequest) => apiPost<Profile>("/me/onboard", b),
    onSuccess: (p) => {
      qc.setQueryData(["me"], p);
      toast.success("Cadastro concluído! Seu Link na Bio grátis já está ativo.");
      navigate("/app", { replace: true });
    },
    onError: (e) => toast.error(errorMessage(e, "Não foi possível salvar")),
  });

  if (!isSignedIn) return <Navigate to="/sign-up" replace />;
  if (me.isSuccess) return <Navigate to="/app" replace />;
  if (me.isLoading || (me.isError && !(me.error instanceof ApiError && me.error.status === 404))) return null;

  const country = COUNTRIES.find((c) => c.code === f.country)!;
  const doc = country.docs.find((d) => d.id === f.doc_type) ?? country.docs[0];
  const set = <K extends keyof OnboardRequest>(k: K, v: OnboardRequest[K]) => setF((p) => ({ ...p, [k]: v }));

  return (
    <div className="min-h-screen bg-page px-5 py-10">
      <div className="mx-auto max-w-xl animate-rise">
        <Logo />
        <h1 className="mt-8 font-heading text-3xl font-semibold text-white">Complete seu cadastro</h1>
        <p className="mt-2 text-sm text-dim">Para evitar contas duplicadas, cada documento pode ser usado em apenas uma conta xesma. Guardamos somente uma versão criptografada (hash) e mascarada.</p>
        <form
          className="mt-8 space-y-4 rounded-2xl border border-line bg-panel p-6"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate({ ...f, passport_country: f.country === "OTHER" ? f.passport_country : null });
          }}
          data-testid="onboarding-form"
        >
          <Field label="Nome completo">
            <input required minLength={2} className={fieldCls} value={f.full_name} onChange={(e) => set("full_name", e.target.value)} data-testid="onboarding-full-name" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Empresa / marca">
              <input required className={fieldCls} value={f.company_name} onChange={(e) => set("company_name", e.target.value)} data-testid="onboarding-company" />
            </Field>
            <Field label="Segmento">
              <select className={fieldCls} value={f.segment} onChange={(e) => set("segment", e.target.value)} data-testid="onboarding-segment">
                {SEGMENTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="País">
              <select
                className={fieldCls}
                value={f.country}
                onChange={(e) => {
                  const c = COUNTRIES.find((x) => x.code === e.target.value)!;
                  setF((p) => ({ ...p, country: c.code, doc_type: c.docs[0].id, doc_number: "" }));
                }}
                data-testid="onboarding-country"
              >
                {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Tipo de documento">
              <select className={fieldCls} value={doc.id} onChange={(e) => set("doc_type", e.target.value)} data-testid="onboarding-doc-type">
                {country.docs.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
              </select>
            </Field>
          </div>
          {f.country === "OTHER" && (
            <Field label="País emissor do passaporte">
              <input required className={fieldCls} value={f.passport_country ?? ""} onChange={(e) => set("passport_country", e.target.value)} data-testid="onboarding-passport-country" />
            </Field>
          )}
          <Field label={`Número do ${doc.label}`}>
            <input required minLength={4} className={`${fieldCls} font-mono`} placeholder={doc.ph} value={f.doc_number} onChange={(e) => set("doc_number", e.target.value)} data-testid="onboarding-doc-number" />
          </Field>
          <div className="flex items-center gap-2 rounded-lg border border-cyan/30 bg-cyan/5 px-3 py-2.5 text-sm text-white" data-testid="onboarding-currency">
            <Coins className="size-4 text-cyan" />
            Moeda da sua conta: <b>{CURRENCY_OF[f.country].code}</b>
            <span className="text-dim">· {CURRENCY_OF[f.country].label}</span>
          </div>
          <label className="flex items-start gap-2 text-sm text-[#CCCCCC]">
            <input type="checkbox" required checked={f.accepted_terms} onChange={(e) => set("accepted_terms", e.target.checked)} className="mt-1 accent-emerald-500" data-testid="onboarding-accept-terms" />
            <span>Li e aceito os <Link to="/termos" target="_blank" className="text-cyan underline-offset-2 hover:underline">Termos de Serviço</Link> e a <Link to="/privacidade" target="_blank" className="text-cyan underline-offset-2 hover:underline">Política de Privacidade</Link>.</span>
          </label>
          <p className="flex items-start gap-2 text-xs text-dim">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald" /> Validamos o formato e os dígitos verificadores. A validação não substitui uma verificação oficial de identidade.
          </p>
          <Button type="submit" className="w-full" disabled={save.isPending} data-testid="onboarding-submit">
            {save.isPending ? "Salvando…" : "Concluir cadastro"}
          </Button>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-dim">{label}</span>
      {children}
    </label>
  );
}
