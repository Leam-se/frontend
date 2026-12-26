import { PageHeader } from "@/components/common/ui";
import { PipelineBoard } from "./PipelineBoard";
import { ContactsTab } from "./ContactsTab";
import { CompaniesTab } from "./CompaniesTab";
import { ActivitiesTab } from "./ActivitiesTab";
import { AutomationsTab } from "./AutomationsTab";
import { DashboardTab } from "./DashboardTab";

const TABS: Record<string, { title: string; subtitle: string; C: () => React.ReactNode }> = {
  painel: { title: "Dashboard comercial", subtitle: "Receita prevista, ticket médio, conversão, motivos de perda e ranking.", C: DashboardTab },
  funil: { title: "Funil de vendas", subtitle: "Arraste os negócios entre as etapas. Totais e conversão por coluna.", C: PipelineBoard },
  contatos: { title: "Leads e contatos", subtitle: "Cadastro completo, tags, origem e histórico unificado.", C: ContactsTab },
  empresas: { title: "Empresas", subtitle: "Contas vinculadas aos seus contatos e negócios.", C: CompaniesTab },
  atividades: { title: "Atividades e follow-ups", subtitle: "Agenda de tarefas, atrasos e negócios parados.", C: ActivitiesTab },
  automacoes: { title: "Automações", subtitle: "Gatilhos por etapa, distribuição automática de leads e vendedores.", C: AutomationsTab },
};

export default function CrmModule({ tab }: { tab: string }) {
  const t = TABS[tab] ?? TABS.painel;
  return (
    <>
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <t.C />
    </>
  );
}
