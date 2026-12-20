# Coach HQ

Centro de operações privado do coaching de ciclismo do António Mateus: rotina do dia, leads e follow-up, mensagens prontas. Também conteúdo, atletas, produtos, finanças e Project 25.

Web app mobile-first em português de Portugal. Esta app é **separada de qualquer outro projeto**: tem repositório, base de dados, domínio e login próprios.

## Estado

| Fase | Conteúdo | Estado |
|---|---|---|
| 1 | Hoje · CRM de leads (Kanban, lista, follow-ups D+3/7/14, conversão) · Mensagens PT/EN | ✅ |
| 2 | Calendário de conteúdo (quotas por pilar, métricas), hooks, guiões · Atletas (checklist semanal, gráfico FTP, testemunhos com autorização) | ✅ |
| 3 | Produtos (escada de preços, vagas) · Finanças (meta, MRR, churn, calculadora do funil) · Project 25 (provas, episódios, watts & weight) · Correções pendentes | ✅ |
| 4 | PWA offline instalável · Login · Sincronização Supabase (opcional) · Deploy na Netlify | ✅ |

## Onde corre

A app principal é um **artifact privado no Claude** (`npm run build:artifact` → `dist-artifact/`).

- Os dados ficam no armazenamento privado do artifact (`data/users/<id>/`), visível só para a tua conta. Passam entre telemóvel e computador sozinhos. Usa o mesmo motor de sincronização da versão web: snapshot em JSON, guardado em partes de 60k caracteres (cada documento tem um limite de 256 KiB), com conflitos resolvidos por ti.
- Dentro do artifact não há service worker, `alert`/`confirm` nem downloads diretos: a app usa diálogos próprios, navegação em memória e a capacidade `downloads` do Claude para o backup.
- Se o browser bloquear o IndexedDB dentro do artifact, a app trabalha com uma cópia em memória e guarda tudo no Claude.

A versão web (`npm run build`, Netlify, com login e PWA offline) continua no código, mas deixou de ser a principal.

## Correr localmente

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest
npm run build    # typecheck + build para dist/
```

## Dados

- **Local primeiro (IndexedDB via Dexie).** Tudo fica guardado no aparelho e funciona sem rede.
- **Seed:** no primeiro arranque a app carrega os dados reais de 20 dez 2026: a rotina diária e semanal, os 7 leads das DMs, as mensagens prontas PT/EN e os atletas Jacob, Hugo e Igor. Os números que não estavam no briefing ficam por preencher.
- **Backup:** em *Mais → Exportar* descarregas um JSON com tudo, e *Importar* repõe esse JSON. A página *Hoje* avisa quando o último backup tem mais de 7 dias.
- **Sincronização (opcional):** com um projeto Supabase próprio, os dados passam entre aparelhos. Ver abaixo.

## Login

O site inteiro está atrás de uma password, verificada na Netlify por uma *edge function* (`netlify/edge-functions/gate.ts`) antes de servir qualquer ficheiro. Sem sessão nem o código da app é entregue.

- A password é a variável `HQ_PASSWORD` do projeto Netlify (mínimo 12 caracteres). Sem ela, o site responde 503.
- A sessão é um cookie assinado, `HttpOnly`, válido 400 dias. **Mudar a password termina a sessão em todos os aparelhos.**
- *Mais → Fechar sessão neste aparelho* apaga o cookie.
- Os ícones e o `robots.txt` são públicos (o iPhone precisa deles para instalar). Nada mais.

## App instalável e offline

- No iPhone: Safari → Partilhar → *Adicionar ao ecrã principal*. Abre em ecrã inteiro.
- Depois da primeira visita a app abre sem rede: os ficheiros ficam em cache (service worker) e os dados vivem no aparelho.
- Quando sai uma versão nova, aparece a barra "Nova versão da app disponível → Atualizar".
- No iPhone, a app instalada tem cookies próprios: pede a password uma vez depois de instalada.

## Sincronização com Supabase (opcional)

Desligada até configurares. Usa um projeto Supabase **novo e só para isto**.

1. Cria o projeto em supabase.com. Em *SQL Editor* corre `supabase/schema.sql` (uma tabela, RLS: cada utilizador só lê e escreve a sua linha).
2. *Authentication → Users → Add user*: cria o teu utilizador com o teu email. Depois, em *Authentication → Sign In / Providers*, desliga "Allow new users to sign up".
3. *Authentication → Emails → Magic Link*: põe `{{ .Token }}` no texto, para o email trazer o código de 6 dígitos (no iPhone, a app instalada não recebe links do email).
4. *Authentication → URL Configuration*: Site URL = o endereço da app.
5. Na Netlify, adiciona `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (*Project Settings → API*) e volta a publicar.
6. Em *Mais → Sincronização*: email → código → Entrar.

Como funciona: os dados todos viajam como um snapshot JSON numa linha. Cada aparelho sabe a última versão que viu e se mudou alguma coisa desde então. Se só um lado mudou, envia ou recebe sozinho (4 s depois de cada alteração, ao abrir a app e ao voltar a ter rede). Se os dois mudaram, pergunta qual das cópias fica. Nunca há escritas silenciosas por cima de outro aparelho.

## Deploy

Projeto Netlify `antoniomateus-hq` (separado de qualquer outro site). Build: `npm run build`, pasta `dist`. As *deploy previews* pedem login da equipa Netlify.

Domínio `hq.antoniomateus.cc`: *Domain management → Add a domain alias*. Se o DNS de `antoniomateus.cc` não estiver na Netlify, cria um registo `CNAME hq → antoniomateus-hq.netlify.app`.

## Como funciona o follow-up

Quando passas um lead para **A pensar**:

1. São criados três passos: D+3, D+7 e D+14, contados a partir desse dia.
2. A próxima ação do lead passa a ser o primeiro passo em aberto.
3. No dia (ou depois), o lead aparece em *Hoje* às 14:00 e em *Leads → Hoje*, com a mensagem pronta na língua do lead.
4. Cada mensagem pode ser editada antes de enviar: placeholders como `[tip]` ficam destacados.
5. Para enviar, há três botões: **Copiar**, **WhatsApp** (abre `wa.me` com o texto) e **Marcar D+N enviado**, que avança para o passo seguinte e regista no histórico.

## Conteúdo

- **Gerar semana** cria o plano padrão:
  - Reel IG às 18h todos os dias, mais Reel às 12h seg/qua/sex.
  - Carrosséis à terça (educativo) e à quinta (Project 25).
  - TikTok às 19h, como repost do Reel das 18h.
  - Episódio Project 25 no YouTube de 2 em 2 sextas, a partir de 1 jan 2027.
- Os slots que já existem nunca são substituídos.
- A quota por pilar conta os Reels e carrosséis do Instagram: Resultados 2, Educativo 3, P25 2, Bastidores 1–2, Pros 1.
- Ao marcar um slot como **Publicado** podes registar views, comentários, seguidores e DMs. Em *Métricas* vês a média por pilar.
- Na página Hoje, às 09:30 aparecem os vídeos por gravar e às 17:30 os botões Agendar/Publicado do dia.

## Atletas

- **Checklist semanal:** rever, ajustar, análise de domingo, mensagem. Marcar o atleta às 08:00 (ou na análise de domingo) em *Hoje* marca também a semana.
- **Testes de FTP:** cada teste tem data e peso. O mais recente passa a ser o FTP atual, e o gráfico mostra a evolução.
- **Caso de sucesso:** "Criar Reel de resultado" só fica ativo se o atleta autorizar usar o caso em conteúdo.
- **Testemunhos:** cada um guarda texto, link do vídeo e autorização (data e onde pode ser usado).

## Finanças

- A meta do mês (por omissão €10 000) aparece em Finanças e no topo de *Hoje*.
- **"+ Mensalidades"** regista uma entrada por atleta ativo com valor/mês. Se carregares outra vez no mesmo mês, não duplica.
- **MRR** é a soma das mensalidades dos atletas ativos.
- **Churn** = atletas que saíram no mês ÷ atletas ativos no início do mês. Quando desligas "Ativo" num atleta, a data de saída fica registada.
- **Calculadora:** visitas ao perfil × toque no link % × lead % × fecho % × preço médio dá os clientes novos e o MRR a mais.
  - O % de toque → lead começa em 10%, que é uma estimativa.
  - A secção "o que preciso" mostra o total da combinação e quantos atletas faltam para a meta. O exemplo do briefing (60 × €95 + 30 × €39 + 1 × €990 + 15 × €69) dá €8 895: faltam 12 atletas para €10k.

## Project 25

- **Provas 2027** com contagem decrescente. As que só têm mês aparecem como "a confirmar".
- **Checklist de lançamento** para 1 jan.
- **Episódios** passam por ideia → gravação → edição → publicado, com data de publicação e views.
- **Registo semanal** (peso, FTP, horas, km) gera o texto do post "watts & weight" em inglês, com a diferença para a semana anterior e a contagem até à próxima prova.

## Estrutura

```
src/
  app/          App (rotas + barra inferior), hooks
  db/           types (modelo de dados), Dexie, seed, backup, repo (escritas)
  domain/       lógica pura e testada: datas, leads/follow-ups/conversão, templates
  components/   UI base (botões ≥44px, sheets, chips), toast, MessageSheet
  features/     today, leads, messages, content, athletes, products, finance, project25, fixes, more
  integrations/ WhatsApp / Instagram links (Strava e Google Calendar: por ligar)
  sync/         snapshot, motor de sincronização (testado), cliente Supabase
netlify/        edge function do login
supabase/       schema.sql
tests/          Vitest
```

## Privacidade

`noindex` no HTML, header `X-Robots-Tag` e `robots.txt` a bloquear tudo. Login à porta do site. Os dados de leads e atletas vivem no aparelho e, se ligares a sincronização, no teu Supabase privado. Não são enviados para mais lado nenhum.
