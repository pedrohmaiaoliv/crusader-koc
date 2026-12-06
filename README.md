# Crusader: Kingdom of Cyber

Observatório público, aberto e auditável de ciberataques em português, rodando na borda da **Cloudflare Workers**.

🌐 **Acesse ao vivo:** [https://crusader-kingdom-of-ciber.crusader-ciber.workers.dev](https://crusader-kingdom-of-ciber.crusader-ciber.workers.dev)

---

## Visão geral

O **Crusader: Kingdom of Cyber** reúne incidentes cibernéticos de divulgação pública (de **1983 até hoje**) em um único radar com trilha direta até a fonte primária:

- **Radar global com Globo 3D e Mapa 2D (`/`):** mais de **57.000 incidentes públicos documentados**, filtros sincronizados (período, país com Brasil em destaque, tipo, criticidade, base de dados e recorte rápido) e **+1.290 rotas atribuídas nas fontes primárias** (EuRepoC, AI Hacking Incidents e relatórios oficiais).
- **Grau de confirmação explícito nos cards:** cada registro exibe antes da criticidade se é **Confirmado** (regulador, CERT, universidade ou comunicado primário), **Reivindicado** (sites de vazamento de ransomware) ou **Boletim / Em triagem** (feeds RSS).
- **Monitoramento contínuo (50 fontes ao vivo a cada 15 min):** 7 bases estruturadas + 43 feeds de CERTs nacionais (CERT.br, CISA, NCSC UK/NL, CERT-EU, CERT-FR, JPCERT, ACSC), universidades (Maryland, Citizen Lab) e veículos especializados, com memória persistente em **Cloudflare KV**.
- **Aba Era da IA (`/tendencias`):** séries históricas contínuas (2023–2026, ano calendário completo `01/01–31/12`) comparando incidentes gerais vs. operações com uso confirmado de IA ao lado dos marcos de 2026 (**Claude Mythos**, **Claude Fable 5**, **Kimi K3 Open-Weights 2,8T** e **Kimi K3.1 Pro**).
- **Acervo de Documentos OSINT (`/osint`):** comunicados oficiais, notas de órgãos públicos e reportagens vinculadas diretamente às fichas do Radar.
- **Relatório Executivo em 1 clique:** exportação pronta para impressão em **PDF/A4**, além de **CSV** e **JSON**.

---

## Governança de IA & Transparência (Model Card)

Alinhado a boas práticas de transparência (ISO/IEC 42001):

- **O que a IA NÃO faz:** contagens, países, rotas atribuídas, marcação de *"IA confirmada"*, criticidade e o Relatório Executivo são **100% determinísticos** a partir das fontes primárias.
- **Limite das regras automáticas:** nas notícias, país e criticidade vêm de regras de palavra-chave aplicadas à manchete. São determinísticas e testadas (`test/`), mas podem errar; por isso as notícias aparecem como *"Em triagem"*.
- **O que a IA faz (apoio auxiliar sob demanda):** o modelo `@cf/meta/llama-3.1-8b-instruct-fast` (Cloudflare Workers AI) é chamado apenas sob demanda ao abrir uma ficha ou rota direcionada para sintetizar um resumo curto de *possível impacto* (`temperature: 0.2`, cache de 24h por incidente).
- **Como o `/api/impact` se protege:** o navegador envia só o ID do incidente; título e descrição são buscados no servidor, então ninguém consegue mandar texto livre para a IA. Pedidos sem `Sec-Fetch-Site` (scripts, `curl`) são recusados, e há limite de pedidos por IP.
  - Para o limite valer em todas as instâncias da Cloudflare, crie no Worker um binding de *Rate Limiting* chamado `IMPACT_LIMITER` (sugestão: 10 pedidos a cada 60 s). Sem o binding, o Worker usa um limite local por instância.

---

## Arquitetura & Segurança

- **Zero dependências externas de runtime:** HTML, CSS e JavaScript puros; D3 Geo e TopoJSON **100% self-hosted** (zero CDN de terceiros).
- **Cloudflare Workers + Cloudflare KV + Cron Triggers:**
  - `*/15 * * * *` — coleta das 7 bases estruturadas ao vivo;
  - `2,17,32,47 * * * *` — coleta dos 43 feeds de CERTs, universidades e imprensa;
  - `/api/archive` — acervos históricos sob demanda no KV (Universidade de Maryland `2014–2026`, Ransomware contínuo `2020–2026`, EuRepoC `2000–2024`).
- **Cabeçalhos de segurança:** `Content-Security-Policy` estrita (`script-src 'self'; frame-src 'none'; frame-ancestors 'none'`), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` e `Permissions-Policy`.

---

## Como executar localmente

Requisitos: **Node.js 20+** (e Python 3 opcional para regenerar arquivos históricos offline).

```bash
# 1. Rodar testes automatizados
npm test

# 2. Gerar bundle do Worker (dist/server/index.js + .cloudflare/output/v0)
npm run build

# 3. Iniciar prévia local em http://127.0.0.1:8765
npm start

# 4. (Opcional) Atualizar snapshot local das 50 fontes
npm run refresh

# 5. Publicar na Cloudflare Workers
#    Automático: cada merge na main publica pelo Workers Builds (wrangler.jsonc).
#    Manual: npm run build && npx wrangler deploy
```

---

## Estrutura do projeto

- `worker.mjs` — Worker da Cloudflare (APIs, parsers, agregação de feeds, cache, KV, Workers AI, Cron Triggers e cabeçalhos de segurança)
- `build.mjs` — Empacotador zero-dependência que gera `dist/server/index.js` e `.cloudflare/output/v0/`
- `preview.mjs` — Servidor HTTP local com suporte a snapshot, arquivos históricos e gzip
- `dist/` — Frontend (HTML, CSS, JS modular, fontes locais e bibliotecas D3/TopoJSON)
- `scripts/` — Scripts auxiliares de importação, atualização local e geração de arquivo histórico
- `test/atlas.test.mjs` — Suíte de testes unitários (`node --test`)

---

## Créditos

Desenvolvido por **Pedro Maia** (PO Consultant) — [LinkedIn](https://www.linkedin.com/in/pedrohmaiaoliv) · [GitHub](https://github.com/pedrohmaiaoliv)  
Inspirado em uma conversa com meu amigo e mentor **Victor Neves** — [LinkedIn](https://www.linkedin.com/in/victorbneves/)
