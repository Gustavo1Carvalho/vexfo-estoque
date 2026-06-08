import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, FileText, FileSpreadsheet, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { movLabel, statusLabel, tipoLabel, statusClass } from "@/lib/equipamento-utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { exportToPdf, exportToExcel, type ExportColumn } from "@/lib/export-utils";

export const Route = createFileRoute("/_app/relatorios")({ component: Page });

type ReportKey =
  | "estoque"
  | "instalados"
  | "recolhidos"
  | "defeituosos"
  | "manutencao"
  | "patrimonio"
  | "movimentacoes";

const REPORTS: { key: ReportKey; label: string; description: string }[] = [
  { key: "estoque", label: "Estoque Atual", description: "Equipamentos disponíveis em estoque (novos e usados)." },
  { key: "instalados", label: "Instalados", description: "Equipamentos atualmente instalados em clientes." },
  { key: "recolhidos", label: "Recolhidos", description: "Equipamentos recolhidos do campo." },
  { key: "defeituosos", label: "Defeituosos", description: "Equipamentos com defeito identificado." },
  { key: "manutencao", label: "Em Manutenção", description: "Equipamentos em processo de manutenção." },
  { key: "patrimonio", label: "Patrimônio dos Clientes", description: "Equipamentos vinculados a clientes (instalados)." },
  { key: "movimentacoes", label: "Movimentações por Período", description: "Histórico de entradas, saídas, instalações e recolhimentos." },
];

function Page() {
  const [report, setReport] = useState<ReportKey>("estoque");

  return (
    <div className="p-6 md:p-8 space-y-6">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Relatórios</h1>
        <p className="text-sm text-muted-foreground">Relatórios operacionais e patrimoniais com exportação em PDF e Excel.</p>
      </header>

      <Tabs value={report} onValueChange={(v) => setReport(v as ReportKey)}>
        <TabsList className="flex flex-wrap h-auto">
          {REPORTS.map((r) => (
            <TabsTrigger key={r.key} value={r.key} className="text-xs md:text-sm">{r.label}</TabsTrigger>
          ))}
        </TabsList>

        {REPORTS.map((r) => (
          <TabsContent key={r.key} value={r.key} className="mt-4">
            {r.key === "movimentacoes" ? (
              <MovimentacoesReport title={r.label} description={r.description} />
            ) : (
              <EquipamentoReport reportKey={r.key} title={r.label} description={r.description} />
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

// ---------- Equipment-based reports ----------

function EquipamentoReport({ reportKey, title, description }: { reportKey: ReportKey; title: string; description: string }) {
  const [search, setSearch] = useState("");

  const { data: equipamentos = [], isLoading } = useQuery({
    queryKey: ["equipamentos-relatorio"],
    queryFn: async () => {
      const { data, error } = await supabase.from("equipamentos").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    const filterByReport = (e: any) => {
      switch (reportKey) {
        case "estoque": return e.status === "novo" || e.status === "usado";
        case "instalados":
        case "patrimonio": return e.status === "instalado";
        case "recolhidos": return e.status === "recolhido";
        case "defeituosos": return e.status === "defeituoso";
        case "manutencao": return e.status === "em_manutencao";
        default: return true;
      }
    };
    const s = search.trim().toLowerCase();
    return equipamentos.filter((e: any) => {
      if (!filterByReport(e)) return false;
      if (!s) return true;
      return [e.modelo, e.marca, e.numero_serie, e.mac_address, e.patrimonio, e.codigo_interno, e.cliente_nome]
        .filter(Boolean).some((v: string) => v.toLowerCase().includes(s));
    });
  }, [equipamentos, search, reportKey]);

  const columns: ExportColumn[] = [
    { header: "Modelo", key: "modelo" },
    { header: "Marca", key: "marca" },
    { header: "Tipo", key: "tipo" },
    { header: "Status", key: "status" },
    { header: "Nº Série", key: "numero_serie" },
    { header: "MAC", key: "mac_address" },
    { header: "Patrimônio", key: "patrimonio" },
    { header: "Código interno", key: "codigo_interno" },
  ];

  const rows = filtered.map((e: any) => ({
    ...e,
    tipo: tipoLabel(e.tipo),
    status: statusLabel(e.status),
  }));

  const handlePdf = () => exportToPdf({ title, columns, rows });
  const handleXlsx = () => exportToExcel({ title, columns, rows });

  return (
    <Card className="shadow-card">
      <CardContent className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handlePdf} disabled={rows.length === 0}>
              <FileText className="mr-2 h-4 w-4" /> Exportar PDF
            </Button>
            <Button variant="outline" onClick={handleXlsx} disabled={rows.length === 0}>
              <FileSpreadsheet className="mr-2 h-4 w-4" /> Exportar Excel
            </Button>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((c) => <TableHead key={c.key}>{c.header}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={columns.length} className="py-8 text-center text-sm text-muted-foreground">Carregando...</TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={columns.length} className="py-10 text-center text-sm text-muted-foreground">Nenhum registro encontrado.</TableCell></TableRow>
              ) : rows.map((r: any) => (
                <TableRow key={r.id}>
                  {columns.map((c) => (
                    <TableCell key={c.key} className="text-sm">
                      {c.key === "status" ? (
                        <Badge variant="outline" className={statusClass(filtered.find((x: any) => x.id === r.id)?.status ?? "")}>{r[c.key] || "—"}</Badge>
                      ) : (r[c.key] || "—")}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="text-xs text-muted-foreground">Total: {rows.length} registro(s)</div>
      </CardContent>
    </Card>
  );
}

// ---------- Movements report ----------

function MovimentacoesReport({ title, description }: { title: string; description: string }) {
  const [search, setSearch] = useState("");
  const [tipo, setTipo] = useState("todos");
  const [dataIni, setDataIni] = useState("");
  const [dataFim, setDataFim] = useState("");

  const { data: movs = [], isLoading } = useQuery({
    queryKey: ["movimentacoes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("movimentacoes")
        .select("*, equipamentos(modelo, marca), profiles:responsavel_id(nome, email)")
        .order("data", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    const ini = dataIni ? new Date(dataIni).getTime() : null;
    const fim = dataFim ? new Date(dataFim).getTime() + 86400000 : null;
    return movs.filter((m: any) => {
      if (tipo !== "todos" && m.tipo !== tipo) return false;
      const t = new Date(m.data).getTime();
      if (ini && t < ini) return false;
      if (fim && t > fim) return false;
      if (!s) return true;
      return [m.equipamentos?.modelo, m.fornecedor, m.nota_fiscal, m.observacao, m.profiles?.nome]
        .filter(Boolean).some((v: string) => v.toLowerCase().includes(s));
    });
  }, [movs, search, tipo, dataIni, dataFim]);

  const columns: ExportColumn[] = [
    { header: "Data", key: "data_fmt" },
    { header: "Tipo", key: "tipo_label" },
    { header: "Equipamento", key: "equipamento" },
    { header: "Quantidade", key: "quantidade" },
    { header: "Fornecedor", key: "fornecedor" },
    { header: "NF", key: "nota_fiscal" },
    { header: "Valor Unitário", key: "valor_unitario" },
    { header: "Responsável", key: "responsavel" },
    { header: "Observação", key: "observacao" },
  ];

  const rows = filtered.map((m: any) => ({
    id: m.id,
    data_fmt: format(new Date(m.data), "dd/MM/yyyy HH:mm"),
    tipo_label: movLabel[m.tipo] ?? m.tipo,
    tipo: m.tipo,
    equipamento: m.equipamentos?.modelo ?? "",
    quantidade: m.quantidade,
    fornecedor: m.fornecedor ?? "",
    nota_fiscal: m.nota_fiscal ?? "",
    valor_unitario: m.valor_unitario ?? "",
    responsavel: m.profiles?.nome ?? "",
    observacao: m.observacao ?? "",
  }));

  const handlePdf = () => exportToPdf({ title, columns, rows });
  const handleXlsx = () => exportToExcel({ title, columns, rows });

  return (
    <Card className="shadow-card">
      <CardContent className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handlePdf} disabled={rows.length === 0}>
              <FileText className="mr-2 h-4 w-4" /> Exportar PDF
            </Button>
            <Button variant="outline" onClick={handleXlsx} disabled={rows.length === 0}>
              <FileSpreadsheet className="mr-2 h-4 w-4" /> Exportar Excel
            </Button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_180px_160px_160px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={tipo} onValueChange={setTipo}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os tipos</SelectItem>
              <SelectItem value="entrada">Entrada</SelectItem>
              <SelectItem value="saida">Saída</SelectItem>
              <SelectItem value="ajuste">Ajuste</SelectItem>
              <SelectItem value="instalacao">Instalação</SelectItem>
              <SelectItem value="recolhimento">Recolhimento</SelectItem>
              <SelectItem value="manutencao">Manutenção</SelectItem>
            </SelectContent>
          </Select>
          <Input type="date" value={dataIni} onChange={(e) => setDataIni(e.target.value)} />
          <Input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
        </div>

        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Equipamento</TableHead>
                <TableHead>Qtd</TableHead>
                <TableHead className="hidden md:table-cell">Fornecedor / NF</TableHead>
                <TableHead className="hidden lg:table-cell">Responsável</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">Nenhuma movimentação encontrada.</TableCell></TableRow>
              ) : filtered.map((m: any) => {
                const isEnt = m.tipo === "entrada" || m.tipo === "recolhimento";
                return (
                  <TableRow key={m.id}>
                    <TableCell className="text-sm whitespace-nowrap">{format(new Date(m.data), "dd/MM/yy HH:mm", { locale: ptBR })}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={isEnt ? "bg-success/15 text-success border-success/30" : "bg-primary/10 text-primary border-primary/20"}>
                        {isEnt ? <ArrowDownToLine className="mr-1 h-3 w-3" /> : <ArrowUpFromLine className="mr-1 h-3 w-3" />}
                        {movLabel[m.tipo] ?? m.tipo}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{m.equipamentos?.modelo ?? "—"}</TableCell>
                    <TableCell>{m.quantidade}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{m.fornecedor ?? "—"}{m.nota_fiscal ? ` · NF ${m.nota_fiscal}` : ""}</TableCell>
                    <TableCell className="hidden lg:table-cell text-sm">{m.profiles?.nome ?? "—"}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <div className="text-xs text-muted-foreground">Total: {filtered.length} movimentação(ões)</div>
      </CardContent>
    </Card>
  );
}
