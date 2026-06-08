import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Boxes, PackageCheck, PackageX, Wrench, ArrowDownToLine, ArrowUpFromLine, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from "recharts";
import { statusLabel, tipoLabel, statusClass, movLabel } from "@/lib/equipamento-utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export const Route = createFileRoute("/_app/dashboard")({ component: Dashboard });

const CHART_COLORS = ["oklch(0.56 0.24 265)", "oklch(0.78 0.16 220)", "oklch(0.78 0.18 140)", "oklch(0.86 0.19 130)", "oklch(0.27 0.16 270)", "oklch(0.78 0.17 75)", "oklch(0.6 0.23 25)"];

function Dashboard() {
  const { data: equipamentos = [] } = useQuery({
    queryKey: ["equipamentos-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("equipamentos").select("id, modelo, tipo, status");
      if (error) throw error;
      return data;
    },
  });

  const { data: movs = [] } = useQuery({
    queryKey: ["movimentacoes-recent"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("movimentacoes")
        .select("id, tipo, quantidade, data, observacao, equipamento_id, equipamentos(modelo)")
        .order("data", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

  const counts = {
    total: equipamentos.length,
    novos: equipamentos.filter((e) => e.status === "novo").length,
    usados: equipamentos.filter((e) => e.status === "usado").length,
    instalados: equipamentos.filter((e) => e.status === "instalado").length,
    recolhidos: equipamentos.filter((e) => e.status === "recolhido").length,
    defeituosos: equipamentos.filter((e) => e.status === "defeituoso").length,
    manutencao: equipamentos.filter((e) => e.status === "em_manutencao").length,
  };

  const porModelo = Object.entries(
    equipamentos.reduce<Record<string, number>>((acc, e) => { acc[e.modelo] = (acc[e.modelo] || 0) + 1; return acc; }, {})
  ).map(([modelo, qtd]) => ({ modelo, qtd })).slice(0, 8);

  const porStatus = Object.entries(
    equipamentos.reduce<Record<string, number>>((acc, e) => { acc[e.status] = (acc[e.status] || 0) + 1; return acc; }, {})
  ).map(([k, v]) => ({ name: statusLabel(k), value: v }));

  const cards = [
    { label: "Total de Equipamentos", value: counts.total, icon: Boxes, gradient: "bg-gradient-blue" },
    { label: "Novos em estoque", value: counts.novos, icon: PackageCheck, gradient: "bg-gradient-green" },
    { label: "Usados", value: counts.usados, icon: Boxes, gradient: "" },
    { label: "Instalados", value: counts.instalados, icon: ArrowUpFromLine, gradient: "" },
    { label: "Recolhidos", value: counts.recolhidos, icon: ArrowDownToLine, gradient: "" },
    { label: "Defeituosos", value: counts.defeituosos, icon: AlertTriangle, gradient: "" },
    { label: "Em manutenção", value: counts.manutencao, icon: Wrench, gradient: "" },
  ];

  return (
    <div className="p-6 md:p-8 space-y-6">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Visão geral do estoque e patrimônio em tempo real.</p>
      </header>

      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="shadow-card overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">{c.label}</p>
                  <p className="mt-2 text-3xl font-bold">{c.value}</p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${c.gradient || "bg-accent"}`}>
                  <c.icon className={`h-5 w-5 ${c.gradient ? "text-white" : "text-primary"}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="shadow-card">
          <CardHeader><CardTitle className="text-base">Equipamentos por modelo</CardTitle></CardHeader>
          <CardContent className="h-72">
            {porModelo.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={porModelo}>
                  <XAxis dataKey="modelo" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="qtd" fill="oklch(0.56 0.24 265)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader><CardTitle className="text-base">Equipamentos por status</CardTitle></CardHeader>
          <CardContent className="h-72">
            {porStatus.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={porStatus} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={3}>
                    {porStatus.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-card">
        <CardHeader><CardTitle className="text-base">Últimas movimentações</CardTitle></CardHeader>
        <CardContent>
          {movs.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma movimentação registrada ainda.</p>
          ) : (
            <div className="divide-y">
              {movs.map((m: any) => (
                <div key={m.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <div className="font-medium">{movLabel[m.tipo] ?? m.tipo} · {m.equipamentos?.modelo ?? "—"}</div>
                    <div className="text-xs text-muted-foreground">{m.observacao ?? "Sem observação"}</div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className={statusClass(m.tipo === "entrada" ? "novo" : "usado")}>Qtd {m.quantidade}</Badge>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {format(new Date(m.data), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EmptyChart() {
  return <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Sem dados para exibir</div>;
}
