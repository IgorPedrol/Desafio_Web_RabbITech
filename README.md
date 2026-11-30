# RabbITech: cadastro e listagem de leads

Tela de cadastro e listagem de leads (React 19 + Vite + TypeScript) que consome a API HTTP fornecida em `rabbitech-api/`. Teste técnico da Semana 2 do processo seletivo.

<img width="2560" height="1440" alt="image" src="https://github.com/user-attachments/assets/165c6a14-2211-4183-a266-0f9e54e582ae" />


## Estrutura do repositório

```
rabbitech/
├── rabbitech-api/      # API fornecida (sem alterações)
└── rabbitech-leads/    # Front-end (React 19 + Vite + TypeScript)
    └── src/
        ├── types/lead.ts            # Lead, LeadsPage, NovoLead, ORIGENS, STATUS
        ├── services/leadsApi.ts     # único lugar que faz HTTP; ApiError
        ├── hooks/useLeads.ts        # carregando, erro, retry, anti-corrida
        ├── utils/validateLead.ts    # validação pura do formulário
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

## Como executar

Requisitos: Node >= 20.19.0 e npm.

São necessários **dois terminais**.

**Terminal 1: API** (sem dependências, não precisa de `npm install`)

```bash
cd rabbitech-api
node src/server.js
```

Sobe em `http://localhost:3001`. Ela é lenta (300 a 800 ms) e falha em ~10% das chamadas de propósito.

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

Para depurar sem as falhas aleatórias da API: `npm run start:estavel` dentro de `rabbitech-api/` (no Windows, defina a variável `FAIL_RATE=0` antes de `node src/server.js`). A tela foi desenvolvida e validada com a API em modo padrão.

## Funcionalidades

- Listagem paginada no servidor (`page` e `limit=10`).
- Filtro por status aplicado no servidor; ao trocar o filtro, volta para a página 1.
- Estados de carregando, erro e "tentar de novo".
- Cadastro de lead com validação de campos obrigatórios e formato de e-mail.
- Mensagem de erro devolvida pela API (400) exibida ao usuário.

## Decisões técnicas

**Sem bibliotecas além das do template.** A especificação não pede nenhuma, e cada dependência extra seria uma decisão a justificar. Estilização com CSS puro em um único arquivo.

**Camada de API isolada (`services/leadsApi.ts`).** Os componentes nunca chamam `fetch`. A função `request` trata os três tipos de falha da mesma forma: erro de negócio (400), erro do servidor (500) e servidor inalcançável (o `fetch` lança exceção, sem envelope). Todos viram um `ApiError` com `message`, `status` e `code`, e a mensagem do servidor chega intacta até a tela. Um cancelamento (`AbortError`) é repassado sem conversão, porque é intencional e não deve virar tela de erro.

**Tipos a partir de uma fonte única.** `ORIGENS` e `STATUS` são arrays `as const`; os tipos `Origem` e `StatusLead` derivam deles e os mesmos arrays alimentam os `<select>`. Para converter a `string` de um `<select>` no tipo correto, usei `ORIGENS.find(...)` e `STATUS.find(...)` em vez de `as`, assim o valor é checado de verdade. Os únicos `as` do projeto estão em `leadsApi.ts`, ao ler o JSON da rede, que chega sem tipo garantido (confiamos no contrato do README da API; validar em runtime com uma biblioteca como o Zod seria uma melhoria possível).

**Corrida de requisições (`useLeads`).** O `useEffect` cria um `AbortController` por requisição e o cleanup cancela a anterior quando `page`, `status` ou a tentativa mudam. Há ainda uma checagem `signal.aborted` antes de gravar o resultado, para o caso de uma resposta que já chegou mas cujo callback ainda não rodou. Cada resultado guardado carrega a chave da consulta que o gerou.

**`isLoading` é derivado, não armazenado.** Carregando = a chave do último resultado guardado difere da chave da consulta atual. Evita um estado booleano que poderia ficar dessincronizado e evita chamar `setState` de forma síncrona dentro do effect.

**A lista não pisca vazia.** Ao trocar de **página**, os dados anteriores permanecem na tela, esmaecidos, com "Atualizando...". Ao trocar de **filtro**, o hook não devolve os dados antigos (eles são de outro filtro) e a tela mostra "Carregando...", cumprindo o critério de nunca exibir o resultado de uma consulta anterior.

**Voltar para a página 1 no mesmo evento.** `setStatus` e `setPage(1)` são chamados no mesmo handler, e o React os agrupa em uma única renderização. Resetar a página num `useEffect` causaria uma requisição desnecessária com `page` antigo e `status` novo.

**Formulário com campos controlados e `onSubmit`.** Optei por isso em vez das *form actions* do React 19, que limpam os campos automaticamente ao fim da action: aqui eu decido quando limpar, e só limpo em caso de sucesso (201). Em qualquer falha (400, 500 ou rede) os valores digitados são mantidos. Durante o envio, um `<fieldset disabled>` impede edição e duplo envio.

**Validação.** Função pura (`validateLead`), fora do componente. Usa o mesmo regex de e-mail do servidor, para que o que o formulário aceita o servidor também aceite. Nome e telefone usam `trim()` e são obrigatórios. O telefone exige 10 ou 11 dígitos (DDD + número), uma regra do front além da especificação, adotada para não aceitar números incompletos que a máscara permitiria digitar. O erro de um campo some quando o usuário volta a digitar nele, assim como a mensagem do servidor. O e-mail duplicado só é detectável pelo servidor e aparece como mensagem do 400.

**Máscara de telefone.** O campo formata o número enquanto o usuário digita, no padrão brasileiro `(11) 91234-5678` (celular) ou `(11) 1234-5678` (fixo), por meio de uma função pura (`utils/formatTelefone.ts`) aplicada no `onChange`. Isso só é possível porque os campos são controlados: o valor é transformado antes de ser guardado no estado. Sem biblioteca externa, já que a regra cabe em poucas linhas. O formato é o mesmo dos leads já existentes na API. Limitação conhecida: ao editar no meio do número, o cursor pula para o final.

**Após cadastrar,** a lista volta para a página 1 e é recarregada, já que o lead novo é o mais recente. "O filtro também volta para 'Todos', porque o lead nasce com status 'Novo' e ficaria invisível sob outro filtro."

**Acessibilidade básica.** `label` ligado ao campo, `aria-invalid` e `aria-describedby` nos campos com erro, `role="alert"` nas mensagens de erro e `role="status"` nos indicadores de carregamento.

## Limitações e possíveis melhorias

- Sem testes automatizados; a verificação foi manual (cenários descritos abaixo).
- Respostas da API não são validadas em runtime (ver nota sobre `as`).
- Sem cache entre páginas; cada navegação consulta a API.
- Sem *debounce* no filtro: não é necessário, porque o filtro é um `<select>` e as consultas antigas são canceladas.

## Como verifiquei

Com a API em modo padrão (latência e 10% de falhas):

- Envio do formulário vazio e com e-mails inválidos (`abc`, `abc@`, `a@b.c`): erros na tela e nenhum POST.
- Cadastro válido, e-mail duplicado (mensagem do servidor exibida, campos mantidos), falha 500 forçada com `FAIL_RATE=1` e API desligada (campos mantidos nos três casos).
- Troca rápida do filtro com o teclado: no Network do navegador as requisições antigas aparecem como canceladas e a tela final bate com o filtro escolhido.
- Paginação até a última página, botões desabilitados nos limites, erro 500 ocasional com "tentar de novo".
- Máscara de telefone: digitação de 10 e 11 dígitos, letras e símbolos ignorados, texto colado com formatos diferentes, apagar até esvaziar o campo e envio com número incompleto (bloqueado antes do POST).
- Clone limpo do repositório seguido de `npm install` e `npm run build`.




## *O que Decidi e Sei Justificar:*

### 1. Não usar bibliotecas extras

Além das do template, nenhuma biblioteca foi adicionada. A especificação não pede nenhuma, e para o escopo (uma tela, quatro campos, uma lista) o código próprio é pequeno. A estilização é feita em CSS puro.

**Por quê:** cada dependência extra seria uma decisão a justificar, e menos dependências significam menos pontos de falha na instalação. O custo é escrever à mão coisas como validação e cache, o que compensa nesta escala.

### 2. `AbortController` em vez de uma biblioteca de dados

O cleanup do `useEffect` cancela a requisição anterior quando `page`, `status` ou a tentativa mudam, o que resolve a corrida entre respostas. Não usei TanStack Query nem SWR.

**Por quê:** essas bibliotecas também resolvem a corrida e oferecem cache e retry, mas são dependências que a especificação não pede. O `AbortController` é uma API nativa, cabe em poucas linhas e cancela a requisição de verdade (aparece como *canceled* no Network). O custo é não ter cache entre páginas, já listado nas limitações.

### 3. Campos controlados em vez de *form actions*

O formulário usa campos controlados (`value` + `onChange`) e `onSubmit`, e não as *form actions* do React 19. O React guarda o valor de cada campo e eu decido quando limpar o formulário: só em caso de sucesso (201). Em qualquer falha os valores digitados permanecem.

**Por quê:** as *form actions* limpam automaticamente os campos não controlados quando a action termina, e o critério de aceite exige que uma falha no cadastro não apague o que o usuário digitou. Com campos controlados, a limpeza é uma linha minha, executada só depois do sucesso, o que é mais previsível.

### 4. HTTP isolado em `services/`

Toda comunicação com a API fica em `services/leadsApi.ts`, e os componentes nunca chamam `fetch`. A função `request` converte qualquer falha (400, 500 ou servidor fora do ar) em um `ApiError` com `message`, `status` e `code`.

**Por quê:** URL, cabeçalhos e tratamento de erro ficam em um único lugar, então uma mudança na API altera um arquivo só. Os componentes recebem sempre o mesmo tipo de erro, e a mensagem do servidor chega intacta à tela, como o enunciado exige para o 400. Também separa responsabilidades: a tela mostra, o serviço busca.

### 5. `isLoading` calculado por derivação

`isLoading` não é um estado armazenado. O hook considera que está carregando quando a chave do último resultado guardado difere da chave da consulta atual (`página|status|tentativa`).

**Por quê:** um `useState` booleano repetiria uma informação que já está no estado e poderia ficar dessincronizado (por exemplo, ligado sem requisição em andamento). Derivar o valor elimina esse problema.

## Histórico de commits

Os commits seguem as etapas do trabalho listadas no documento: setup, tipos e camada de API, hook `useLeads`, listagem e paginação, filtro por status, formulário com validação e revisão dos estados de erro, e este README. Veja com `git log --oneline`.


## Uso de IA

**Ferramentas:** Claude (Anthropic) 

**Em quais partes:**

- Entender conceitos de front-end que eu não dominava (estado, efeitos, cancelamento de requisições, campos controlados).
- Ler o contrato da API a partir do README e do código-fonte dela.
- Planejar as etapas do trabalho e os commits.
- Escrever uma primeira versão do código de cada etapa, que depois executei, testei no navegador e revisei.
- Esboçar este README.
