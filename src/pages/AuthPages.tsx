import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiGet, apiPost, apiUrl } from "@/lib/api";
import { beginSession } from "@/lib/session";
import { AUTH_KEY, authError, useAuthMe, type AuthConfig, type AuthUser } from "@/shared/auth";
import { cn } from "@/lib/utils";

const input = "h-11 w-full rounded-lg border border-white/10 bg-[#171717] px-3.5 text-[15px] text-white placeholder:text-[#6E7681] transition-colors focus:border-emerald focus:outline-none";

function Frame({ children, title, text, showIntro = true }: { children: ReactNode; title: string; text: string; showIntro?: boolean }) {
  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-black text-white">
      <div className="mx-auto grid min-h-dvh w-full max-w-none items-center gap-8 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(400px,480px)] lg:gap-12 lg:px-[8vw] lg:py-10">
        <div className="flex min-w-0 flex-col items-center justify-center text-center">
          <Link to="/" className="grid place-items-center" data-testid="auth-home-link" aria-label="xesma — início">
            <img src="/logo-xesma.png" alt="xesma" className="auth-logo-spin size-36 object-contain mix-blend-screen sm:size-48 lg:size-64" />
          </Link>
          {showIntro && (
            <>
              <h1 className="mt-6 font-heading text-3xl font-semibold leading-tight text-white">{title}</h1>
              <p className="mt-3 max-w-md text-dim">{text}</p>
            </>
          )}
        </div>
        <div className="w-full min-w-0 rounded-2xl border border-white/10 bg-[#111111] p-5 shadow-2xl sm:p-8" data-testid="auth-card">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1.5 text-sm text-[#CCCCCC]"><span>{label}</span>{children}</label>;
}

function PasswordInput({ value, onChange, testid, autoComplete }: { value: string; onChange: (v: string) => void; testid: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? "text" : "password"} className={cn(input, "pr-11")} value={value} onChange={(e) => onChange(e.target.value)} required autoComplete={autoComplete} data-testid={testid} />
      <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-dim hover:text-white" aria-label={show ? "Ocultar senha" : "Mostrar senha"} data-testid={`${testid}-toggle`}>
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function GoogleButton() {
  const cfg = useQuery({ queryKey: ["auth-config"], queryFn: () => apiGet<AuthConfig>("/auth/config"), staleTime: 300_000 });
  const off = cfg.data && !cfg.data.google;
  return (
    <div className="space-y-1.5">
      <Button
        type="button" variant="outline" className="h-11 w-full gap-3 border-white/15 bg-white text-[15px] font-medium text-black hover:bg-white/90"
        disabled={!cfg.data || off}
        onClick={() => window.location.assign(apiUrl("/auth/google/start"))}
        data-testid="auth-google-button"
      >
        <svg viewBox="0 0 48 48" className="size-5" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Entrar com Google
      </Button>
      {off && <p className="text-center text-xs text-dim" data-testid="auth-google-off">Login com Google ainda não configurado pelo administrador.</p>}
    </div>
  );
}

function Divider() {
  return <div className="my-5 flex items-center gap-3 text-xs text-dim"><span className="h-px flex-1 bg-white/10" />ou com e-mail<span className="h-px flex-1 bg-white/10" /></div>;
}

function useFinishLogin() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return (u: AuthUser) => {
    beginSession();
    qc.setQueryData(AUTH_KEY, u);
    navigate("/app", { replace: true });
  };
}

const GOOGLE_ERRORS: Record<string, string> = {
  google: "Não foi possível entrar com o Google. Tente novamente.",
  "google-indisponivel": "Login com Google ainda não configurado.",
  suspensa: "Conta suspensa. Fale com o suporte.",
};

function CodeStep({ email, onBack }: { email: string; onBack: () => void }) {
  const finish = useFinishLogin();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { finish(await apiPost<AuthUser>("/auth/verify-email", { email, code })); }
    catch (err) { toast.error(authError(err).message); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="space-y-4" data-testid="auth-code-step">
      <MailCheck className="size-9 text-cyan" />
      <h2 className="font-heading text-xl text-white">Confirme seu e-mail</h2>
      <p className="text-sm text-dim">Enviamos um código de 6 dígitos para <strong className="text-white">{email}</strong>. Ele vale por 15 minutos.</p>
      <input className={cn(input, "text-center text-2xl tracking-[0.5em]")} inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" required autoFocus data-testid="auth-code-input" />
      <Button type="submit" className="h-11 w-full" disabled={busy || code.length !== 6} data-testid="auth-code-submit">{busy && <Loader2 className="size-4 animate-spin" />} Confirmar</Button>
      <div className="flex justify-between text-sm">
        <button type="button" onClick={onBack} className="text-dim hover:text-white" data-testid="auth-code-back"><ArrowLeft className="mr-1 inline size-3.5" />Voltar</button>
        <button type="button" className="text-cyan hover:underline" data-testid="auth-code-resend"
          onClick={async () => { try { await apiPost("/auth/resend-code", { email }); toast.success("Novo código enviado"); } catch (err) { toast.error(authError(err).message); } }}>
          Reenviar código
        </button>
      </div>
    </form>
  );
}

export function SignInPage() {
  const { signedIn, loading } = useAuthMe();
  const finish = useFinishLogin();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);
  const erro = params.get("erro");
  useEffect(() => { if (erro && GOOGLE_ERRORS[erro]) toast.error(GOOGLE_ERRORS[erro]); }, [erro]);

  if (!loading && signedIn) return <Navigate to="/app" replace />;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { finish(await apiPost<AuthUser>("/auth/login", { email, password })); }
    catch (err) {
      const r = authError(err);
      if (r.needsVerification) setVerifyEmail(email.trim().toLowerCase());
      toast.error(r.message);
    } finally { setBusy(false); }
  };
  return (
    <Frame title="" text="" showIntro={false}>
      {verifyEmail ? <CodeStep email={verifyEmail} onBack={() => setVerifyEmail(null)} /> : (
        <>
          <h2 className="mb-5 font-heading text-xl text-white">Entrar</h2>
          <GoogleButton />
          <Divider />
          <form onSubmit={submit} className="space-y-4" data-testid="auth-login-form">
            <Field label="E-mail"><input type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" data-testid="auth-email-input" /></Field>
            <Field label="Senha"><PasswordInput value={password} onChange={setPassword} testid="auth-password-input" autoComplete="current-password" /></Field>
            <div className="text-right text-sm"><Link to="/esqueci-senha" className="text-cyan hover:underline" data-testid="auth-forgot-link">Esqueci minha senha</Link></div>
            <Button type="submit" className="h-11 w-full" disabled={busy} data-testid="auth-login-submit">{busy && <Loader2 className="size-4 animate-spin" />} Entrar</Button>
          </form>
          <p className="mt-5 text-center text-sm text-dim">Ainda não tem conta? <Link to="/sign-up" className="text-cyan hover:underline" data-testid="auth-to-signup">Criar conta</Link></p>
        </>
      )}
    </Frame>
  );
}

export function SignUpPage() {
  const { signedIn, loading } = useAuthMe();
  const [f, setF] = useState({ name: "", email: "", password: "", accept_terms: false });
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (!loading && signedIn) return <Navigate to="/app" replace />;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { setSentTo((await apiPost<{ email: string }>("/auth/register", f)).email); }
    catch (err) { toast.error(authError(err).message); }
    finally { setBusy(false); }
  };
  return (
    <Frame title="" text="" showIntro={false}>
      {sentTo ? <CodeStep email={sentTo} onBack={() => setSentTo(null)} /> : (
        <>
          <h2 className="mb-5 font-heading text-xl text-white">Criar conta</h2>
          <GoogleButton />
          <Divider />
          <form onSubmit={submit} className="space-y-4" data-testid="auth-signup-form">
            <Field label="Nome completo"><input className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={2} autoComplete="name" data-testid="auth-name-input" /></Field>
            <Field label="E-mail"><input type="email" className={input} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required autoComplete="email" data-testid="auth-email-input" /></Field>
            <Field label="Senha (mín. 8, com letras e números)"><PasswordInput value={f.password} onChange={(v) => setF({ ...f, password: v })} testid="auth-password-input" autoComplete="new-password" /></Field>
            <label className="flex items-start gap-2 text-sm text-dim">
              <input type="checkbox" className="mt-1" checked={f.accept_terms} onChange={(e) => setF({ ...f, accept_terms: e.target.checked })} required data-testid="auth-terms-checkbox" />
              <span>Li e aceito os <Link to="/termos" className="text-cyan hover:underline">Termos de Uso</Link> e a <Link to="/privacidade" className="text-cyan hover:underline">Política de Privacidade</Link>.</span>
            </label>
            <Button type="submit" className="h-11 w-full" disabled={busy} data-testid="auth-signup-submit">{busy && <Loader2 className="size-4 animate-spin" />} Criar conta</Button>
          </form>
          <p className="mt-5 text-center text-sm text-dim">Já tem conta? <Link to="/login" className="text-cyan hover:underline" data-testid="auth-to-login">Entrar</Link></p>
        </>
      )}
    </Frame>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await apiPost("/auth/forgot", { email }); setSent(true); }
    catch (err) { toast.error(authError(err).message); }
    finally { setBusy(false); }
  };
  return (
    <Frame title="Esqueceu a senha?" text="Enviaremos um link seguro, válido por 30 minutos, para você criar uma nova senha.">
      {sent ? (
        <div className="space-y-3" data-testid="auth-forgot-sent">
          <MailCheck className="size-9 text-cyan" />
          <p className="text-sm text-[#CCCCCC]">Se existir uma conta com <strong className="text-white">{email}</strong>, o link chegará em instantes. Confira também o spam.</p>
          <Link to="/login" className="text-sm text-cyan hover:underline">Voltar para o login</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" data-testid="auth-forgot-form">
          <Field label="E-mail da conta"><input type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} required data-testid="auth-forgot-email" /></Field>
          <Button type="submit" className="h-11 w-full" disabled={busy} data-testid="auth-forgot-submit">{busy && <Loader2 className="size-4 animate-spin" />} Enviar link</Button>
          <Link to="/login" className="block text-center text-sm text-dim hover:text-white">Voltar para o login</Link>
        </form>
      )}
    </Frame>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await apiPost("/auth/reset", { token, password: pw }); toast.success("Senha alterada. Entre com a nova senha."); navigate("/login", { replace: true }); }
    catch (err) { toast.error(authError(err).message); }
    finally { setBusy(false); }
  };
  return (
    <Frame title="Crie uma nova senha." text="Por segurança, todas as sessões abertas serão encerradas.">
      {!token ? <p className="text-sm text-dim" data-testid="auth-reset-invalid">Link inválido. <Link to="/esqueci-senha" className="text-cyan">Peça um novo</Link>.</p> : (
        <form onSubmit={submit} className="space-y-4" data-testid="auth-reset-form">
          <Field label="Nova senha (mín. 8, com letras e números)"><PasswordInput value={pw} onChange={setPw} testid="auth-reset-password" autoComplete="new-password" /></Field>
          <Button type="submit" className="h-11 w-full" disabled={busy} data-testid="auth-reset-submit">{busy && <Loader2 className="size-4 animate-spin" />} Salvar nova senha</Button>
        </form>
      )}
    </Frame>
  );
}
