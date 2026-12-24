import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import ClerkAuthProvider from "@/components/auth/ClerkAuthProvider";
import AppShell from "@/components/layout/AppShell";
import Landing from "@/pages/Landing";
import { SignInPage, SignUpPage } from "@/pages/AuthPages";
import Onboarding from "@/pages/Onboarding";
import PaymentResult from "@/pages/PaymentResult";
import Dashboard from "@/pages/Dashboard";
import EmptyEditor from "@/components/workbench/EmptyEditor";
import Privacy from "@/pages/legal/Privacy";
import Terms from "@/pages/legal/Terms";
import Cookies from "@/pages/legal/Cookies";
import Refund from "@/pages/legal/Refund";
import { CookieBanner } from "@/components/site/CookieBanner";
import AdminPage from "@/pages/admin/AdminPage";
import SignPage from "@/pages/SignPage";
import VerifyPage from "@/pages/VerifyPage";
import PublicBio from "@/pages/PublicBio";
import Support from "@/pages/Support";
import ProductRouter from "@/products/ProductRouter";

export default function App() {
  return (
    <ClerkAuthProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/sign-in/*" element={<SignInPage />} />
        <Route path="/sign-up/*" element={<SignUpPage />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/payment/success" element={<PaymentResult />} />
        <Route path="/payment/cancel" element={<PaymentResult canceled />} />
        <Route element={<AppShell />}>
          <Route path="/app" element={<EmptyEditor />} />
          <Route path="/app/painel" element={<Dashboard />} />
          <Route path="/app/suporte" element={<Support />} />
          <Route path="/app/:productId" element={<ProductRouter />} />
          <Route path="/app/:productId/:tab" element={<ProductRouter />} />
        </Route>
        <Route path="/admin" element={<AdminPage />} />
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
    </ClerkAuthProvider>
  );
}
