import { DocsLayout } from "./DocsLayout";

export default function SmtpIntegrationPage() {
  return (
    <DocsLayout title="Conectar seu servidor SMTP" description="Use seu próprio servidor de saída (por exemplo, Postal ou Postfix) na configuração de e-mail da conta Xesma.">
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Dados necessários</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#A7B2B8]">
          <li>Hostname SMTP e porta fornecidos pelo seu provedor.</li>
          <li>Modo de conexão indicado pelo provedor: TLS ou SSL.</li>
          <li>Usuário e senha SMTP, se a autenticação for exigida.</li>
          <li>Um endereço remetente permitido pelo domínio configurado.</li>
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Configurar no Xesma</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#A7B2B8]">
          <li>No painel, abra <strong className="text-white">Email API → SMTP Próprio</strong>.</li>
          <li>Preencha host, porta, modo de segurança e credenciais exatamente como o provedor informou.</li>
          <li>Salve e use a ação de teste para confirmar a conexão.</li>
          <li>Se falhar, confirme firewall, porta, TLS/SSL e permissões de envio no provedor.</li>
        </ol>
      </section>
      <aside className="rounded-xl border border-white/10 bg-[#0D1318] p-4 text-sm leading-relaxed text-[#A7B2B8]">
        As credenciais devem ser configuradas somente no painel seguro. Não as coloque em código de frontend, exemplos públicos ou repositórios. O SMTP próprio é uma configuração de envio; para receber notificações no seu sistema, consulte o guia de Webhooks.
      </aside>
    </DocsLayout>
  );
}
