import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, fieldCls } from "@/components/common/ui";
import { apiPut } from "@/lib/api";
import { useWorkspace } from "@/shared/WorkspaceContext";
import { useAuthMe } from "@/shared/auth";
import type { Profile } from "@/shared/types";

export default function ProfilePage() {
  const { profile } = useWorkspace();
  const { user } = useAuthMe();
  const qc = useQueryClient();
  const [f, setF] = useState({ full_name: profile.full_name, company_name: profile.company_name, segment: profile.segment });
  useEffect(() => setF({ full_name: profile.full_name, company_name: profile.company_name, segment: profile.segment }), [profile]);
  const save = useMutation({
    mutationFn: () => apiPut<Profile>("/me", f),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["me"] });
      toast.success("Perfil atualizado");
    },
  });
  return (
    <div className="w-full max-w-none" data-testid="profile-page">
      <PageHeader title="Meu perfil" subtitle="Dados da conta, empresa e acesso." icon={<span className="grid size-10 place-items-center rounded-xl border border-cyan/30 bg-cyan/10"><UserRound className="size-5 text-cyan" /></span>} />
      <div className="grid w-full gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel className="w-full">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 text-sm text-dim">Nome completo<input className={fieldCls} value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} /></label>
            <label className="space-y-1.5 text-sm text-dim">Empresa / marca<input className={fieldCls} value={f.company_name} onChange={e => setF({ ...f, company_name: e.target.value })} /></label>
            <label className="space-y-1.5 text-sm text-dim md:col-span-2">Segmento<input className={fieldCls} value={f.segment} onChange={e => setF({ ...f, segment: e.target.value })} /></label>
          </div>
          <div className="mt-5 flex justify-end"><Button disabled={save.isPending} onClick={() => save.mutate()} data-testid="profile-save">Salvar perfil</Button></div>
        </Panel>
        <Panel className="w-full">
          <p className="text-sm font-medium text-white">Dados da conta</p>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-dim">E-mail</dt><dd className="truncate text-right text-white">{user?.email}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-dim">País</dt><dd className="text-white">{profile.country}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-dim">Moeda</dt><dd className="text-white">{profile.currency}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-dim">Documento</dt><dd className="text-white">{profile.doc_masked}</dd></div>
          </dl>
        </Panel>
      </div>
    </div>
  );
}
