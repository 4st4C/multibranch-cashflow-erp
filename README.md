# MultiBranch Cashflow ERP

Plataforma Full-Stack de **Controladoria Multi-Filiais**, **DRE Gerencial em Tempo Real**, **Transferências Atômicas Inter-Filiais** e **Fechamento Contábil de Competência** construída com **Laravel (PHP 8.3) + MySQL 8** no back-end e **React 18 + TypeScript + React Router** no front-end.

---

## Arquitetura & Decisões de Engenharia

```mermaid
flowchart LR
    UI["React 18 + React Router\n(Controladoria/DRE, Entries, Transfers/Closure, Governance)"]
    REPO["ErpRepository\n(Interface Contratual)"]
    HTTP["HttpErpRepository\n(REST API)"]
    SBX["SandboxErpRepository\n(LocalStorage + DRE Engine)"]
    CTRL["ErpDashboardController\n(Form Validation)"]
    SVC["CashflowService\n(DB::transaction + lockForUpdate + Period Lock)"]
    DB[("MySQL 8.0\n(Branches, CostCenters, LedgerEntries, Transfers, Closures, AuditLog)")]

    UI --> REPO
    REPO --> HTTP --> CTRL --> SVC --> DB
    REPO -. fallback offline .-> SBX
```

### Destaques Técnicos Implementados

1. **Concorrência & Integridade Transacional (`DB::transaction` + `lockForUpdate`)**:
   - Lançamentos liquidados (`SETTLED`), liquidação de títulos em aberto (`OPEN → SETTLED`) e transferências inter-filiais executam dentro de transações atômicas com bloqueio pessimista nas linhas afetadas.
   - Nas transferências inter-filiais, os bloqueios das filiais são adquiridos em ordem crescente de `id` para prevenir *deadlocks* em operações simultâneas cruzadas, validando saldo disponível antes do débito.
2. **Fechamento Contábil de Competência (`PeriodClosure`)**:
   - Ao encerrar um mês (`YYYY-MM`), o domínio bloqueia retroativamente novos lançamentos, liquidações ou transferências naquela competência, preservando a integridade do balancete fechado.
3. **DRE Gerencial & Monitoramento de Centros de Custo**:
   - Consolidação dinâmica por filial ou visão corporativa (`Receita Bruta → Impostos → Receita Líquida → Custos Diretos → Margem de Contribuição → OPEX → EBITDA → Resultado Financeiro → Lucro Líquido`), somada a alertas automáticos de consumo orçamentário (85% e 100%) e *runway* de liquidez.
4. **Padrão Repository & Navegação Multi-página**:
   - Front-end modularizado com `React Router` (`/`, `/entries`, `/transfers`, `/governance`) consumindo a interface `ErpRepository`, com paridade de regras de negócio no modo Sandbox (`Vercel`).
5. **Testes Automatizados (`PHPUnit` & `Vitest`)**:
   - Testes de integração Laravel (`tests/Feature/ErpCashflowTest.php`) e suíte unitária front-end (`src/__tests__/erpDomainAndSandbox.test.ts`).

---

## Como Executar

### 1. Ambiente Completo via Docker Compose (Laravel + MySQL 8 + Nginx)

```bash
docker compose up --build -d
```

- **Aplicação Web:** `http://localhost:5174`
- **API Healthcheck:** `http://localhost:8000/api/health`

### 2. Executar Testes Unitários (Frontend)

```bash
cd frontend && npm install && npm test
```
