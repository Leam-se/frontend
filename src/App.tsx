import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import AppShell from "@/components/layout/AppShell";
import Landing from "@/pages/Landing";
import { ForgotPasswordPage, ResetPasswordPage, SignInPage, SignUpPage } from "@/pages/AuthPages";
import Onboarding from "@/pages/Onboarding";
import PaymentResult from "@/pages/PaymentResult";
import Dashboard from "@/pages/Dashboard";
import EmptyEditor from "@/components/workbench/EmptyEditor";
import Privacy from "@/pages/legal/Privacy";
import Terms from "@/pages/legal/Terms";
import Cookies from "@/pages/legal/Cookies";
import Refund from "@/pages/legal/Refund";
import { CookieBanner } from "@/components/site/CookieBanner";
import AdminPage, { AdminInviteAcceptPage } from "@/pages/admin/AdminPage";
import SignPage from "@/pages/SignPage";
import VerifyPage from "@/pages/VerifyPage";
import PublicBio from "@/pages/PublicBio";
import Support from "@/pages/Support";
import ProductRouter from "@/products/ProductRouter";
import ProfilePage from "@/pages/ProfilePage";
import PublicInfoPage from "@/pages/PublicInfoPage";
import DocsHomePage from "@/pages/docs/DocsHomePage";
import ApiSetupPage from "@/pages/docs/ApiSetupPage";
import EmailApiPage from "@/pages/docs/EmailApiPage";
import PaymentsApiPage from "@/pages/docs/PaymentsApiPage";
import MarketplaceApiPage from "@/pages/docs/MarketplaceApiPage";
import WebhooksPage from "@/pages/docs/WebhooksPage";
import SmtpIntegrationPage from "@/pages/docs/SmtpIntegrationPage";
import SdkInstallationPage from "@/pages/docs/SdkInstallationPage";

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/recursos" element={<PublicInfoPage />} />
        <Route path="/empresas" element={<PublicInfoPage />} />
        <Route path="/solucoes" element={<PublicInfoPage />} />
        <Route path="/sobre-xesma" element={<PublicInfoPage />} />
        <Route path="/documentos" element={<DocsHomePage />} />
        <Route path="/documentos/instalacao" element={<ApiSetupPage />} />
        <Route path="/documentos/sdk" element={<SdkInstallationPage />} />
        <Route path="/documentos/email-api" element={<EmailApiPage />} />
        <Route path="/documentos/pagamentos" element={<PaymentsApiPage />} />
        <Route path="/documentos/marketplace" element={<MarketplaceApiPage />} />
        <Route path="/documentos/webhooks" element={<WebhooksPage />} />
        <Route path="/documentos/smtp" element={<SmtpIntegrationPage />} />
        <Route path="/login" element={<SignInPage />} />
        <Route path="/sign-in/*" element={<Navigate to="/login" replace />} />
        <Route path="/sign-up/*" element={<SignUpPage />} />
        <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
        <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/payment/success" element={<PaymentResult />} />
        <Route path="/payment/cancel" element={<PaymentResult canceled />} />
        <Route element={<AppShell />}>
          <Route path="/app" element={<EmptyEditor />} />
          <Route path="/app/painel" element={<Dashboard />} />
          <Route path="/app/suporte" element={<Support />} />
          <Route path="/app/perfil" element={<ProfilePage />} />
          <Route path="/app/:productId" element={<ProductRouter />} />
          <Route path="/app/:productId/:tab" element={<ProductRouter />} />
        </Route>
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/accept" element={<AdminInviteAcceptPage />} />
        <Route path="/p/:slug" element={<PublicBio />} />
        <Route path="/assinar/:token" element={<SignPage />} />
        <Route path="/verificar" element={<VerifyPage />} />
        <Route path="/verificar/:protocol" element={<VerifyPage />} />
        <Route path="/privacidade" element={<Privacy />} />
        <Route path="/termos" element={<Terms />} />
        <Route path="/cookies" element={<Cookies />} />
        <Route path="/reembolso" element={<Refund />} />
        <Route path="/suporte" element={<Navigate to="/app/suporte" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster theme="dark" position="top-right" richColors />
      <CookieBanner />
    </>
  );
}
