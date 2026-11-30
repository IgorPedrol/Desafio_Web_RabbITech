# RabbITech: cadastro e listagem de leads

Tela de cadastro e listagem de leads (React 19 + Vite + TypeScript) que consome a API HTTP fornecida em `rabbitech-api/`. Teste técnico da Semana 2 do processo seletivo.

![Tela de cadastro e listagem de leads](https://github.com/user-attachments/assets/165c6a14-2211-4183-a266-0f9e54e582ae)

## Funcionalidades

- Listagem paginada no servidor (`page` e `limit=10`).
- Filtro por status aplicado no servidor; ao trocar o filtro, volta para a página 1.
- Estados de carregando, erro e "tentar de novo", que aguentam a latência e as falhas propositais da API.
- Troca rápida de filtro sem exibir resultado de consulta anterior (requisições antigas são canceladas).
- Cadastro de lead com validação de campos obrigatórios e de formato de e-mail.
- Máscara no campo de telefone, no padrão brasileiro.
- Mensagem de erro devolvida pela API (400) exibida ao usuário; uma falha no cadastro não apaga o que foi digitado.
- Tema escuro e favicon inspirados na identidade do site da RabbITech.

## Como executar

Requisitos: Node >= 20.19.0 e npm.

São necessários **dois terminais**.

**Terminal 1: API** (sem dependências, não precisa de `npm install`)

```bash
cd rabbitech-api
node src/server.js
```

Sobe em `http://localhost:3001`. Ela é lenta (300 a 800 ms) e falha em ~10% das chamadas de propósito. Os leads cadastrados ficam em memória: reiniciar a API volta aos 42 originais.

**Terminal 2: front-end**

```bash
cd rabbitech-leads
npm install
npm run dev
```

Abra `http://localhost:5173`.

Outros comandos, dentro de `rabbitech-leads/`:

```bash
npm run build   # checagem de tipos (tsc) + build de produção
npm run lint    # ESLint
```

Para depurar sem as falhas aleatórias da API, use `npm run start:estavel` dentro de `rabbitech-api/` (no Windows, defina `FAIL_RATE=0` antes de `node src/server.js`). A tela foi desenvolvida e validada com a API em modo padrão.

## Estrutura do repositório

```
rabbitech/
├── README.md
├── rabbitech-api/                   # API fornecida (sem alterações)
└── rabbitech-leads/                 # Front-end (React 19 + Vite + TypeScript)
    ├── index.html                   # título, idioma e favicons
    ├── public/                      # favicons
    └── src/
        ├── App.tsx                  # estado da página e do filtro; monta a tela
        ├── App.css                  # estilos dos componentes
        ├── index.css                # variáveis de cor e tipografia (tema)
        ├── types/lead.ts            # Lead, LeadsPage, NovoLead, ORIGENS, STATUS
        ├── services/leadsApi.ts     # único lugar que faz HTTP; ApiError
        ├── hooks/useLeads.ts        # carregando, erro, retry, anti-corrida
        ├── utils/validateLead.ts    # validação pura do formulário
        ├── utils/formatTelefone.ts  # máscara de telefone
        └── components/
            ├── LeadForm.tsx         # formulário de cadastro
            ├── FormField.tsx        # rótulo + campo + mensagem de erro
            ├── LeadsTable.tsx       # tabela de leads
            ├── Pagination.tsx       # Anterior / Próxima
            ├── StatusFilter.tsx     # filtro por status
            └── ErrorMessage.tsx     # erro com botão opcional de tentar de novo
```

## Decisões técnicas

**Sem bibliotecas além das do template.** A especificação não pede nenhuma, e para este escopo (uma tela, quatro campos, uma lista) o código próprio é pequeno. Cada dependência extra seria uma decisão a justificar e mais um ponto de falha na instalação. O custo é escrever à mão a validação, a máscara e o controle de requisições, o que compensa nesta escala. A estilização é CSS puro. As fontes (Space Grotesk e Inter) são carregadas do Google Fonts por `<link>` no `index.html`, sem pacote no `package.json`; sem internet, a interface cai para a fonte do sistema.

**Camada de API isolada (`services/leadsApi.ts`).** Os componentes nunca chamam `fetch`. URL, cabeçalhos e tratamento de erro ficam em um único lugar. A função `request` trata três tipos de falha da mesma forma: erro de negócio (400), erro do servidor (500) e servidor inalcançável (o `fetch` lança exceção, sem envelope). Todos viram um `ApiError` com `message`, `status` e `code`, e a mensagem do servidor chega intacta até a tela. Um cancelamento (`AbortError`) é repassado sem conversão, porque é intencional e não deve virar tela de erro.

**Tipos a partir de uma fonte única.** `ORIGENS` e `STATUS` são arrays `as const`; os tipos `Origem` e `StatusLead` derivam deles, e os mesmos arrays alimentam os `<select>`. Para converter a `string` de um `<select>` no tipo correto, usei `ORIGENS.find(...)` e `STATUS.find(...)` em vez de `as`, de modo que o valor é checado de verdade. Os únicos `as` do projeto estão em `leadsApi.ts`, ao ler o JSON da rede, que chega sem tipo garantido (confio no contrato do README da API; validar em runtime com uma biblioteca como o Zod seria uma melhoria possível).

**Corrida de requisições com `AbortController`.** O `useEffect` do hook `useLeads` cria um `AbortController` por requisição, e o cleanup cancela a anterior quando `page`, `status` ou a tentativa mudam. Há ainda uma checagem `signal.aborted` antes de gravar o resultado, para o caso de uma resposta que já chegou, mas cujo callback ainda não rodou. Não usei TanStack Query nem SWR: também resolveriam a corrida e dariam cache e retry, mas são dependências que a especificação não pede. O `AbortController` é uma API nativa, cabe em poucas linhas e cancela a requisição de verdade (aparece como *canceled* no Network). O custo é não haver cache entre páginas.

**`isLoading` é derivado, não armazenado.** Cada resultado guardado carrega a chave da consulta que o gerou (`página|status|tentativa`); está carregando quando essa chave difere da consulta atual. Um `useState` booleano repetiria uma informação que já está no estado e poderia ficar dessincronizado (por exemplo, ligado sem requisição em andamento), e chamar `setState` de forma síncrona dentro do effect é um padrão que a regra de ESLint do template reprova.

**A lista não pisca vazia.** Ao trocar de **página**, os dados anteriores permanecem na tela, esmaecidos, com "Atualizando...". Ao trocar de **filtro**, o hook não devolve os dados antigos (são de outro filtro) e a tela mostra "Carregando...", cumprindo o critério de nunca exibir o resultado de uma consulta anterior.

**Voltar para a página 1 no mesmo evento.** `setStatus` e `setPage(1)` são chamados no mesmo handler, e o React os agrupa em uma única renderização. Resetar a página em um `useEffect` causaria uma requisição desnecessária com `page` antigo e `status` novo.

**Formulário com campos controlados e `onSubmit`.** Optei por isso em vez das *form actions* do React 19, que limpam automaticamente os campos ao fim da action. O critério de aceite exige que uma falha no cadastro não apague o que o usuário digitou; com campos controlados, a limpeza é uma linha minha, executada só depois do sucesso (201). Em qualquer falha (400, 500 ou rede), os valores são mantidos. Durante o envio, um `<fieldset disabled>` impede edição e duplo envio.

**Validação.** Função pura (`validateLead`), fora do componente. Usa o mesmo regex de e-mail do servidor, para que o que o formulário aceita o servidor também aceite. Nome e telefone usam `trim()` e são obrigatórios. O telefone exige 10 ou 11 dígitos (DDD + número), uma regra do front além da especificação, adotada para não aceitar números incompletos que a máscara permite digitar. O erro de um campo some quando o usuário volta a digitar nele, assim como a mensagem do servidor. O e-mail duplicado só é detectável pelo servidor e aparece como mensagem do 400.

**Máscara de telefone.** O campo formata o número enquanto o usuário digita, no padrão `(11) 91234-5678` (celular) ou `(11) 1234-5678` (fixo), por meio de uma função pura (`utils/formatTelefone.ts`) aplicada no `onChange`. Isso só é possível porque os campos são controlados: o valor é transformado antes de ser guardado no estado. É o mesmo formato dos leads que já existem na API. Limitação conhecida: ao editar no meio do número, o cursor pula para o final.

**Após cadastrar,** a lista volta para a página 1 e é recarregada, já que o lead novo é o mais recente. O filtro também volta para "Todos", porque o lead nasce com status "Novo" e ficaria invisível sob outro filtro.

**Tema em variáveis CSS.** A paleta e a tipografia partem das variáveis publicadas no `:root` do site da RabbITech (fundo grafite, texto prata, botão principal em gradiente claro). Todas as cores ficam definidas em um único bloco no `index.css`, e o restante do CSS só usa `var(--nome)`, então ajustar o visual não exige caçar códigos de cor. Com `color-scheme: dark`, os campos nativos (`<select>`, barras de rolagem) acompanham o tema. Os selos de status usam tons suaves sobre fundo translúcido, distintos entre si.

**Acessibilidade básica.** `label` ligado ao campo, `aria-invalid` e `aria-describedby` nos campos com erro, `role="alert"` nas mensagens de erro, `role="status"` nos indicadores de carregamento e `:focus-visible` com contorno visível.

## Limitações e possíveis melhorias

- Sem testes automatizados; a verificação foi manual (cenários abaixo). As funções puras `validateLead` e `formatTelefone` são os candidatos naturais a testes unitários.
- Respostas da API não são validadas em runtime (ver nota sobre `as`).
- Sem cache entre páginas; cada navegação consulta a API.
- Sem *debounce* no filtro: não é necessário, porque o filtro é um `<select>` e as consultas antigas são canceladas.
- Máscara de telefone sem controle da posição do cursor e sem suporte a números internacionais.
- As fontes dependem do Google Fonts; sem conexão, vale a fonte do sistema.

## Como verifiquei

Com a API em modo padrão (latência e 10% de falhas):

- Envio do formulário vazio e com e-mails inválidos (`abc`, `abc@`, `a@b.c`): erros na tela e nenhum POST.
- Cadastro válido; e-mail duplicado, falha 500 forçada com `FAIL_RATE=1` e API desligada: nos três casos a mensagem aparece e os campos são mantidos.
- Troca rápida do filtro com o teclado: no Network do navegador as requisições antigas aparecem como canceladas e a tela final bate com o filtro escolhido.
- Paginação até a última página, botões desabilitados nos limites, erro 500 ocasional com "tentar de novo".
- Máscara de telefone: 10 e 11 dígitos, letras e símbolos ignorados, texto colado em formatos diferentes, apagar até esvaziar o campo e envio com número incompleto (bloqueado antes do POST).
- Clone limpo do repositório seguido de `npm install` e `npm run build`.

## Uso de IA

**Ferramentas:** Claude (Anthropic), em conversa de chat.

**Em quais partes:**

- Entender conceitos de front-end que eu não dominava (estado, efeitos, cancelamento de requisições, campos controlados).
- Ler o contrato da API a partir do README e do código-fonte dela.
- Planejar as etapas do trabalho e os commits.
- Escrever uma primeira versão do código de cada etapa, que depois executei, testei no navegador e revisei.
- Aplicar a identidade visual: organizar as variáveis de cor e a tipografia que inspecionei no site da RabbITech e escrever o CSS correspondente.
- Esboçar este README.

**Sugestão que recusei ou corrigi, e por quê:**

> **[PREENCHER]** Escreva aqui, com suas palavras, UM caso real em 3 ou 4 frases: o que a IA sugeriu, o que você fez de diferente e o motivo. A especificação do teste exige esse exemplo. Inclua só algo que realmente aconteceu e que você consiga explicar em entrevista.

**Decisões que são minhas e sei justificar** (detalhadas em "Decisões técnicas"): não adicionar bibliotecas além das do template; `AbortController` em vez de uma biblioteca de dados; campos controlados em vez de *form actions*; HTTP isolado em `services/`; `isLoading` por derivação; e a regra de 10 ou 11 dígitos no telefone, que vai além da especificação.

## Histórico de commits

Os commits seguem as etapas do trabalho: setup, tipos e camada de API, hook `useLeads`, listagem e paginação, filtro por status, formulário com validação, tratamento dos estados de erro, máscara de telefone, tema visual com favicon e este README. Veja com `git log --oneline`.
