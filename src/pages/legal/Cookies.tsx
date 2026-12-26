import { LegalLayout } from "./LegalLayout";

export default function Cookies() {
  return (
    <LegalLayout title="Aviso de Cookies">
      <p>A xesma usa somente cookies e armazenamento local estritamente necessários. Não usamos cookies de publicidade nem scripts de rastreamento de terceiros.</p>
      <h2>O que usamos</h2>
      <ul>
        <li>Sessão de login (cookie xs_session, HttpOnly e seguro): mantém você conectado por até 7 dias.</li>
        <li>Armazenamento local do navegador: guarda o conteúdo dos seus produtos, abas abertas, tema e largura do explorer.</li>
        <li>Checkout Stripe: cookies próprios do Stripe durante o pagamento, para prevenir fraudes.</li>
      </ul>
      <h2>Como controlar</h2>
      <p>Você pode apagar cookies e dados locais nas configurações do navegador. Ao fazer isso, sua sessão é encerrada e o conteúdo salvo localmente é perdido.</p>
    </LegalLayout>
  );
}
