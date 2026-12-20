import { SignIn, SignUp } from "@clerk/react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Logo } from "@/components/brand/Logo";

function Frame({ children, title, text }: { children: ReactNode; title: string; text: string }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-page">
      <div className="pointer-events-none absolute -left-40 top-10 size-[480px] rounded-full bg-emerald/10 blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 size-[420px] rounded-full bg-cyan/10 blur-[120px]" />
      <div className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-[1fr_auto]">
        <div className="max-w-md">
          <Link to="/" data-testid="auth-home-link"><Logo /></Link>
          <h1 className="mt-8 font-heading text-4xl font-semibold leading-tight text-white">{title}</h1>
          <p className="mt-3 text-dim">{text}</p>
        </div>
        <div className="animate-rise">{children}</div>
      </div>
    </div>
  );
}

export function SignInPage() {
  return (
    <Frame title="Bem-vindo de volta." text="Acesse seus produtos xesma: Link na Bio, Chatbot, Marketing e Assinatura de Documentos.">
      <SignIn path="/sign-in" routing="path" signUpUrl="/sign-up" fallbackRedirectUrl="/app" />
    </Frame>
  );
}

export function SignUpPage() {
  return (
    <Frame title="Crie sua conta xesma." text="Depois do cadastro pediremos um documento do seu país (CPF/CNPJ, BI/NIF, NIF/CC, SSN/EIN ou passaporte) — uma conta por documento.">
      <SignUp path="/sign-up" routing="path" signInUrl="/sign-in" fallbackRedirectUrl="/onboarding" />
    </Frame>
  );
}
