import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { apiGet, apiPatch, apiPost, apiDelete } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, fieldCls } from "@/components/common/ui";
import { errorMessage } from "@/shared/SubscriptionContext";
import { useSubscriptions } from "@/shared/SubscriptionContext";
import { CvLibrary } from "@/products/assinatura_docs/CvLibrary";

/** RH owns recruiting, employee management, and the CV builder. */
export default function RhModule({ tab }: { tab: string }) {
  const usage = useQuery({ queryKey: ["rh-usage"], queryFn: () => apiGet<{ plan: string | null; cvs_used: number; cvs_limit: number; resets_at: string | null }>("/hr/usage"), retry: false });
  const { planOf } = useSubscriptions();
  if (tab === "curriculos") return <CvLibrary usage={usage.data} />;
  if (planOf("rh") === "diario") return <FullPlanRequired />;
  if (tab === "vagas") return <Recruitment />;
  if (tab === "colaboradores") return <Employees />;
  if (tab === "ponto") return <Ponto />;
  if (tab === "ferias") return <Vacations />;
  if (tab === "folha") return <Payroll />;
  return <Reviews />;
}

function FullPlanRequired() {
  return (
    <div className="mx-auto flex min-h-[55vh] max-w-xl items-center justify-center">
      <Panel className="w-full text-center">
        <Lock className="mx-auto size-8 text-amber-300" />
        <h1 className="mt-4 font-heading text-2xl font-semibold text-white">Recurso do Plano RH Completo</h1>
        <p className="mt-2 text-sm text-dim">O plano diário libera apenas o Criador de Currículos (até 3 por dia). Assine o plano mensal por R$ 199 para abrir todos os recursos de RH.</p>
        <Link className="mt-5 inline-flex h-10 items-center rounded-md bg-emerald px-4 text-sm font-medium text-[#04130D]" to="/app/rh/assinatura">Ver planos do RH</Link>
      </Panel>
    </div>
  );
}

function Recruitment() {
  const qc = useQueryClient();
  const vagas = useQuery({ queryKey: ["hr-vagas"], queryFn: () => apiGet<any[]>("/hr/vagas") });
  const candidates = useQuery({ queryKey: ["hr-candidates"], queryFn: () => apiGet<any[]>("/hr/candidates") });
  const [title, setTitle] = useState(""); const [keywords, setKeywords] = useState("");
  const create = useMutation({ mutationFn: () => apiPost("/hr/vagas", { titulo: title, palavras_chave: keywords.split(",").map(v => v.trim()).filter(Boolean) }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["hr-vagas"] }); setTitle(""); setKeywords(""); toast.success("Vaga criada"); }, onError: e => toast.error(errorMessage(e)) });
  const stage = useMutation({ mutationFn: ({ id, stage }: { id: string; stage: string }) => apiPatch(`/hr/candidates/${id}`, { stage }), onSuccess: () => qc.invalidateQueries({ queryKey: ["hr-candidates"] }), onError: e => toast.error(errorMessage(e)) });
  const stages = ["Triagem", "Entrevista", "Proposta", "Contratado"];
  return <><PageHeader title="Recrutamento e Seleção" subtitle="ATS, vagas públicas, score por palavras-chave e funil." /><Panel><div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><input className={fieldCls} value={title} onChange={e => setTitle(e.target.value)} placeholder="Título da vaga" /><input className={fieldCls} value={keywords} onChange={e => setKeywords(e.target.value)} placeholder="Palavras-chave, separadas por vírgula" /><Button onClick={() => create.mutate()}><Plus className="size-4" /> Criar vaga</Button></div></Panel><div className="mt-4 grid gap-3">{vagas.data?.map(v => <Panel key={v.id}><div className="flex items-center gap-2"><p className="flex-1 font-medium text-white">{v.titulo}</p><code className="text-xs text-cyan">/public/vagas/{v.slug}</code></div></Panel>)}</div><div className="mt-4 grid gap-3 lg:grid-cols-4">{stages.map(s => <Panel key={s}><p className="mb-3 text-sm font-medium text-white">{s}</p>{candidates.data?.filter(c => c.stage === s).map(c => <div key={c.id} className="mb-2 rounded border border-line p-2"><p className="text-sm text-white">{c.name}</p><p className="text-xs text-dim">Score {c.score}</p>{stages.indexOf(s) < 3 && <Button size="sm" variant="outline" className="mt-2" onClick={() => stage.mutate({ id: c.id, stage: stages[stages.indexOf(s) + 1] })}>Avançar</Button>}</div>)}</Panel>)}</div></>;
}

function Employees() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["hr-employees"], queryFn: () => apiGet<any[]>("/hr/employees") });
  const [f, setF] = useState({ name: "", email: "", cargo: "", departamento: "", salario: "0", status: "Ativo" });
  const save = useMutation({ mutationFn: () => apiPost("/hr/employees", { ...f, salario: Number(f.salario) }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["hr-employees"] }); toast.success("Colaborador criado"); }, onError: e => toast.error(errorMessage(e)) });
  const del = useMutation({ mutationFn: (id: string) => apiDelete(`/hr/employees/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ["hr-employees"] }) });
  return <><PageHeader title="Colaboradores" subtitle="Cadastro, organograma e histórico de status." /><Panel><div className="grid gap-2 md:grid-cols-3"><input className={fieldCls} placeholder="Nome" value={f.name} onChange={e => setF({...f, name:e.target.value})}/><input className={fieldCls} placeholder="E-mail" value={f.email} onChange={e => setF({...f, email:e.target.value})}/><input className={fieldCls} placeholder="Cargo" value={f.cargo} onChange={e => setF({...f, cargo:e.target.value})}/><input className={fieldCls} placeholder="Departamento" value={f.departamento} onChange={e => setF({...f, departamento:e.target.value})}/><input className={fieldCls} type="number" placeholder="Salário" value={f.salario} onChange={e => setF({...f, salario:e.target.value})}/><select className={fieldCls} value={f.status} onChange={e => setF({...f, status:e.target.value})}><option>Ativo</option><option>Férias</option><option>Afastado</option><option>Desligado</option></select></div><Button className="mt-3" onClick={() => save.mutate()}><Plus className="size-4" /> Adicionar colaborador</Button></Panel><div className="mt-4 grid gap-3 sm:grid-cols-2">{q.data?.map(e => <Panel key={e.id}><div className="flex items-start gap-3"><div className="flex-1"><p className="text-white">{e.name}</p><p className="text-xs text-dim">{e.cargo} · {e.departamento}</p><p className="mt-1 text-sm text-emerald">R$ {Number(e.salario).toFixed(2)} · {e.status}</p></div><Button size="sm" variant="outline" onClick={() => del.mutate(e.id)}>Excluir</Button></div></Panel>)}</div>{!q.data?.length && <div className="mt-4"><EmptyState title="Nenhum colaborador" text="Cadastre o primeiro colaborador." /></div>}</>;
}

function Ponto() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["hr-ponto"], queryFn: () => apiGet<any[]>("/hr/ponto") });
  const emp = useQuery({ queryKey: ["hr-employees"], queryFn: () => apiGet<any[]>("/hr/employees") });
  const [f, setF] = useState({ employee_id: "", day: "", entry: "09:00", exit: "18:00", break_minutes: "60" });
  const save = useMutation({ mutationFn: () => apiPost("/hr/ponto", {...f, break_minutes:Number(f.break_minutes)}), onSuccess: () => { qc.invalidateQueries({ queryKey:["hr-ponto"] }); toast.success("Ponto registrado"); }, onError: e => toast.error(errorMessage(e)) });
  return <><PageHeader title="Ponto e Jornada" subtitle="Entrada, saída, horas extras e banco de horas." /><Panel><div className="grid gap-2 md:grid-cols-5"><select className={fieldCls} value={f.employee_id} onChange={e=>setF({...f,employee_id:e.target.value})}><option value="">Colaborador</option>{emp.data?.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select><input className={fieldCls} type="date" value={f.day} onChange={e=>setF({...f,day:e.target.value})}/><input className={fieldCls} type="time" value={f.entry} onChange={e=>setF({...f,entry:e.target.value})}/><input className={fieldCls} type="time" value={f.exit} onChange={e=>setF({...f,exit:e.target.value})}/><Button onClick={()=>save.mutate()}>Registrar</Button></div></Panel><Panel className="mt-4"><div className="divide-y divide-line">{q.data?.map(r=><div key={r.id} className="grid gap-2 py-3 sm:grid-cols-5"><span className="text-white">{r.employee_name}</span><span>{r.day}</span><span>{r.entry}–{r.exit}</span><span>{(r.worked_minutes/60).toFixed(2)} h</span><span className="text-emerald">Extras {(r.overtime_minutes/60).toFixed(2)} h</span></div>)}</div></Panel></>;
}

function Vacations() {
  const qc=useQueryClient(); const q=useQuery({queryKey:["hr-vacations"],queryFn:()=>apiGet<any[]>("/hr/vacations")}); const emp=useQuery({queryKey:["hr-employees"],queryFn:()=>apiGet<any[]>("/hr/employees")});
  const [f,setF]=useState({employee_id:"",start:"",end:""});
  const save=useMutation({mutationFn:()=>apiPost("/hr/vacations",f),onSuccess:()=>{qc.invalidateQueries({queryKey:["hr-vacations"]});toast.success("Solicitação criada")},onError:e=>toast.error(errorMessage(e))});
  const status=useMutation({mutationFn:(v:{id:string,status:string})=>apiPatch(`/hr/vacations/${v.id}`,{status:v.status}),onSuccess:()=>qc.invalidateQueries({queryKey:["hr-vacations"]})});
  return <><PageHeader title="Férias e Afastamentos" subtitle="Solicitação, aprovação e conflito de períodos."/><Panel><div className="grid gap-2 md:grid-cols-4"><select className={fieldCls} value={f.employee_id} onChange={e=>setF({...f,employee_id:e.target.value})}><option value="">Colaborador</option>{emp.data?.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select><input className={fieldCls} type="date" value={f.start} onChange={e=>setF({...f,start:e.target.value})}/><input className={fieldCls} type="date" value={f.end} onChange={e=>setF({...f,end:e.target.value})}/><Button onClick={()=>save.mutate()}>Solicitar</Button></div></Panel><div className="mt-4 space-y-2">{q.data?.map(v=><Panel key={v.id}><div className="flex items-center gap-3"><div className="flex-1"><p className="text-white">{v.employee_id} · {v.start}–{v.end}</p><p className="text-xs text-dim">{v.days} dias · {v.status}</p></div>{v.status==="Pendente"&&<><Button size="sm" onClick={()=>status.mutate({id:v.id,status:"Aprovada"})}>Aprovar</Button><Button size="sm" variant="outline" onClick={()=>status.mutate({id:v.id,status:"Rejeitada"})}>Rejeitar</Button></>}</div></Panel>)}</div></>;
}

function Payroll() {
  const qc=useQueryClient(); const q=useQuery({queryKey:["hr-payroll"],queryFn:()=>apiGet<any[]>("/hr/payroll")});
  const [period,setPeriod]=useState("");
  const run=useMutation({mutationFn:()=>apiPost("/hr/payroll",{period}),onSuccess:()=>{qc.invalidateQueries({queryKey:["hr-payroll"]});toast.success("Folha calculada")},onError:e=>toast.error(errorMessage(e))});
  return <><PageHeader title="Folha de Pagamento" subtitle="Salário, benefícios, descontos e horas extras."/><Panel><div className="flex gap-2"><input className={fieldCls} placeholder="Período (AAAA-MM)" value={period} onChange={e=>setPeriod(e.target.value)}/><Button onClick={()=>run.mutate()}><Plus className="size-4"/> Calcular folha</Button></div></Panel><div className="mt-4 space-y-3">{q.data?.map(r=><Panel key={r.id}><p className="mb-2 text-white">Competência {r.period}</p>{r.lines.map((l:any)=><div key={l.employee_id} className="grid gap-2 border-t border-line py-2 text-sm sm:grid-cols-5"><span className="text-white">{l.employee_name}</span><span>Base R$ {l.base.toFixed(2)}</span><span>Benefícios R$ {l.benefits.toFixed(2)}</span><span>Descontos R$ {l.discounts.toFixed(2)}</span><span className="text-emerald">Líquido R$ {l.net.toFixed(2)}</span></div>)}</Panel>)}</div></>;
}

function Reviews() {
  const qc=useQueryClient(); const emp=useQuery({queryKey:["hr-employees"],queryFn:()=>apiGet<any[]>("/hr/employees")}); const q=useQuery({queryKey:["hr-reviews"],queryFn:()=>apiGet<any[]>("/hr/reviews")});
  const [f,setF]=useState({cycle:"2026",employee_id:"",goal:"",target:"100",progress:"0",feedback:""});
  const save=useMutation({mutationFn:()=>apiPost("/hr/reviews",{...f,target:Number(f.target),progress:Number(f.progress)}),onSuccess:()=>{qc.invalidateQueries({queryKey:["hr-reviews"]});toast.success("Avaliação registrada")},onError:e=>toast.error(errorMessage(e))});
  return <><PageHeader title="Avaliação de Desempenho e PDI" subtitle="Ciclos, OKRs, metas e feedback."/><Panel><div className="grid gap-2 md:grid-cols-3"><input className={fieldCls} placeholder="Ciclo" value={f.cycle} onChange={e=>setF({...f,cycle:e.target.value})}/><select className={fieldCls} value={f.employee_id} onChange={e=>setF({...f,employee_id:e.target.value})}><option value="">Colaborador</option>{emp.data?.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select><input className={fieldCls} placeholder="Meta / OKR" value={f.goal} onChange={e=>setF({...f,goal:e.target.value})}/><input className={fieldCls} type="number" placeholder="Alvo" value={f.target} onChange={e=>setF({...f,target:e.target.value})}/><input className={fieldCls} type="number" placeholder="Progresso %" value={f.progress} onChange={e=>setF({...f,progress:e.target.value})}/><input className={fieldCls} placeholder="Feedback" value={f.feedback} onChange={e=>setF({...f,feedback:e.target.value})}/></div><Button className="mt-3" onClick={()=>save.mutate()}><Plus className="size-4"/> Registrar avaliação</Button></Panel><div className="mt-4 grid gap-3 sm:grid-cols-2">{q.data?.map(r=><Panel key={r.id}><p className="text-white">{r.goal}</p><p className="text-sm text-dim">Ciclo {r.cycle} · Progresso {r.progress}% / {r.target}%</p><p className="mt-2 text-sm text-[#CCCCCC]">{r.feedback}</p></Panel>)}</div></>;
}
