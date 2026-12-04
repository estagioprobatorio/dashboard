# Plataforma Estágio Probatório 2027 (`plataforma-ep-2027`)

Aplicação Next.js (App Router + TypeScript) preparada para deploy serverless na Vercel, sem banco SQL/TiDB, utilizando integração server-only com Google Apps Script.

## Arquitetura de Segurança e Cache

- **Zero chamadas no Client Side:** `src/services/googleSheetsApi.ts` importa `server-only` e lê `GOOGLE_SCRIPT_URL` e `GOOGLE_SCRIPT_TOKEN` exclusivamente no servidor.
- **Cache ISR (atualização diária às 7h):** `getDadosGerais()` usa `next: { tags: ['dados-ep'], revalidate: 3600 }`.
- **Revalidação sob demanda:** `/api/revalidate` aceita `POST` ou `GET` autenticado por `REVALIDATE_TOKEN` (ou `GOOGLE_SCRIPT_TOKEN`) e chama `revalidateTag('dados-ep')`.
- **Concorrência na Intenção de Vagas:** `reservarVaga()` envia `POST` com `cache: 'no-store'` para `{ action: "RESERVAR_VAGA", token, cpf, cgm, nome, idTurma }`, tratando `SUCESSO`, `LOTADA`, `DUPLICADO`, `NAO_AUTORIZADO` e `ERRO`. Em `SUCESSO`, a Server Action `reservarVagaAction` chama `revalidateTag('dados-ep')`.

## Variáveis de Ambiente

Copie `.env.example` para `.env.local` e preencha:

```bash
GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/SEU_DEPLOYMENT_ID/exec
GOOGLE_SCRIPT_TOKEN=sua-chave-secreta
REVALIDATE_TOKEN=seu-token-de-revalidacao
```

## Planejamento 2027 (notas levantadas)

- Fluxo de dados institucional previsto: BigQuery / SIGEP -> Planilha Google -> Web App Apps Script -> Plataforma Next.js 2027.
- Perfis de acesso previstos para as próximas etapas: **Técnico Roteiro**, **Técnico Observador**, **Tutor**, **Formador** e **Cursista**.
- Módulos futuros previstos: notificações via Gmail API e geração/upload de relatórios em PDF.

## Projeto Único Google Apps Script (`google-apps-script/`)

Todo o backend de orquestração, pipeline de planilhas, painel HTML e API REST vive em **um único projeto do Apps Script**, organizado com **1 `.gs` por planilha** + o App HTML `PainelAtualizacao.html`:

- `00_ConfigEHelpers.gs` — Todos os 14 IDs oficiais (`links-pastas.csv`), utilitários, menu `⚡ EP 2027 · PIPELINE` e gatilho diário às 06:45.
- `01_Turmas.gs` (`TURMAS`), `02_Tutores.gs` (`TUTORES` + `FORMADOR-TUTOR`), `03_Formadores.gs` (`FORMADORES`), `04_Cursistas.gs` (`CURSISTAS` + `Dados-SIGEP`), `05_Tecnicos.gs` (`TECNICOS`), `06_Administrativa.gs` (`ADMINISTRATIVA`).
- `07_Exonerados.gs` (`EXONERADOS`), `08_Concluintes.gs` (`CONCLUINTES`), `09_NaoConcluintes.gs` (`NAO-CONCLUINTES`).
- `10_Observacoes.gs` (`OBSERVACOES-FORMADOR-CURSISTA`, `OBSERVACOES-TUTOR-FORMADOR`, `OBSERVACOES-TECNICOS`).
- `11_DadosFinais.gs` — Consolida `Cursistas`, `Turmas` e `Reservas2027` e expõe `executarEtapaPainel(etapaId)`.
- `12_WebAppAPI.gs` — `doGet` (`?view=painel` para o App HTML ou `LISTAR_DADOS` para o Next.js), `doPost` (`RESERVAR_VAGA` com `LockService`) e `notificarRevalidacaoVercel7h()`.
- `PainelAtualizacao.html` — App HTML para atualizar **Tudo (Geral)** com barra de progresso ou **planilha por planilha (uma a uma)**.
