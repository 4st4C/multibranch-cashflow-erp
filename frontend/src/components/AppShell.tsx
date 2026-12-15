import React from "react";
import { NavLink } from "react-router-dom";
import {
  ArrowLeftRight,
  Building2,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  RotateCcw,
} from "lucide-react";
import { Branch } from "../domain/types";

interface AppShellProps {
  branches: Branch[];
  branchFilter: string;
  onBranchFilterChange: (val: string) => void;
  mode: "API" | "SANDBOX";
  onResetSandbox?: () => void;
  openCount: number;
  children: React.ReactNode;
}

export function AppShell({
  branches,
  branchFilter,
  onBranchFilterChange,
  mode,
  onResetSandbox,
  openCount,
  children,
}: AppShellProps) {
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
      isActive
        ? "bg-teal-500 text-slate-950 shadow-sm"
        : "text-slate-300 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <div className="min-h-screen bg-[#E9EEF4] text-slate-800">
      <header className="bg-[#162B3A] text-white border-b border-[#243F52] shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-teal-600/25 border border-teal-400/30 text-teal-200">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight text-white">
                  MultiBranch Cashflow ERP
                </h1>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                    mode === "API"
                      ? "bg-emerald-500/20 border border-emerald-400/40 text-emerald-200"
                      : "bg-amber-500/20 border border-amber-400/40 text-amber-200"
                  }`}
                >
                  {mode === "API" ? "Laravel + MySQL" : "Sandbox Local"}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Controladoria Multi-Filiais, DRE Gerencial, Transferências Atômicas & Fechamento Contábil
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={branchFilter}
              onChange={(e) => onBranchFilterChange(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#203B4E] border border-[#325670] text-xs font-semibold text-white"
            >
              <option value="ALL">Todas as Filiais (Consolidado)</option>
              {branches.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>

            {mode === "SANDBOX" && onResetSandbox && (
              <button
                onClick={onResetSandbox}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-slate-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Resetar Demo
              </button>
            )}
          </div>
        </div>

        <nav className="max-w-7xl mx-auto px-4 sm:px-6 pb-3 flex flex-wrap gap-2">
          <NavLink to="/" end className={navClass}>
            <LayoutDashboard className="w-4 h-4" />
            Controladoria & DRE
          </NavLink>
          <NavLink to="/entries" className={navClass}>
            <FileSpreadsheet className="w-4 h-4" />
            Lançamentos & Liquidação
            {openCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-full bg-amber-400 text-slate-950 font-bold">
                {openCount}
              </span>
            )}
          </NavLink>
          <NavLink to="/transfers" className={navClass}>
            <ArrowLeftRight className="w-4 h-4" />
            Transferências & Fechamento
          </NavLink>
          <NavLink to="/governance" className={navClass}>
            <History className="w-4 h-4" />
            Centros de Custo & Auditoria
          </NavLink>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
}
