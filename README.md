# FunilChat

MVP fullstack local para automacao de leads e funis de venda via WhatsApp.

## Stack

- Frontend: Vue 3 + Vite + Tailwind
- Backend: Node.js + Express
- Banco: SQLite com Prisma
- WhatsApp: Baileys
- Comunicacao: REST API

## Estrutura

- backend: API, integracao WhatsApp, engine de funil, banco SQLite
- frontend: painel web (login fake, dashboard, QR, conversas, funis)

## Funcionalidades Implementadas

### Backend

- Conexao WhatsApp via QR Code com Baileys
- Sessao local persistida em `backend/storage/baileys_auth`
- Reconexao automatica
- Endpoint de status da conexao
- Endpoint de QR Code
- Escuta de mensagens recebidas e persistencia no SQLite
- Endpoints para envio de texto, audio e imagem
- Engine de funil em JSON com tipos: `message`, `wait`, `condition`, `audio`, `image`, `delay`
- Controle de progresso por lead no banco
- Delay humanizado com simulacao de digitacao
- Logs no terminal

### Frontend

- Tela de login simples (sem auth real)
- Dashboard com status WhatsApp, total de leads e total de mensagens
- Tela de QR Code com status conectado/desconectado
- Tela de conversas com lista de leads, historico e envio manual
- Tela de funis para criar, editar e ativar/desativar funil JSON
- Layout com sidebar, responsivo e dark mode

## Banco de Dados (Prisma)

Tabelas:

- leads
- messages
- funnels
- funnel_progress

## Como rodar localmente

### 1) Backend

```bash
cd backend
npm install
npm run prisma:generate
npm run prisma:push
npm run dev
```

Backend sobe em `http://localhost:3000`.

Endpoints base em `http://localhost:3000/api`.

### 2) Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend sobe em `http://localhost:5173`.

## Fluxo de conexao WhatsApp

1. Abra a tela QR no frontend.
2. Escaneie o QR com o WhatsApp.
3. A sessao sera salva localmente.
4. Em caso de queda, o backend tenta reconectar automaticamente.

## Principais Endpoints

### Dashboard

- `GET /api/dashboard/stats`

### WhatsApp

- `GET /api/whatsapp/status`
- `GET /api/whatsapp/qr`
- `POST /api/whatsapp/send/text`
- `POST /api/whatsapp/send/audio`
- `POST /api/whatsapp/send/image`

### Conversas

- `GET /api/conversations/leads`
- `GET /api/conversations/:leadId/messages`
- `POST /api/conversations/:leadId/messages`

### Funis

- `GET /api/funnels`
- `POST /api/funnels`
- `PUT /api/funnels/:id`
- `PATCH /api/funnels/:id/toggle`
- `DELETE /api/funnels/:id`

## Exemplo de JSON de Funil

Formato nativo do FunilChat:

```json
{
  "steps": [
    {
      "id": 1,
      "type": "message",
      "text": "Ola 😊"
    },
    {
      "id": 2,
      "type": "wait"
    }
  ]
}
```

### Importar backup de outra extensao

Na tela **Funis**, use **Importar JSON**. O painel aceita o backup completo exportado por extensoes no formato:

- `funnels[]` com `itemsSequence` (mensagem, audio, media, delays)
- `objectsList[]` com os textos e midias (base64)

Se o arquivo tiver varios funis, use **Importar todos** na lista ou escolha um para editar antes de salvar.

Arquivo de referencia no projeto: `jsonexample.json` (salve o conteudo no disco antes de importar; arquivos vazios nao funcionam).

## Observacoes

- Projeto pensado como MVP simples, limpo e organizado para evolucao futura para SaaS.
- Sem microservicos, Docker, websocket complexo ou filas avancadas.
- Para envio de audio/imagem, use URL publica do arquivo.
# funi-chat-wpp
