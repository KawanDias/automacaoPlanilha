# RSVP de casamento

Aplicação de confirmação de presença em Next.js (App Router), TypeScript e Tailwind CSS, com registro de respostas em uma planilha do Google Sheets por meio de um Web App do Google Apps Script.

## Estrutura

```text
app/
  globals.css
  layout.tsx
  page.tsx
lib/
  config.ts
  rsvp.ts
google-apps-script/
  Code.gs
.env.example
```

## Configuração

1. `lib/config.ts` contém as famílias identificadas pelos nomes dos responsáveis que aparecem junto aos telefones na lista. Os contatos não são publicados. Se a lista de convites mudar, ajuste `label`, `sheetValue` e `color` nessa configuração; famílias que compartilham cor permanecem separadas pelo nome do responsável.
2. Na planilha [do casamento](https://docs.google.com/spreadsheets/d/1VSaB4jM4MUS7i69u9g8lAcJGMuGVnERkyQEbxBjk1w0/edit), abra **Extensões → Apps Script** e cole `google-apps-script/Code.gs`.
3. Salve o projeto e publique em **Implantar → Nova implantação → App da Web**. Execute como sua conta e permita acesso a **Qualquer pessoa**. Autorize o acesso solicitado à planilha e copie a URL terminada em `/exec`.
4. Copie `.env.example` para `.env.local` e informe a URL:

   ```env
   NEXT_PUBLIC_GSCRIPT_URL=https://script.google.com/macros/s/SEU_ID/exec
   ```

5. Instale e execute localmente:

   ```bash
   npm install
   npm run dev
   ```

## Prazo

O prazo padrão é **10/12/2026 às 23:59:59, horário de Brasília**. O formulário e o Apps Script já estão configurados para bloquear respostas após essa data. Se precisar mudar o prazo, atualize `NEXT_PUBLIC_RSVP_DEADLINE_ISO` na Vercel e `RSVP_DEADLINE_ISO` no `Code.gs` para o mesmo valor ISO; faça um novo deploy da aplicação e publique uma nova versão do Web App.

## Deploy na Vercel

1. Envie o projeto para um repositório Git e importe-o na Vercel.
2. Em **Settings → Environment Variables**, adicione `NEXT_PUBLIC_GSCRIPT_URL` com a URL `/exec` copiada do Apps Script e `NEXT_PUBLIC_RSVP_DEADLINE_ISO=2026-12-10T23:59:59-03:00`.
3. Faça o deploy. Variáveis `NEXT_PUBLIC_*` são incluídas no build; alterá-las exige novo deploy.

O Apps Script cria a aba `Confirmacoes` na planilha na primeira resposta. Cada pessoa fica em uma linha; um novo envio da mesma família com o mesmo nome atualiza essa linha. Contatos existentes não são enviados nem exibidos no frontend.

> O navegador envia o formulário para a rota local `/api/rsvp`. Essa rota encaminha o JSON ao Apps Script no servidor como `text/plain;charset=utf-8`, evitando CORS no navegador e preservando o formato lido por `JSON.parse(e.postData.contents)`. O acesso ao Web App precisa estar publicado para qualquer pessoa; o resultado só é considerado sucesso quando o Apps Script retorna `{ "ok": true }`.
