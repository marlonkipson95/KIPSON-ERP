# FASE 2 — NEON + FIREBASE AUTH + ISOLAMENTO POR USUÁRIO

Você é o responsável técnico pela implementação da **FASE 2 do KIPSON ERP 1.0**.

A auditoria anterior foi concluída.

## DIAGNÓSTICO CONFIRMADO

O projeto atualmente possui:

* Frontend React 19 + TypeScript + TailwindCSS v4 + Vite 6.
* Backend Node.js + Express.
* Firebase Authentication funcionando no frontend.
* PostgreSQL Neon configurado/documentado, porém **ainda não conectado ao sistema**.
* Persistência atual baseada principalmente em `localStorage`.
* API ainda possui apenas estrutura básica.
* Não existe isolamento real de dados por usuário.
* APIs ainda não possuem autenticação Firebase.
* PWA será implementado posteriormente.
* Melhorias visuais serão feitas posteriormente.

---

# OBJETIVO DESTA FASE

Implementar de forma segura e incremental:

1. Conexão real com o PostgreSQL Neon.
2. Autenticação das requisições da API utilizando Firebase Authentication.
3. Validação do Firebase ID Token no backend.
4. Identificação do usuário pelo Firebase UID.
5. Isolamento dos dados por usuário.
6. Persistência real no PostgreSQL.
7. Substituição gradual do `localStorage` como banco principal.
8. Preservação das funcionalidades existentes.
9. Preparação correta para produção na Vercel.

---

# REGRA ABSOLUTA — NÃO QUEBRAR O PROJETO

Antes de modificar qualquer coisa:

**ANALISE O CÓDIGO EXISTENTE.**

Não assuma a estrutura do banco.

Não invente tabelas.

Não invente relacionamentos.

Não invente regras de negócio.

Não substitua componentes inteiros sem necessidade.

Não reescreva o projeto.

Não faça uma migração destrutiva.

Não apague dados existentes.

Não crie um novo projeto Firebase.

Não crie outro projeto Neon.

Não altere o layout nesta fase.

Não implemente PWA nesta fase.

Não faça melhorias cosméticas nesta fase.

---

# REGRA DE ECONOMIA DE TOKENS

Gaste o mínimo possível de tokens.

Trabalhe somente nos arquivos necessários.

Não explique código extenso.

Não copie arquivos inteiros no relatório.

Não faça refatorações que não sejam necessárias para atingir o objetivo.

Evite criar abstrações desnecessárias.

Prefira alterações pequenas, objetivas e compatíveis com a estrutura atual.

Depois de cada alteração importante, valide o projeto.

---

# ETAPA 1 — ANALISAR O BANCO EXISTENTE

Antes de criar ou alterar tabelas, examine:

* `src/services/neonSchema.ts`
* `src/services/storageService.ts`
* `src/types.ts`
* demais arquivos que definem entidades e persistência.

Identifique:

* tabelas existentes no DDL;
* campos;
* chaves primárias;
* relacionamentos;
* entidades;
* regras de negócio;
* quais entidades atualmente ficam no `localStorage`.

Não altere o banco ainda.

Primeiro determine a estrutura necessária.

---

# ETAPA 2 — DEFINIR O IDENTIFICADOR DO USUÁRIO

O sistema utiliza Firebase Authentication.

O identificador principal do usuário deverá ser o:

```text
Firebase UID
```

Não utilize e-mail como chave principal dos dados.

Não confie em um `user_id` enviado livremente pelo frontend.

O backend deve obter o UID a partir do **Firebase ID Token validado**.

Fluxo obrigatório:

```text
Firebase Authentication
        ↓
Firebase ID Token
        ↓
Frontend
        ↓
Authorization: Bearer TOKEN
        ↓
API Express
        ↓
Firebase Admin SDK
        ↓
Token validado
        ↓
UID autenticado
        ↓
PostgreSQL Neon
```

---

# ETAPA 3 — FIREBASE ADMIN NO BACKEND

Implemente a validação do Firebase ID Token no backend utilizando a abordagem apropriada para o ambiente da Vercel.

Não coloque credenciais privadas do Firebase no frontend.

Não coloque service account no GitHub.

Não grave credenciais diretamente no código.

Utilize variáveis de ambiente apropriadas.

Se a configuração atual não for suficiente para implementar isso com segurança, pare e informe exatamente o que está faltando.

Não invente valores.

---

# ETAPA 4 — MIDDLEWARE DE AUTENTICAÇÃO

Criar um middleware de autenticação somente se realmente necessário, por exemplo:

```text
server/middleware/authMiddleware.ts
```

Responsabilidade:

1. Ler:

```text
Authorization: Bearer <Firebase_ID_TOKEN>
```

2. Validar o token.
3. Obter o Firebase UID.
4. Disponibilizar o usuário autenticado para as rotas.
5. Bloquear requisições não autenticadas.

Comportamento esperado:

```text
Sem token → 401
Token inválido → 401
Token expirado → 401
Token válido → continuar
```

---

# ETAPA 5 — CONEXÃO COM NEON

Utilize o driver PostgreSQL apropriado para o ambiente atual.

A conexão deve utilizar:

```text
process.env.DATABASE_URL
```

Nunca colocar a string de conexão diretamente no código.

Nunca enviar `DATABASE_URL` para o frontend.

Nunca usar:

```text
VITE_DATABASE_URL
```

A conexão com o banco deve permanecer exclusivamente no backend.

---

# ETAPA 6 — ISOLAMENTO DOS DADOS

Este é o ponto mais importante da fase.

Cada registro pertencente a um usuário deve estar associado ao Firebase UID.

Exemplo conceitual:

```text
user_id = Firebase UID
```

Todas as consultas de dados privados devem considerar o usuário autenticado.

Exemplo:

```sql
SELECT *
FROM products
WHERE user_id = $1
```

O `$1` deve ser obtido do usuário autenticado pelo middleware.

Nunca faça:

```text
user_id vindo diretamente do frontend
```

sem validação.

---

# PROTEÇÃO CONTRA IDOR

Teste especificamente o seguinte cenário:

```text
Usuário A
↓
autenticado com UID A
↓
tenta solicitar dados pertencentes ao UID B
```

O resultado deve ser:

```text
ACESSO NEGADO
```

ou simplesmente:

```text
nenhum registro retornado
```

conforme a arquitetura escolhida.

O usuário não pode alterar um parâmetro no frontend para acessar dados de outro usuário.

---

# ETAPA 7 — DEFINIR AS TABELAS QUE PRECISAM DE user_id

Analise cada entidade existente.

Não adicione `user_id` cegamente em tabelas que sejam realmente globais.

Classifique:

```text
GLOBAL
ou
PERTENCE AO USUÁRIO
```

Para entidades privadas, implemente associação com o usuário autenticado.

Considere especialmente:

* produtos;
* clientes;
* fornecedores;
* marcas;
* grupos;
* estoque;
* vendas;
* orçamentos;
* movimentações;
* relatórios;
* demais dados comerciais.

Se houver relacionamento entre entidades, preserve a integridade referencial.

---

# ETAPA 8 — MIGRAÇÃO DO LOCALSTORAGE

O sistema atualmente possui:

```text
src/services/storageService.ts
```

e utiliza `localStorage`.

NÃO remova imediatamente toda a implementação.

Primeiro crie a nova camada de persistência através da API.

Arquitetura desejada:

```text
React
 ↓
storageService / adapter
 ↓
HTTP /api
 ↓
Express
 ↓
Firebase Auth Middleware
 ↓
Neon
```

O frontend não deve acessar o Neon diretamente.

---

# ETAPA 9 — MIGRAÇÃO INCREMENTAL

Não migre tudo de uma vez.

Comece por uma entidade representativa e simples.

Exemplo:

```text
Produtos
```

Fluxo:

```text
Criar produto
↓
Frontend
↓
POST /api/products
↓
Token Firebase
↓
Middleware
↓
UID
↓
INSERT no Neon
```

Depois:

```text
Listar produtos
↓
GET /api/products
↓
UID autenticado
↓
SELECT filtrado por user_id
```

Depois:

```text
Editar produto
↓
PUT/PATCH
↓
verificar propriedade
↓
UPDATE
```

Depois:

```text
Excluir produto
↓
verificar propriedade
↓
DELETE
```

Somente depois de validar esse padrão, aplique às demais entidades.

---

# ETAPA 10 — COMPATIBILIDADE

Durante a migração:

* preserve a interface atual;
* preserve as regras de negócio;
* preserve os componentes;
* preserve os nomes das funcionalidades;
* evite alterar a experiência do usuário sem necessidade.

O objetivo é trocar a persistência, não redesenhar o ERP.

---

# ETAPA 11 — TRATAMENTO DE ERROS

A API deve tratar corretamente:

```text
400 → requisição inválida
401 → não autenticado
403 → sem autorização
404 → recurso não encontrado
409 → conflito
500 → erro interno
```

Não exponha:

* senha;
* DATABASE_URL;
* tokens;
* credenciais;
* stack trace sensível;
* informações internas do banco.

---

# ETAPA 12 — NÃO USAR LOCALSTORAGE COMO BANCO PRINCIPAL

Depois que uma entidade estiver migrada e validada para Neon:

```text
Neon = fonte oficial dos dados
```

O `localStorage` poderá ser usado apenas para:

* preferências;
* estado temporário;
* informações não sensíveis;
* cache controlado, se necessário.

Não utilizar `localStorage` como banco principal de dados comerciais.

---

# ETAPA 13 — TESTES OBRIGATÓRIOS

Após implementar a primeira entidade, teste:

### Usuário autenticado

```text
Login
↓
Criar registro
↓
Salvar no Neon
↓
Recarregar página
↓
Registro continua disponível
```

### Isolamento

```text
Usuário A cria registro
↓
Usuário B entra
↓
Usuário B NÃO vê registro de A
```

### Segurança

Tentar alterar manualmente o identificador do usuário enviado pelo frontend.

Resultado esperado:

```text
Acesso negado / registro não encontrado
```

### Não autenticado

Tentar acessar diretamente:

```text
/api/...
```

sem token.

Resultado esperado:

```text
401 Unauthorized
```

---

# ETAPA 14 — PERFORMANCE

Não faça otimizações grandes nesta fase.

Porém, evite introduzir:

* `SELECT *` desnecessários;
* carregamento infinito de registros;
* consultas duplicadas;
* múltiplas chamadas iguais;
* conexão de banco criada de maneira ineficiente.

Use consultas parametrizadas.

Prepare a arquitetura para paginação futura.

---

# ETAPA 15 — BUILD

Depois das alterações:

```text
npm run build
```

e:

```text
npx tsc --noEmit
```

devem continuar funcionando.

Se houver testes existentes, execute-os.

Corrija erros introduzidos pela própria implementação.

Não comece refatorações fora do escopo.

---

# ETAPA 16 — NÃO ALTERAR NESTA FASE

NÃO implementar ainda:

* PWA;
* Service Worker;
* manifest;
* code splitting;
* React.lazy;
* alterações visuais;
* novo design;
* menu;
* cores;
* responsividade;
* paginação visual;
* limpeza estética;
* mudanças de logo.

Esses itens serão tratados em fases posteriores.

---

# CRITÉRIO DE SUCESSO

A fase será considerada concluída somente quando:

```text
[ ] Neon conectado de verdade
[ ] DATABASE_URL utilizada pelo backend
[ ] Firebase ID Token validado no backend
[ ] API protegida
[ ] Firebase UID identificado no backend
[ ] Dados privados associados ao usuário
[ ] Consultas filtradas pelo usuário autenticado
[ ] Frontend não acessa Neon diretamente
[ ] localStorage deixa de ser banco principal das entidades migradas
[ ] Usuário A não consegue acessar dados de B
[ ] Usuário não autenticado recebe 401
[ ] Build funcionando
[ ] TypeScript funcionando
[ ] Nenhuma credencial exposta
```

---

# REGRA FINAL — NÃO INVENTAR

Se encontrar uma decisão arquitetural que dependa de informação que não esteja clara no projeto:

**NÃO CHUTE.**

Informe:

```text
DECISÃO NECESSÁRIA:
[explicação curta]
```

e aguarde.

Se conseguir tomar a decisão com segurança analisando o código existente, faça isso sem perguntar.

---

# RELATÓRIO FINAL — MÍNIMO

Ao terminar, responda somente:

## FASE 2 — RESULTADO

### Banco

* Neon: OK / PROBLEMA
* Conexão: OK / PROBLEMA
* Persistência: OK / PROBLEMA

### Segurança

* Firebase Token: OK / PROBLEMA
* API protegida: OK / PROBLEMA
* Isolamento por usuário: OK / PROBLEMA

### Migração

* Entidade migrada:
* `localStorage` ainda utilizado:
* Próxima entidade recomendada:

### Testes

* Build: OK / PROBLEMA
* TypeScript: OK / PROBLEMA
* Isolamento: OK / PROBLEMA

### Problemas restantes

Liste somente os problemas que impedem a conclusão da fase.

### Alterações realizadas

Liste somente os arquivos modificados e uma descrição de uma linha para cada um.

**NÃO faça alterações fora deste escopo.**
**NÃO implemente a Fase 3.**
**Aguarde autorização para continuar.**
