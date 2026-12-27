import { useState } from "react";
import { Mail, MapPin, Phone, Globe, Plus, Trash2, Upload, X, Cake, Flag, Eye, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, fieldCls } from "@/components/common/ui";
import { uid } from "@/hooks/useLocalStore";
import { readImage } from "@/lib/media";
import { cn } from "@/lib/utils";
import { LEVELS, type CvData, type CvLanguage, type Level } from "./store";

const EU_BLUE = "#0E4194";

export function CvBuilder({ cv, set, title, actions, toolbar }: { cv: CvData; set: (patch: Partial<CvData>) => void; title: string; actions?: React.ReactNode; toolbar?: React.ReactNode }) {
  const [skill, setSkill] = useState("");
  const [digital, setDigital] = useState("");
  const [view, setView] = useState<"edit" | "preview">("edit");

  return (
    <>
      <PageHeader title={title} subtitle="Modelo inspirado no Europass. Preencha à esquerda e exporte em PDF." actions={actions} />
      {toolbar && <div className="mb-4 flex flex-wrap items-center gap-2" data-testid="cv-editor-toolbar">{toolbar}</div>}
      <div className="mb-4 grid grid-cols-2 gap-2 xl:hidden" role="group" aria-label="Visualização do currículo">
        <Button variant={view === "edit" ? "default" : "outline"} onClick={() => setView("edit")} aria-pressed={view === "edit"} data-testid="cv-show-editor">
          <Pencil className="size-4" /> Preencher
        </Button>
        <Button variant={view === "preview" ? "default" : "outline"} onClick={() => setView("preview")} aria-pressed={view === "preview"} data-testid="cv-show-preview">
          <Eye className="size-4" /> Prévia
        </Button>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <div className={cn("space-y-4", view === "preview" && "hidden xl:block")}>
          <Panel>
            <h2 className="mb-3 font-heading font-semibold text-white">Dados pessoais</h2>
            <div className="flex flex-col gap-4 sm:flex-row">
              <label className="relative grid size-24 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-lg border border-dashed border-line-2 bg-page hover:border-cyan" data-testid="cv-photo-upload">
                {cv.photo ? <img src={cv.photo} alt="" className="size-full object-cover" /> : <Upload className="size-5 text-dim" />}
                <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) set({ photo: await readImage(f, 400) }); }} />
              </label>
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                <input className={fieldCls} placeholder="Nome completo" value={cv.name} onChange={(e) => set({ name: e.target.value })} data-testid="cv-name" />
                <input className={fieldCls} placeholder="Cargo / título" value={cv.title} onChange={(e) => set({ title: e.target.value })} data-testid="cv-title" />
                <input className={fieldCls} placeholder="E-mail" value={cv.email} onChange={(e) => set({ email: e.target.value })} data-testid="cv-email" />
                <input className={fieldCls} placeholder="Telefone" value={cv.phone} onChange={(e) => set({ phone: e.target.value })} data-testid="cv-phone" />
                <input className={fieldCls} placeholder="Endereço" value={cv.address} onChange={(e) => set({ address: e.target.value })} />
                <input className={fieldCls} placeholder="Site / LinkedIn" value={cv.website} onChange={(e) => set({ website: e.target.value })} />
                <input className={fieldCls} type="date" value={cv.birth} onChange={(e) => set({ birth: e.target.value })} aria-label="Data de nascimento" />
                <input className={fieldCls} placeholder="Nacionalidade" value={cv.nationality} onChange={(e) => set({ nationality: e.target.value })} />
              </div>
            </div>
            <textarea rows={3} className={cn(fieldCls, "mt-3 h-auto py-2")} placeholder="Resumo profissional" value={cv.summary} onChange={(e) => set({ summary: e.target.value })} data-testid="cv-summary" />
          </Panel>

          <Panel>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading font-semibold text-white">Experiência profissional</h2>
              <Button size="sm" onClick={() => set({ experience: [...cv.experience, { id: uid(), role: "", company: "", city: "", from: "", to: "", description: "" }] })} data-testid="cv-add-experience"><Plus className="size-3.5" /> Adicionar</Button>
            </div>
            <div className="space-y-3">
              {cv.experience.map((x, i) => {
                const up = (p: Partial<typeof x>) => set({ experience: cv.experience.map((e) => (e.id === x.id ? { ...e, ...p } : e)) });
                return (
                  <div key={x.id} className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-2">
                    <input className={fieldCls} placeholder="Cargo" value={x.role} onChange={(e) => up({ role: e.target.value })} data-testid={`cv-exp-role-${i}`} />
                    <input className={fieldCls} placeholder="Empresa" value={x.company} onChange={(e) => up({ company: e.target.value })} data-testid={`cv-exp-company-${i}`} />
                    <input className={fieldCls} placeholder="Cidade, país" value={x.city} onChange={(e) => up({ city: e.target.value })} />
                    <div className="grid min-w-0 grid-cols-2 gap-2">
                      <input className={cn(fieldCls, "min-w-0 w-full")} type="month" value={x.from} onChange={(e) => up({ from: e.target.value })} aria-label="Início" />
                      <input className={cn(fieldCls, "min-w-0 w-full")} type="month" value={x.to} onChange={(e) => up({ to: e.target.value })} aria-label="Fim" />
                    </div>
                    <textarea rows={2} className={cn(fieldCls, "h-auto py-2 sm:col-span-2")} placeholder="Atividades e responsabilidades" value={x.description} onChange={(e) => up({ description: e.target.value })} />
                    <button className="justify-self-start text-xs text-dim hover:text-red-400" onClick={() => set({ experience: cv.experience.filter((e) => e.id !== x.id) })}><Trash2 className="inline size-3" /> remover</button>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading font-semibold text-white">Educação e formação</h2>
              <Button size="sm" onClick={() => set({ education: [...cv.education, { id: uid(), title: "", school: "", city: "", from: "", to: "" }] })} data-testid="cv-add-education"><Plus className="size-3.5" /> Adicionar</Button>
            </div>
            <div className="space-y-3">
              {cv.education.map((x, i) => {
                const up = (p: Partial<typeof x>) => set({ education: cv.education.map((e) => (e.id === x.id ? { ...e, ...p } : e)) });
                return (
                  <div key={x.id} className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-2">
                    <input className={fieldCls} placeholder="Curso / título" value={x.title} onChange={(e) => up({ title: e.target.value })} data-testid={`cv-edu-title-${i}`} />
                    <input className={fieldCls} placeholder="Instituição" value={x.school} onChange={(e) => up({ school: e.target.value })} />
                    <input className={fieldCls} placeholder="Cidade, país" value={x.city} onChange={(e) => up({ city: e.target.value })} />
                    <div className="grid min-w-0 grid-cols-2 gap-2">
                      <input className={cn(fieldCls, "min-w-0 w-full")} type="month" value={x.from} onChange={(e) => up({ from: e.target.value })} aria-label="Início" />
                      <input className={cn(fieldCls, "min-w-0 w-full")} type="month" value={x.to} onChange={(e) => up({ to: e.target.value })} aria-label="Fim" />
                    </div>
                    <button className="justify-self-start text-xs text-dim hover:text-red-400" onClick={() => set({ education: cv.education.filter((e) => e.id !== x.id) })}><Trash2 className="inline size-3" /> remover</button>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading font-semibold text-white">Idiomas</h2>
              <Button size="sm" onClick={() => set({ languages: [...cv.languages, { id: uid(), name: "", listening: "B1", reading: "B1", speaking: "B1", writing: "B1" }] })} data-testid="cv-add-language"><Plus className="size-3.5" /> Adicionar</Button>
            </div>
            <input className={cn(fieldCls, "mb-3")} placeholder="Língua materna" value={cv.motherTongue} onChange={(e) => set({ motherTongue: e.target.value })} data-testid="cv-mother-tongue" />
            <div className="space-y-2">
              {cv.languages.map((l, i) => {
                const up = (p: Partial<CvLanguage>) => set({ languages: cv.languages.map((e) => (e.id === l.id ? { ...e, ...p } : e)) });
                return (
                  <div key={l.id} className="flex flex-wrap items-center gap-2">
                    <input className={cn(fieldCls, "w-36")} placeholder="Idioma" value={l.name} onChange={(e) => up({ name: e.target.value })} data-testid={`cv-lang-name-${i}`} />
                    {(["listening", "reading", "speaking", "writing"] as const).map((k) => (
                      <label key={k} className="flex flex-col text-[10px] uppercase text-dim">
                        {{ listening: "Compreensão", reading: "Leitura", speaking: "Fala", writing: "Escrita" }[k]}
                        <select className={cn(fieldCls, "h-9 w-20")} value={l[k]} onChange={(e) => up({ [k]: e.target.value as Level })} data-testid={`cv-lang-${k}-${i}`}>
                          {LEVELS.map((lv) => <option key={lv}>{lv}</option>)}
                        </select>
                      </label>
                    ))}
                    <button className="text-dim hover:text-red-400" onClick={() => set({ languages: cv.languages.filter((e) => e.id !== l.id) })} aria-label="Remover idioma"><Trash2 className="size-4" /></button>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel>
            <h2 className="mb-3 font-heading font-semibold text-white">Competências</h2>
            <TagInput label="Competências técnicas" value={skill} setValue={setSkill} tags={cv.skills} onChange={(skills) => set({ skills })} testId="cv-skill" />
            <TagInput label="Competências digitais" value={digital} setValue={setDigital} tags={cv.digital} onChange={(d) => set({ digital: d })} testId="cv-digital" />
          </Panel>
        </div>

        <div className={cn("xl:sticky xl:top-4 xl:self-start", view === "edit" && "hidden xl:block")}>
          <CvPreview cv={cv} />
        </div>
      </div>
    </>
  );
}

function TagInput({ label, value, setValue, tags, onChange, testId }: { label: string; value: string; setValue: (v: string) => void; tags: string[]; onChange: (t: string[]) => void; testId: string }) {
  return (
    <div className="mb-3">
      <p className="mb-1.5 text-xs uppercase tracking-wider text-dim">{label}</p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (value.trim()) { onChange([...tags, value.trim()]); setValue(""); } }}>
        <input className={fieldCls} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Digite e pressione Enter" data-testid={`${testId}-input`} />
        <Button type="submit" variant="outline" data-testid={`${testId}-add`}><Plus className="size-4" /></Button>
      </form>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {tags.map((t, i) => (
          <span key={`${t}-${i}`} className="inline-flex items-center gap-1 rounded-md bg-line px-2 py-0.5 text-xs text-white">
            {t}<button onClick={() => onChange(tags.filter((_, j) => j !== i))} aria-label={`Remover ${t}`}><X className="size-3 text-dim hover:text-white" /></button>
          </span>
        ))}
      </div>
    </div>
  );
}

const fmtMonth = (m: string) => (m ? new Date(`${m}-01T00:00:00`).toLocaleDateString([], { month: "2-digit", year: "numeric" }) : "");

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="mb-2 border-b-2 pb-1 text-[13px] font-bold uppercase tracking-wider" style={{ color: EU_BLUE, borderColor: EU_BLUE }}>{title}</h3>
      {children}
    </section>
  );
}

export function CvPreview({ cv }: { cv: CvData }) {
  return (
    <div className="print-area mx-auto w-full max-w-[794px] bg-white p-8 text-[#1A1A1A] shadow-[0_20px_60px_rgba(0,0,0,0.5)]" style={{ fontFamily: "'Plus Jakarta Sans Variable', Arial, sans-serif" }} data-testid="cv-preview">
      <header className="flex items-start gap-5 border-b-4 pb-4" style={{ borderColor: EU_BLUE }}>
        {cv.photo && <img src={cv.photo} alt="" className="size-28 rounded object-cover" />}
        <div className="flex-1">
          <h2 className="text-3xl font-bold" style={{ color: EU_BLUE }} data-testid="cv-preview-name">{cv.name || "Seu Nome"}</h2>
          <p className="text-base font-medium text-[#444]">{cv.title || "Cargo / título profissional"}</p>
          <div className="mt-2 grid gap-x-4 gap-y-0.5 text-xs text-[#333] sm:grid-cols-2">
            {cv.email && <p className="flex items-center gap-1.5"><Mail className="size-3" style={{ color: EU_BLUE }} />{cv.email}</p>}
            {cv.phone && <p className="flex items-center gap-1.5"><Phone className="size-3" style={{ color: EU_BLUE }} />{cv.phone}</p>}
            {cv.address && <p className="flex items-center gap-1.5"><MapPin className="size-3" style={{ color: EU_BLUE }} />{cv.address}</p>}
            {cv.website && <p className="flex items-center gap-1.5"><Globe className="size-3" style={{ color: EU_BLUE }} />{cv.website}</p>}
            {cv.birth && <p className="flex items-center gap-1.5"><Cake className="size-3" style={{ color: EU_BLUE }} />{new Date(`${cv.birth}T00:00:00`).toLocaleDateString()}</p>}
            {cv.nationality && <p className="flex items-center gap-1.5"><Flag className="size-3" style={{ color: EU_BLUE }} />{cv.nationality}</p>}
          </div>
        </div>
      </header>
      {cv.summary && <Section title="Sobre mim"><p className="text-sm leading-relaxed">{cv.summary}</p></Section>}
      {cv.experience.length > 0 && (
        <Section title="Experiência profissional">
          {cv.experience.map((x) => (
            <div key={x.id} className="mb-3 grid grid-cols-[110px_1fr] gap-3 text-sm">
              <p className="text-xs text-[#555]">{fmtMonth(x.from)} – {x.to ? fmtMonth(x.to) : "atual"}</p>
              <div>
                <p className="font-bold">{x.role}</p>
                <p className="text-[#444]">{x.company}{x.city && ` · ${x.city}`}</p>
                {x.description && <p className="mt-1 whitespace-pre-line text-[13px]">{x.description}</p>}
              </div>
            </div>
          ))}
        </Section>
      )}
      {cv.education.length > 0 && (
        <Section title="Educação e formação">
          {cv.education.map((x) => (
            <div key={x.id} className="mb-3 grid grid-cols-[110px_1fr] gap-3 text-sm">
              <p className="text-xs text-[#555]">{fmtMonth(x.from)} – {x.to ? fmtMonth(x.to) : "atual"}</p>
              <div><p className="font-bold">{x.title}</p><p className="text-[#444]">{x.school}{x.city && ` · ${x.city}`}</p></div>
            </div>
          ))}
        </Section>
      )}
      {(cv.motherTongue || cv.languages.length > 0) && (
        <Section title="Competências linguísticas">
          {cv.motherTongue && <p className="mb-2 text-sm">Língua materna: <b>{cv.motherTongue}</b></p>}
          {cv.languages.length > 0 && (
            <table className="w-full border-collapse text-xs" data-testid="cv-preview-languages">
              <thead>
                <tr style={{ background: "#E8EEF8" }}>
                  <th className="p-1.5 text-left">Idioma</th><th className="p-1.5">Compreensão oral</th><th className="p-1.5">Leitura</th><th className="p-1.5">Produção oral</th><th className="p-1.5">Escrita</th>
                </tr>
              </thead>
              <tbody>
                {cv.languages.map((l) => (
                  <tr key={l.id} className="border-b border-[#DDD] text-center">
                    <td className="p-1.5 text-left font-semibold">{l.name}</td><td>{l.listening}</td><td>{l.reading}</td><td>{l.speaking}</td><td>{l.writing}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="mt-1 text-[10px] text-[#777]">Níveis: A1/A2 utilizador básico · B1/B2 independente · C1/C2 proficiente (Quadro Europeu Comum de Referência)</p>
        </Section>
      )}
      {(cv.skills.length > 0 || cv.digital.length > 0) && (
        <Section title="Competências">
          {cv.skills.length > 0 && <p className="mb-1 text-sm"><b>Técnicas:</b> {cv.skills.join(" · ")}</p>}
          {cv.digital.length > 0 && <p className="text-sm"><b>Digitais:</b> {cv.digital.join(" · ")}</p>}
        </Section>
      )}
    </div>
  );
}
