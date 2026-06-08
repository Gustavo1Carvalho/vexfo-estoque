import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { tipoOptions, statusOptions, tipoLabel, statusLabel, statusClass } from "@/lib/equipamento-utils";

export const Route = createFileRoute("/_app/equipamentos")({ component: Page });

const schema = z.object({
  modelo: z.string().trim().min(1, "Modelo obrigatório").max(120),
  tipo: z.enum(["roteador", "onu", "switch", "access_point", "repetidor", "cabo", "fonte", "conversor", "antena", "outro"]),
  status: z.enum(["novo", "usado", "instalado", "recolhido", "defeituoso", "em_manutencao", "baixado"]),
  marca: z.string().max(80).optional().or(z.literal("")),
  fabricante: z.string().max(80).optional().or(z.literal("")),
  numero_serie: z.string().max(80).optional().or(z.literal("")),
  mac_address: z.string().max(40).optional().or(z.literal("")),
  patrimonio: z.string().max(40).optional().or(z.literal("")),
  codigo_interno: z.string().max(40).optional().or(z.literal("")),
  valor: z.string().optional().or(z.literal("")),
  data_aquisicao: z.string().optional().or(z.literal("")),
  observacoes: z.string().max(1000).optional().or(z.literal("")),
});

type FormState = z.input<typeof schema>;

const empty: FormState = {
  modelo: "", tipo: "roteador", status: "novo", marca: "", fabricante: "",
  numero_serie: "", mac_address: "", patrimonio: "", codigo_interno: "",
  valor: "", data_aquisicao: "", observacoes: "",
};

function Page() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [tipoFilter, setTipoFilter] = useState<string>("todos");
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(empty);

  const { data: equipamentos = [], isLoading } = useQuery({
    queryKey: ["equipamentos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("equipamentos").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return equipamentos.filter((e: any) => {
      if (tipoFilter !== "todos" && e.tipo !== tipoFilter) return false;
      if (statusFilter !== "todos" && e.status !== statusFilter) return false;
      if (!s) return true;
      return [e.modelo, e.marca, e.numero_serie, e.mac_address, e.patrimonio, e.codigo_interno]
        .filter(Boolean).some((v: string) => v.toLowerCase().includes(s));
    });
  }, [equipamentos, search, tipoFilter, statusFilter]);

  const upsert = useMutation({
    mutationFn: async (input: FormState) => {
      const parsed = schema.parse(input);
      const payload: any = {
        modelo: parsed.modelo, tipo: parsed.tipo, status: parsed.status,
        marca: parsed.marca || null, fabricante: parsed.fabricante || null,
        numero_serie: parsed.numero_serie || null, mac_address: parsed.mac_address || null,
        patrimonio: parsed.patrimonio || null, codigo_interno: parsed.codigo_interno || null,
        valor: parsed.valor ? Number(parsed.valor) : null,
        data_aquisicao: parsed.data_aquisicao || null,
        observacoes: parsed.observacoes || null,
      };
      if (editing) {
        const { error } = await supabase.from("equipamentos").update(payload).eq("id", editing);
        if (error) throw error;
      } else {
        payload.created_by = user?.id ?? null;
        const { error } = await supabase.from("equipamentos").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Equipamento atualizado" : "Equipamento cadastrado");
      qc.invalidateQueries({ queryKey: ["equipamentos"] });
      qc.invalidateQueries({ queryKey: ["equipamentos-all"] });
      setOpen(false); setEditing(null); setForm(empty);
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao salvar"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("equipamentos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Equipamento removido");
      qc.invalidateQueries({ queryKey: ["equipamentos"] });
      qc.invalidateQueries({ queryKey: ["equipamentos-all"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao remover"),
  });

  const openNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (eq: any) => {
    setEditing(eq.id);
    setForm({
      modelo: eq.modelo ?? "", tipo: eq.tipo, status: eq.status,
      marca: eq.marca ?? "", fabricante: eq.fabricante ?? "",
      numero_serie: eq.numero_serie ?? "", mac_address: eq.mac_address ?? "",
      patrimonio: eq.patrimonio ?? "", codigo_interno: eq.codigo_interno ?? "",
      valor: eq.valor != null ? String(eq.valor) : "",
      data_aquisicao: eq.data_aquisicao ?? "",
      observacoes: eq.observacoes ?? "",
    });
    setOpen(true);
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Equipamentos</h1>
          <p className="text-sm text-muted-foreground">Patrimônio e inventário cadastrados no sistema.</p>
        </div>
        <Button onClick={openNew} className="bg-gradient-blue text-primary-foreground hover:opacity-90">
          <Plus className="mr-2 h-4 w-4" /> Novo equipamento
        </Button>
      </header>

      <Card className="shadow-card">
        <CardContent className="p-4 space-y-4">
          <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Buscar por modelo, série, MAC, patrimônio..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select value={tipoFilter} onValueChange={setTipoFilter}>
              <SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos</SelectItem>
                {tipoOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os status</SelectItem>
                {statusOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Modelo</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Nº Série</TableHead>
                  <TableHead className="hidden lg:table-cell">Patrimônio</TableHead>
                  <TableHead className="hidden lg:table-cell">MAC</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">Carregando...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">Nenhum equipamento encontrado.</TableCell></TableRow>
                ) : filtered.map((eq: any) => (
                  <TableRow key={eq.id}>
                    <TableCell className="font-medium">{eq.modelo}<div className="text-xs text-muted-foreground">{eq.marca}</div></TableCell>
                    <TableCell>{tipoLabel(eq.tipo)}</TableCell>
                    <TableCell><Badge variant="outline" className={statusClass(eq.status)}>{statusLabel(eq.status)}</Badge></TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{eq.numero_serie ?? "—"}</TableCell>
                    <TableCell className="hidden lg:table-cell text-sm">{eq.patrimonio ?? "—"}</TableCell>
                    <TableCell className="hidden lg:table-cell text-sm">{eq.mac_address ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(eq)} aria-label="Editar">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => { if (confirm(`Remover ${eq.modelo}?`)) remove.mutate(eq.id); }} aria-label="Remover">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar equipamento" : "Novo equipamento"}</DialogTitle>
            <DialogDescription>Preencha as informações do equipamento.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); upsert.mutate(form); }} className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2 space-y-2">
              <Label>Modelo *</Label>
              <Input value={form.modelo} onChange={(e) => setForm({ ...form, modelo: e.target.value })} required maxLength={120} />
            </div>
            <div className="space-y-2">
              <Label>Tipo *</Label>
              <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v as any })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{tipoOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status *</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as any })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{statusOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Marca</Label><Input value={form.marca} onChange={(e) => setForm({ ...form, marca: e.target.value })} /></div>
            <div className="space-y-2"><Label>Fabricante</Label><Input value={form.fabricante} onChange={(e) => setForm({ ...form, fabricante: e.target.value })} /></div>
            <div className="space-y-2"><Label>Nº Série</Label><Input value={form.numero_serie} onChange={(e) => setForm({ ...form, numero_serie: e.target.value })} /></div>
            <div className="space-y-2"><Label>MAC Address</Label><Input value={form.mac_address} onChange={(e) => setForm({ ...form, mac_address: e.target.value })} /></div>
            <div className="space-y-2"><Label>Patrimônio</Label><Input value={form.patrimonio} onChange={(e) => setForm({ ...form, patrimonio: e.target.value })} /></div>
            <div className="space-y-2"><Label>Código interno</Label><Input value={form.codigo_interno} onChange={(e) => setForm({ ...form, codigo_interno: e.target.value })} /></div>
            <div className="space-y-2"><Label>Valor (R$)</Label><Input type="number" step="0.01" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} /></div>
            <div className="space-y-2"><Label>Data de aquisição</Label><Input type="date" value={form.data_aquisicao} onChange={(e) => setForm({ ...form, data_aquisicao: e.target.value })} /></div>
            <div className="md:col-span-2 space-y-2">
              <Label>Observações</Label>
              <Textarea value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} maxLength={1000} />
            </div>
            <DialogFooter className="md:col-span-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={upsert.isPending} className="bg-gradient-blue text-primary-foreground hover:opacity-90">
                {editing ? "Salvar alterações" : "Cadastrar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
