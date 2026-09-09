# KIPSON ERP 1.0

## Gestão Comercial e Fiscal Inteligente

Você está assumindo a continuidade de um projeto EXISTENTE chamado:

**KIPSON ERP 1.0**

Complemento:

**Gestão Comercial e Fiscal Inteligente**

O sistema já foi desenvolvido e possui diversos módulos funcionais.

Sua função neste momento NÃO é reconstruir o sistema.

Sua primeira missão é:

> **ENTENDER COMPLETAMENTE A ARQUITETURA ATUAL, VALIDAR O QUE JÁ EXISTE, IDENTIFICAR PROBLEMAS E PREPARAR O PROJETO PARA OS PRÓXIMOS AJUSTES.**

---

# 1. REGRA PRINCIPAL

NÃO reescreva o projeto.

NÃO substitua componentes funcionais sem necessidade.

NÃO remova funcionalidades existentes.

NÃO altere o banco de dados de forma destrutiva.

NÃO invente dados.

NÃO crie dados fictícios apenas para preencher dashboards.

NÃO crie regras fiscais fictícias.

NÃO faça mudanças grandes antes de compreender a arquitetura.

Primeiro:

1. analisar;
2. mapear;
3. validar;
4. documentar;
5. somente depois implementar.

---

# 2. IDENTIDADE

O sistema deve utilizar:

**KIPSON ERP 1.0**

Subtítulo:

**Gestão Comercial e Fiscal Inteligente**

O antigo conceito de "Motor Fiscal e Precificação de Estoque" não deve mais ser o nome principal.

O Motor Fiscal continua existindo como componente interno do ERP.

---

# 3. ANALISAR A ARQUITETURA ATUAL

Inspecione:

* estrutura de pastas;
* `App.tsx`;
* `Header.tsx`;
* componentes;
* páginas;
* rotas;
* hooks;
* serviços;
* modelos;
* interfaces TypeScript;
* estado global;
* persistência;
* autenticação;
* Firebase;
* chamadas de API;
* integrações;
* impressão;
* módulos fiscais;
* estoque;
* vendas;
* orçamentos;
* NF-e;
* produtos;
* clientes;
* fornecedores;
* grupos;
* precificação.

Crie um mapa da arquitetura atual.

---

# 4. AUTENTICAÇÃO ATUAL

O sistema atualmente entra através de:

**Google Authentication / Firebase Authentication**

NÃO substituir essa autenticação.

Validar:

* login;
* logout;
* persistência da sessão;
* usuário autenticado;
* proteção das rotas;
* comportamento quando não autenticado;
* comportamento quando usuário não autorizado;
* identificação do usuário.

Verificar também se existe alguma forma de cadastro público que permita acesso indiscriminado.

O sistema deve ser preparado para acesso privado.

---

# 5. SEGURANÇA

Verificar:

* Firebase Security Rules;
* autorização;
* acesso aos dados;
* separação entre frontend e backend;
* exposição de credenciais;
* uso de `localStorage`;
* variáveis de ambiente;
* chaves privadas;
* certificado A1;
* senhas.

NUNCA colocar:

* senha de banco;
* `DATABASE_URL`;
* chave privada;
* senha A1;
* segredo de API

no frontend.

NUNCA colocar a conexão PostgreSQL diretamente no código cliente.

---

# 6. POSTGRESQL / NEON

O projeto será preparado para utilizar PostgreSQL hospedado no Neon.

A conexão deve ser feita exclusivamente através de variável de ambiente:

`DATABASE_URL`

NÃO gravar a URL de conexão diretamente no código.

NÃO expor credenciais ao navegador.

NÃO colocar `DATABASE_URL` em arquivos públicos.

A arquitetura deve separar:

Frontend
↓
Backend/API/Server
↓
PostgreSQL/Neon

Se o projeto atual ainda utilizar armazenamento local ou mock, identificar isso claramente.

Não apagar a persistência atual nesta etapa.

---

# 7. MAPEAR MODELOS

Identificar se já existem entidades equivalentes a:

* User;
* Company;
* Customer;
* Supplier;
* Product;
* ProductGroup;
* ProductSubgroup;
* Brand;
* Stock;
* StockMovement;
* Quotation;
* Sale;
* SaleItem;
* NFe;
* NFeItem;
* TaxRule;
* FiscalProfile;
* Payment;
* AuditLog.

Para cada uma informar:

* onde está definida;
* onde é utilizada;
* como é persistida;
* quais relacionamentos possui;
* quais campos existem;
* quais campos estão faltando.

---

# 8. RELACIONAMENTOS ESPERADOS

Validar se a arquitetura consegue representar:

Company
↓
Products
Customers
Suppliers
Sales
Quotations
NFe
TaxRules
StockMovements

Produto:

Product
↓
StockMovement
↓
NFeItem
↓
NFe

Venda:

Product
↓
SaleItem
↓
Sale
↓
FiscalDocument

Orçamento:

Quotation
↓
Sale

O orçamento NÃO deve ser tratado como venda.

---

# 9. MENU ATUAL

Analise o menu atual.

O objetivo é evitar um menu principal sobrecarregado.

A estrutura desejada é:

## PRINCIPAL

* Dashboard

## COMERCIAL

* Vendas & PDV
* Orçamentos

## CADASTRO

* Cadastro de Clientes
* Cadastro de Fornecedores
* Cadastro de Produtos
* Grupos e Subgrupos
* Marcas
* Pesquisa

## ESTOQUE

* Estoque
* Movimentações

## FISCAL

* NF-e
* Tributação
* Motor Fiscal
* Certificado Digital

## GESTÃO

* Relatórios
* Precificação

## SISTEMA

* Configurações
* Usuários e Permissões

O menu pode utilizar grupos expansíveis/colapsáveis.

Não colocar todas as funções diretamente no primeiro nível.

---

# 10. CADASTRO

Criar conceito de grupo principal:

**CADASTRO**

Dentro:

### Clientes

Cadastro completo de clientes.

### Fornecedores

Cadastro completo de fornecedores.

### Produtos

Cadastro completo de produtos.

### Grupos e Subgrupos

Organização dos produtos.

### Marcas

Cadastro das marcas.

### Pesquisa

Pesquisa centralizada.

---

# 11. PESQUISA

A aba:

**Cadastro → Pesquisa**

deve permitir escolher o que pesquisar.

Exemplo:

Pesquisar por:

* Cliente
* Fornecedor
* Produto
* Marca
* Grupo
* Subgrupo
* SKU
* Código de barras
* CPF/CNPJ
* NCM
* CEST

Após encontrar o registro:

* visualizar;
* editar;
* consultar histórico;
* abrir detalhes.

Não criar uma pesquisa que misture resultados sem identificação clara.

---

# 12. CLIENTES

Validar o cadastro para diferenciar corretamente:

## PESSOA FÍSICA

Mostrar:

* Nome completo;
* CPF;
* RG, se necessário;
* telefone;
* e-mail;
* endereço;
* número;
* complemento;
* bairro;
* cidade;
* UF;
* CEP;
* observações.

## PESSOA JURÍDICA

Mostrar:

* Razão Social;
* Nome Fantasia;
* CNPJ;
* Inscrição Estadual;
* Inscrição Municipal, quando aplicável;
* telefone;
* e-mail;
* endereço;
* número;
* complemento;
* bairro;
* cidade;
* UF;
* CEP;
* indicador de contribuinte;
* consumidor final;
* observações.

A interface deve ser dinâmica:

Se PF:
→ CPF.

Se PJ:
→ CNPJ + Razão Social + Nome Fantasia.

Não mostrar campos inadequados para o tipo selecionado.

---

# 13. FORNECEDORES

Validar cadastro:

* PF/PJ;
* CPF/CNPJ;
* razão social/nome;
* nome fantasia;
* IE;
* endereço;
* UF;
* cidade;
* telefone;
* e-mail;
* status.

Fornecedor deve estar preparado para vínculo com:

NF-e
↓
Produtos
↓
Compras
↓
Custos

---

# 14. PRODUTOS

Validar cadastro de:

* SKU;
* código de barras;
* descrição;
* unidade;
* NCM;
* CEST;
* grupo;
* subgrupo;
* marca;
* fabricante;
* origem;
* estoque;
* estoque mínimo;
* custo;
* preço;
* margem;
* status;
* informações fiscais.

Adicionar/verificar:

**MARCA**

A marca deve ser entidade própria ou estrutura adequada para reutilização.

---

# 15. FILTROS DO ESTOQUE

O estoque deve permitir filtrar por:

* produto;
* SKU;
* código de barras;
* NCM;
* CEST;
* grupo;
* subgrupo;
* marca;
* fornecedor;
* NF-e;
* período;
* estoque baixo;
* estoque zerado;
* estoque negativo;
* margem;
* custo;
* preço.

Os filtros devem funcionar em conjunto.

Exemplo:

Grupo = Eletrônicos
+
Marca = Samsung
+
Fornecedor = X

Resultado deve mostrar somente os produtos correspondentes.

---

# 16. DETALHE DO PRODUTO

Ao clicar em um produto, abrir uma tela/modal/drawer detalhado.

Não mostrar apenas o cadastro.

Criar visão:

# DETALHES DO PRODUTO

## Identificação

* SKU;
* código de barras;
* descrição;
* marca;
* grupo;
* subgrupo;
* NCM;
* CEST.

## Estoque

* quantidade atual;
* estoque mínimo;
* estoque máximo, se existir;
* estoque disponível;
* estoque reservado, se existir.

## Comercial

* preço atual;
* custo atual;
* margem;
* lucro unitário.

## Histórico de compras

Mostrar:

* última data de compra;
* última NF-e de entrada;
* último fornecedor;
* último custo;
* custo médio;
* maior custo;
* menor custo.

## Histórico de vendas

Mostrar:

* última data de venda;
* quantidade vendida;
* valor vendido;
* preço médio de venda;
* lucro gerado;
* margem média.

## Movimentações

Mostrar:

* entradas;
* saídas;
* ajustes;
* perdas;
* devoluções;
* transferências.

## Indicadores adicionais

Sugerir e implementar quando houver dados:

* quantidade vendida nos últimos 7 dias;
* últimos 30 dias;
* últimos 90 dias;
* giro de estoque;
* dias estimados de estoque;
* faturamento gerado;
* lucro total;
* margem média;
* quantidade de compras;
* quantidade de vendas;
* fornecedor mais utilizado;
* evolução do custo;
* evolução do preço de venda;
* produto parado;
* produto com estoque crítico.

Não exibir informações que não possam ser calculadas com dados reais.

---

# 17. RELATÓRIOS

Criar uma área:

**RELATÓRIOS**

Ela deverá futuramente conter:

## Vendas/Pedidos

Filtros:

* período;
* cliente;
* produto;
* grupo;
* subgrupo;
* marca;
* vendedor;
* UF;
* status.

Indicadores:

* produto mais vendido;
* produto menos vendido;
* cliente que mais comprou;
* cliente que menos comprou;
* faturamento;
* quantidade;
* ticket médio;
* lucro;
* margem.

---

# 18. MERCADORIAS SEM MOVIMENTAÇÃO

Relatório:

**Produtos sem movimentação**

Permitir escolher:

* 7 dias;
* 30 dias;
* 60 dias;
* 90 dias;
* 180 dias;
* 1 ano;
* período personalizado.

Mostrar:

* produto;
* marca;
* grupo;
* estoque atual;
* última compra;
* última venda;
* dias sem movimentação;
* valor parado em estoque.

---

# 19. OUTROS RELATÓRIOS

Preparar arquitetura para:

### Estoque

* estoque atual;
* baixo estoque;
* estoque negativo;
* produtos parados;
* movimentações.

### Compras

* fornecedor;
* quantidade comprada;
* valor;
* custo médio;
* evolução do custo.

### Clientes

* clientes que mais compram;
* frequência;
* ticket médio;
* faturamento.

### Produtos

* mais vendidos;
* mais lucrativos;
* menor margem;
* sem venda;
* sem movimentação.

### Fiscal

* produtos sem tributação;
* divergências;
* regras fiscais;
* operações por UF.

---

# 20. ORÇAMENTOS X VENDAS

Validar arquitetura.

ORÇAMENTO:

* proposta comercial;
* não baixa estoque;
* não gera faturamento;
* não é venda;
* pode ser convertido em venda.

VENDA:

* operação comercial;
* baixa estoque;
* calcula lucro;
* calcula margem;
* calcula tributação.

Não misturar os dois modelos.

---

# 21. IMPRESSÃO DO ORÇAMENTO

Validar se existe impressão A4.

Deve conter:

Emissor:

* empresa/usuário;
* CNPJ/CPF quando cadastrado;
* endereço;
* telefone;
* e-mail.

Cliente:

* nome/razão social;
* CPF/CNPJ;
* endereço;
* cidade;
* UF;
* telefone.

Itens:

* código;
* descrição;
* quantidade;
* preço;
* desconto;
* total.

Totais.

Condições.

Identificação:

**ORÇAMENTO — NÃO É DOCUMENTO FISCAL**

Preparar configuração de margens e impressão.

---

# 22. DASHBOARD

Verificar se já existe.

Se existir:

não substituir automaticamente.

Avaliar.

Deve futuramente mostrar:

* vendas;
* faturamento;
* lucro;
* margem;
* estoque;
* produtos críticos;
* orçamentos;
* conversão;
* compras;
* fornecedores.

Somente dados reais.

---

# 23. MOTOR FISCAL

Validar a arquitetura atual.

O cálculo deve ser centralizado.

Contexto:

* empresa;
* UF origem;
* UF destino;
* regime;
* CRT;
* operação;
* entrada/saída;
* cliente;
* PF/PJ;
* contribuinte;
* consumidor final;
* NCM;
* CEST;
* CFOP;
* origem;
* CST/CSOSN;
* cClassTrib;
* data;
* vigência.

Não alterar regras fiscais nesta etapa sem necessidade.

Primeiro identificar o que já existe.

---

# 24. EMPRESA E UF

A tributação não pode depender do estado do desenvolvedor.

A empresa cadastrada no ERP deve possuir:

* UF;
* município;
* CNPJ;
* IE;
* regime;
* CRT.

A operação deve usar:

`UF da empresa`

como origem.

E:

`UF do cliente`

como destino.

Preparar arquitetura para:

SP → SP

SP → MT

MT → SP

e futuramente outras UFs.

---

# 25. BANCO DE DADOS

Preparar arquitetura para PostgreSQL/Neon.

NÃO usar credenciais diretamente no código.

Utilizar:

`DATABASE_URL`

através de variável de ambiente.

Criar estrutura para:

Frontend
→ API/Backend
→ PostgreSQL

Caso o projeto atual ainda esteja usando Firebase/Firestore para persistência:

NÃO migrar automaticamente.

Primeiro documentar:

* o que está no Firebase;
* o que deverá ir para PostgreSQL;
* quais dados precisam ser migrados;
* quais serviços ainda dependem do Firebase.

O Firebase Authentication pode continuar responsável pela autenticação.

---

# 26. RESULTADO DA AUDITORIA

Ao terminar a análise, NÃO saia implementando tudo.

Apresente primeiro um relatório:

## ARQUITETURA ATUAL

## MÓDULOS EXISTENTES

## MÓDULOS FUNCIONAIS

## MÓDULOS PARCIAIS

## MÓDULOS AUSENTES

## PROBLEMAS CRÍTICOS

## PROBLEMAS DE UX

## PROBLEMAS DE BANCO

## PROBLEMAS DE SEGURANÇA

## PROBLEMAS DE MODELAGEM

## PROBLEMAS FISCAIS

## MIGRAÇÃO / PREPARAÇÃO PARA POSTGRESQL

## PLANO DE IMPLEMENTAÇÃO

Depois aguarde a próxima etapa de implementação.

Não reescreva o sistema durante a auditoria.
