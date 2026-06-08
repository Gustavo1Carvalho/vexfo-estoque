import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";

type MovTipo = "entrada" | "saida" | "instalacao" | "recolhimento";

const titles: Record<MovTipo, { title: string; description: string; submit: string; success: string; gradient: string; defaultStatus: string; statuses: { v: string; l: string }[] }> = {
  entrada: {
    title: "Registrar entrada",
    description: "Recebimento de equipamento no estoque (compra ou devolução).",
    submit: "Registrar entrada",
    success: "Entrada registrada",
    gradient: "bg-gradient-green",
    defaultStatus: "novo",
    statuses: [{ v: "novo", l: "Novo" }, { v: "usado", l: "Usado" }, { v: "em_manutencao", l: "Em manutenção" }],
  },
  saida: {
    title: "Registrar saída",
    description: "Saída de equipamento do estoque (manutenção, baixa).",
    submit: "Registrar saída",
    success: "Saída registrada",
    gradient: "bg-gradient-blue",
    defaultStatus: "baixado",
    statuses: [{ v: "em_manutencao", l: "Em manutenção" }, { v: "baixado", l: "Baixado" }, { v: "defeituoso", l: "Defeituoso" }],
  },
  instalacao: {
    title: "Registrar instalação",
    description: "Equipamento instalado em cliente.",
    submit: "Registrar instalação",
    success: "Instalação registrada",
    gradient: "bg-gradient-blue",
    defaultStatus: "instalado",
    statuses: [{ v: "instalado", l: "Instalado em cliente" }],
  },
  recolhimento: {
    title: "Registrar recolhimento",
    description: "Equipamento recolhido do cliente e devolvido ao estoque.",
    submit: "Registrar recolhimento",
    success: "Recolhimento registrado",
    gradient: "bg-gradient-green",
    defaultStatus: "recolhido",
    statuses: [{ v: "recolhido", l: "Recolhido" }, { v: "usado", l: "Usado" }, { v: "defeituoso", l: "Defeituoso" }, { v: "em_manutencao", l: "Em manutenção" }],
  },
};

const schema = z.object({
  equipamento_id: z.string().uuid("Selecione o equipamento"),
  quantidade: z.number().int().min(1).max(9999),
  fornecedor: z.string().max(120).optional().or(z.literal("")),
  nota_fiscal: z.string().max(60).optional().or(z.literal("")),
  valor_unitario: z.string().optional().or(z.literal("")),
  observacao: z.string().max(1000).optional().or(z.literal("")),
});

export function MovimentacaoForm({ tipo }: { tipo: MovTipo }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [equipamentoId, setEquipamentoId] = useState("");
  const [quantidade, setQuantidade] = useState(1);
  const [fornecedor, setFornecedor] = useState("");
  const [nf, setNf] = useState("");
  const [valor, setValor] = useState("");
  const [obs, setObs] = useState("");
  const cfg = titles[tipo];
  const [novoStatus, setNovoStatus] = useState<string>(cfg.defaultStatus);

  const { data: equipamentos = [] } = useQuery({
    queryKey: ["equipamentos-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("equipamentos").select("id, modelo, marca, status").order("modelo");
      if (error) throw error;
      return data;
    },
  });

  const submit = useMutation({
    mutationFn: async () => {
      const parsed = schema.parse({
        equipamento_id: equipamentoId, quantidade, fornecedor, nota_fiscal: nf,
        valor_unitario: valor, observacao: obs,
      });
      const { error } = await supabase.from("movimentacoes").insert({
        tipo, equipamento_id: parsed.equipamento_id, quantidade: parsed.quantidade,
        fornecedor: parsed.fornecedor || null, nota_fiscal: parsed.nota_fiscal || null,
        valor_unitario: parsed.valor_unitario ? Number(parsed.valor_unitario) : null,
        observacao: parsed.observacao || null,
        responsavel_id: user?.id ?? null,
      });
      if (error) throw error;

      if (novoStatus) {
        const { error: upErr } = await supabase.from("equipamentos").update({ status: novoStatus as any }).eq("id", parsed.equipamento_id);
        if (upErr) throw upErr;
      }
    },
    onSuccess: () => {
      toast.success(cfg.success);
      qc.invalidateQueries({ queryKey: ["movimentacoes"] });
      qc.invalidateQueries({ queryKey: ["movimentacoes-recent"] });
      qc.invalidateQueries({ queryKey: ["equipamentos"] });
      qc.invalidateQueries({ queryKey: ["equipamentos-all"] });
      qc.invalidateQueries({ queryKey: ["equipamentos-list"] });
      setEquipamentoId(""); setQuantidade(1); setFornecedor(""); setNf(""); setValor(""); setObs("");
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao registrar"),
  });

  const isEntrada = tipo === "entrada";
  const showFornecedor = tipo === "entrada";
  const statusOptions = cfg.statuses;

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle>{cfg.title}</CardTitle>
        <CardDescription>{cfg.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => { e.preventDefault(); submit.mutate(); }} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2 space-y-2">
            <Label>Equipamento *</Label>
            <Select value={equipamentoId} onValueChange={setEquipamentoId}>
              <SelectTrigger><SelectValue placeholder="Selecione o equipamento" /></SelectTrigger>
              <SelectContent>
                {equipamentos.map((e: any) => (
                  <SelectItem key={e.id} value={e.id}>{e.modelo} {e.marca ? `· ${e.marca}` : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Quantidade *</Label>
            <Input type="number" min={1} value={quantidade} onChange={(e) => setQuantidade(Number(e.target.value))} required />
          </div>
          <div className="space-y-2">
            <Label>Novo status do equipamento</Label>
            <Select value={novoStatus} onValueChange={setNovoStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {statusOptions.map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {showFornecedor && (
            <>
              <div className="space-y-2"><Label>Fornecedor</Label><Input value={fornecedor} onChange={(e) => setFornecedor(e.target.value)} /></div>
              <div className="space-y-2"><Label>Nota Fiscal</Label><Input value={nf} onChange={(e) => setNf(e.target.value)} /></div>
              <div className="space-y-2 md:col-span-2"><Label>Valor unitário (R$)</Label><Input type="number" step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} /></div>
            </>
          )}
          <div className="md:col-span-2 space-y-2">
            <Label>Observação</Label>
            <Textarea value={obs} onChange={(e) => setObs(e.target.value)} maxLength={1000}
              placeholder={isEntrada ? "Ex.: compra lote 23/05, fornecedor X..." : "Ex.: instalação cliente João, OS #1234..."} />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" disabled={submit.isPending || !equipamentoId}
              className={`${cfg.gradient} text-white hover:opacity-90`}>
              {submit.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {cfg.submit}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}