import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider, useAuth } from "@clerk/react";
import { dark } from "@clerk/ui/themes";
import { beginSession, configureAuthSession } from "@/lib/session";
import { setStoreNamespace } from "@/hooks/useLocalStore";

const appearance = {
  theme: dark,
  captcha: { theme: "dark" as const },
  variables: {
    colorPrimary: "#10B981",
    colorPrimaryForeground: "#04130D",
    colorBackground: "#161B22",
    colorInput: "#0D1117",
    colorBorder: "#30363D",
    fontFamily: "'Plus Jakarta Sans Variable', sans-serif",
    borderRadius: "0.6rem",
  },
};

interface ClerkCfg { enabled: boolean; publishable_key: string; proxy_url: string }

export default function ClerkAuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [config, setConfig] = useState<ClerkCfg | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async (attempt = 0) => {
      try {
        const cfg = (await (await fetch(`/api/clerk/config`)).json()) as ClerkCfg;
        if (cfg.enabled) {
          if (!cancelled) setConfig(cfg);
          return;
        }
      } catch {
        /* retry */
      }
      if (cancelled) return;
      if (attempt >= 20) return setUnavailable(true);
      setTimeout(() => load(attempt + 1), 1500);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (unavailable)
    return <p className="p-6 text-dim">O login está indisponível no momento. Atualize a página para tentar novamente.</p>;
  if (!config)
    return (
      <div className="grid min-h-screen place-items-center bg-page" data-testid="app-boot-loader">
        <span className="size-8 animate-spin rounded-full border-2 border-line-2 border-t-emerald" />
      </div>
    );
  return (
    <ClerkProvider
      publishableKey={config.publishable_key}
      proxyUrl={config.proxy_url || undefined}
      appearance={appearance}
      routerPush={(to: string) => navigate(to)}
      routerReplace={(to: string) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/app"
      signUpFallbackRedirectUrl="/onboarding"
      afterSignOutUrl="/"
    >
      <AuthBridge>{children}</AuthBridge>
    </ClerkProvider>
  );
}

function AuthBridge({ children }: { children: ReactNode }) {
  const { isLoaded, sessionId, userId, getToken, signOut } = useAuth();
  const [readySession, setReadySession] = useState<typeof sessionId>();
  useLayoutEffect(() => {
    if (!isLoaded) return;
    configureAuthSession({ getToken, signOut: (redirectUrl) => signOut({ redirectUrl }) });
    setStoreNamespace(userId ?? "anon");
    if (readySession === sessionId) return;
    if (readySession !== undefined) beginSession();
    setReadySession(sessionId);
  }, [isLoaded, sessionId, userId, readySession, getToken, signOut]);
  return isLoaded && sessionId !== undefined && readySession === sessionId ? <>{children}</> : null;
}
