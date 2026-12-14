# MultiBranch Cashflow ERP

Sistema de controladoria financeira multi-filiais com consolidação em tempo real de **DRE Gerencial (Regime de Caixa)**, controle orçamentário por **Centro de Custo** e **Motor de Alertas de Liquidez**.

## Arquitetura

```mermaid
flowchart LR
    WEB[React 18 + TypeScript + Tailwind] -->|Proxy /api| API[Laravel REST API - PHP 8.3]
    API --> DRE[Motor de Consolidação DRE]
    API --> RISK[Motor de Alertas & Runway]
    API <--> ORM[Eloquent ORM]
    ORM <--> DB[(MySQL 8.0)]
```

## Funcionalidades
- **Visão Consolidada e por Filial:** Matriz Maringá, Filial Cascavel e Filial Londrina.
- **DRE Gerencial Automatizada:** Receita Bruta, Impostos, Receita Líquida, Custos Diretos, Margem de Contribuição, OPEX, EBITDA e Lucro Líquido.
- **Alertas Orçamentários & Liquidez:** Warning em 85%, Critical em 100% e alerta de runway abaixo de 20 dias.

## Endpoints API
- `GET /api/health`
- `GET /api/dashboard?branch_id={id}`
- `POST /api/entries`
- `PATCH /api/entries/{id}/settle`

## Execução
```bash
docker compose up --build -d
```
