import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { ErpPayload } from "./domain/types";
import { ControladoriaPage } from "./pages/ControladoriaPage";
import { EntriesPage } from "./pages/EntriesPage";
import { GovernancePage } from "./pages/GovernancePage";
import { TransfersAndClosurePage } from "./pages/TransfersAndClosurePage";
import { CreateEntryInput, CreateTransferInput, ErpRepository } from "./repositories/ErpRepository";
import { HttpErpRepository } from "./repositories/HttpErpRepository";
import { SandboxErpRepository } from "./repositories/SandboxErpRepository";

export default function App() {
  const httpRepo = useRef(new HttpErpRepository());
  const sandboxRepo = useRef(new SandboxErpRepository());
  const [repo, setRepo] = useState<ErpRepository>(httpRepo.current);
  const [branchFilter, setBranchFilter] = useState<string>("ALL");
  const [data, setData] = useState<ErpPayload | null>(null);

  const loadData = useCallback(
    async (activeRepo: ErpRepository) => {
      const payload = await activeRepo.getDashboard(branchFilter);
      setData(payload);
    },
    [branchFilter]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadData(repo);
      } catch {
        if (!cancelled && repo.mode === "API") {
          setRepo(sandboxRepo.current);
          await loadData(sandboxRepo.current);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [repo, loadData]);

  async function handleCreateEntry(input: CreateEntryInput) {
    await repo.createEntry(input);
    await loadData(repo);
  }

  async function handleSettleEntry(id: number) {
    await repo.settleEntry(id);
    await loadData(repo);
  }

  async function handleCreateTransfer(input: CreateTransferInput) {
    await repo.createTransfer(input);
    await loadData(repo);
  }

  async function handleClosePeriod(periodYm: string, closedBy: string, notes?: string) {
    await repo.closePeriod(periodYm, closedBy, notes);
    await loadData(repo);
  }

  async function handleResetSandbox() {
    sandboxRepo.current.resetSandbox();
    await loadData(sandboxRepo.current);
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#E9EEF4] flex items-center justify-center text-slate-700 text-sm font-medium">
        Carregando controladoria multi-filiais...
      </div>
    );
  }

  const openCount = data.entries.filter((e) => e.status === "OPEN").length;

  return (
    <BrowserRouter>
      <AppShell
        branches={data.branches}
        branchFilter={branchFilter}
        onBranchFilterChange={setBranchFilter}
        mode={repo.mode}
        onResetSandbox={repo.mode === "SANDBOX" ? handleResetSandbox : undefined}
        openCount={openCount}
      >
        <Routes>
          <Route path="/" element={<ControladoriaPage data={data} />} />
          <Route
            path="/entries"
            element={
              <EntriesPage
                data={data}
                onCreateEntry={handleCreateEntry}
                onSettleEntry={handleSettleEntry}
              />
            }
          />
          <Route
            path="/transfers"
            element={
              <TransfersAndClosurePage
                data={data}
                onCreateTransfer={handleCreateTransfer}
                onClosePeriod={handleClosePeriod}
              />
            }
          />
          <Route path="/governance" element={<GovernancePage data={data} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
