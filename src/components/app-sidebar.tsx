import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, Boxes, ArrowDownToLine, ArrowUpFromLine, Wrench, PackageOpen, FileBarChart, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

const items = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/equipamentos", label: "Equipamentos", icon: Boxes },
  { to: "/entradas", label: "Entradas", icon: ArrowDownToLine },
  { to: "/saidas", label: "Saídas", icon: ArrowUpFromLine },
  { to: "/instalacoes", label: "Instalações", icon: Wrench },
  { to: "/recolhimentos", label: "Recolhimentos", icon: PackageOpen },
  { to: "/relatorios", label: "Relatórios", icon: FileBarChart },
] as const;

export function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col bg-gradient-sidebar border-r border-[#E5EEF9] text-[#0A1E5E]">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-[#E5EEF9] bg-white/60 backdrop-blur">
        <img src="/vexfo.png" alt="VEXFO Fibra" className="h-12 w-12 rounded-lg shadow-sm bg-white p-1 ring-1 ring-[#E5EEF9]" />
        <div>
          <div className="text-base font-bold leading-tight text-[#0A1E5E]">VEXFO Fibra</div>
          <div className="text-xs text-[#0A1E5E]/60">Sistema de Estoque</div>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {items.map((it) => {
          const active = path.startsWith(it.to);
          return (
            <Link key={it.to} to={it.to}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-gradient-to-br from-[#0057FF] to-[#22C7F0] text-white font-semibold shadow-sm"
                  : "text-[#0A1E5E]/85 hover:bg-[#E0F2FE] hover:text-[#0A1E5E]"
              }`}>
              <it.icon className="h-4 w-4" />
              {it.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-[#E5EEF9] p-4">
        <div className="mb-3">
          <div className="text-sm font-medium truncate text-[#0A1E5E]">{user?.email}</div>
          <div className="text-xs text-[#0A1E5E]/60">Administrador</div>
        </div>
        <Button variant="ghost" size="sm" className="w-full justify-start text-[#0A1E5E]/80 hover:bg-[#E0F2FE] hover:text-[#0A1E5E]"
          onClick={async () => { await signOut(); navigate({ to: "/login" }); }}>
          <LogOut className="mr-2 h-4 w-4" /> Sair
        </Button>
      </div>
    </aside>
  );
}
