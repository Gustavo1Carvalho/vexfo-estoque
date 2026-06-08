import type { LucideIcon } from "lucide-react";
import { Router, Wifi, Cable, Plug, Radio, Box, ArrowRightLeft, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";

export type EquipamentoTipo =
  | "roteador" | "onu" | "switch" | "access_point" | "repetidor"
  | "cabo" | "fonte" | "conversor" | "antena" | "outro";

export type EquipamentoStatus =
  | "novo" | "usado" | "instalado" | "recolhido" | "defeituoso" | "em_manutencao" | "baixado";

export const tipoOptions: { value: EquipamentoTipo; label: string }[] = [
  { value: "roteador", label: "Roteador" },
  { value: "onu", label: "ONU" },
  { value: "switch", label: "Switch" },
  { value: "access_point", label: "Access Point" },
  { value: "repetidor", label: "Repetidor" },
  { value: "cabo", label: "Cabo" },
  { value: "fonte", label: "Fonte" },
  { value: "conversor", label: "Conversor" },
  { value: "antena", label: "Antena" },
  { value: "outro", label: "Outro" },
];

export const statusOptions: { value: EquipamentoStatus; label: string }[] = [
  { value: "novo", label: "Novo" },
  { value: "usado", label: "Usado" },
  { value: "instalado", label: "Instalado" },
  { value: "recolhido", label: "Recolhido" },
  { value: "defeituoso", label: "Defeituoso" },
  { value: "em_manutencao", label: "Em manutenção" },
  { value: "baixado", label: "Baixado" },
];

export const tipoLabel = (t: string) => tipoOptions.find((o) => o.value === t)?.label ?? t;
export const statusLabel = (s: string) => statusOptions.find((o) => o.value === s)?.label ?? s;

export const tipoIcon: Record<EquipamentoTipo, LucideIcon> = {
  roteador: Router,
  onu: Wifi,
  switch: ArrowRightLeft,
  access_point: Wifi,
  repetidor: Radio,
  cabo: Cable,
  fonte: Plug,
  conversor: ArrowRightLeft,
  antena: Radio,
  outro: Box,
};

export const statusClass = (s: string) => {
  switch (s) {
    case "novo": return "bg-primary/10 text-primary border-primary/20";
    case "usado": return "bg-accent text-accent-foreground border-border";
    case "instalado": return "bg-success/15 text-success border-success/30";
    case "recolhido": return "bg-warning/15 text-warning-foreground border-warning/30";
    case "defeituoso": return "bg-destructive/15 text-destructive border-destructive/30";
    case "em_manutencao": return "bg-warning/15 text-warning-foreground border-warning/30";
    case "baixado": return "bg-muted text-muted-foreground border-border";
    default: return "bg-muted text-muted-foreground";
  }
};

export const movIcon = {
  entrada: ArrowDownToLine,
  saida: ArrowUpFromLine,
  ajuste: ArrowRightLeft,
  instalacao: ArrowUpFromLine,
  recolhimento: ArrowDownToLine,
  manutencao: ArrowRightLeft,
} as const;

export const movLabel: Record<string, string> = {
  entrada: "Entrada",
  saida: "Saída",
  ajuste: "Ajuste",
  instalacao: "Instalação",
  recolhimento: "Recolhimento",
  manutencao: "Manutenção",
};
