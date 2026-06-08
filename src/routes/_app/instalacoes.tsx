import { createFileRoute } from "@tanstack/react-router";
import { MovimentacaoForm } from "@/components/movimentacao-form";

export const Route = createFileRoute("/_app/instalacoes")({ component: Page });

function Page() {
  return (
    <div className="p-6 md:p-8 space-y-6 max-w-3xl">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Instalações</h1>
        <p className="text-sm text-muted-foreground">Registre instalações de equipamentos em clientes.</p>
      </header>
      <MovimentacaoForm tipo="instalacao" />
    </div>
  );
}