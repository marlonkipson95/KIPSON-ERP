# KIPSON ERP 1.0

## Gestão Comercial e Fiscal Inteligente

Agora que a auditoria da arquitetura existente foi concluída, implemente as correções e evoluções necessárias.

## REGRA PRINCIPAL

O projeto já está desenvolvido.

Não reconstruir.

Não substituir arquitetura funcional sem justificativa.

Não apagar dados.

Não criar dados fictícios.

Não alterar regras fiscais sem fonte.

Implementar incrementalmente.

Após cada alteração:

* verificar TypeScript;
* verificar build;
* verificar console;
* verificar persistência;
* verificar autenticação;
* verificar regressões.

---

# 1. MENU PRINCIPAL

Organizar o menu para não ficar sobrecarregado.

Utilizar grupos expansíveis:

## PRINCIPAL

Dashboard

## COMERCIAL

Vendas & PDV
Orçamentos

## CADASTRO

Clientes
Fornecedores
Produtos
Grupos e Subgrupos
Marcas
Pesquisa

## ESTOQUE

Estoque
Movimentações

## FISCAL

NF-e
Tributação
Motor Fiscal
Certificado Digital

## GESTÃO

Relatórios
Precificação

## SISTEMA

Configurações
Usuários e Permissões

O menu deve ser visualmente limpo.

---

# 2. CADASTRO DE CLIENTES

Criar/ajustar formulário dinâmico.

Campo inicial:

Tipo:

[ Pessoa Física ]
[ Pessoa Jurídica ]

Se Pessoa Física:

* Nome;
* CPF;
* telefone;
* e-mail;
* endereço;
* número;
* complemento;
* bairro;
* CEP;
* cidade;
* UF;
* observações.

Se Pessoa Jurídica:

* Razão Social;
* Nome Fantasia;
* CNPJ;
* Inscrição Estadual;
* Inscrição Municipal;
* telefone;
* e-mail;
* endereço;
* número;
* complemento;
* bairro;
* CEP;
* cidade;
* UF;
* contribuinte;
* consumidor final;
* observações.

Validar CPF/CNPJ conforme aplicável.

Não permitir dados incompatíveis.

---

# 3. CADASTRO DE FORNECEDORES

Implementar estrutura equivalente.

Permitir PF/PJ quando aplicável.

Preparar vínculo com:

* NF-e;
* produtos;
* compras;
* custos.

---

# 4. CADASTRO DE PRODUTOS

Adicionar:

### MARCA

Criar cadastro próprio.

Produto deve possuir:

* marca;
* grupo;
* subgrupo.

Permitir seleção durante o cadastro.

---

# 5. PESQUISA

Criar:

**Cadastro → Pesquisa**

Com seletor:

Pesquisar por:

* Cliente;
* Fornecedor;
* Produto;
* Marca;
* Grupo;
* Subgrupo;
* SKU;
* Código de barras;
* CPF;
* CNPJ;
* NCM;
* CEST.

Resultado com ações:

* visualizar;
* editar;
* histórico.

---

# 6. ESTOQUE

Adicionar filtros:

* grupo;
* subgrupo;
* marca;
* fornecedor.

Manter filtros existentes.

Permitir combinação de filtros.

---

# 7. DETALHES DO PRODUTO

Ao clicar no produto:

abrir uma visão detalhada.

Mostrar:

### IDENTIFICAÇÃO

SKU
Código de barras
Descrição
Marca
Grupo
Subgrupo
NCM
CEST

### ESTOQUE

Quantidade atual
Estoque mínimo
Estoque disponível

### COMPRAS

Última compra
Data da última compra
Fornecedor
Último custo
Custo médio
Maior custo
Menor custo

### VENDAS

Última venda
Quantidade já vendida
Quantidade vendida no período
Preço médio
Faturamento
Lucro
Margem

### MOVIMENTAÇÕES

Entradas
Saídas
Ajustes
Perdas
Devoluções

### INDICADORES

* giro;
* dias de estoque;
* produto parado;
* valor parado;
* evolução do custo;
* evolução do preço;
* margem;
* rentabilidade.

---

# 8. RELATÓRIOS

Criar aba:

**RELATÓRIOS**

Criar filtros.

## PEDIDOS/VENDAS

Permitir descobrir:

* produto mais vendido;
* produto menos vendido;
* cliente que mais comprou;
* cliente que menos comprou;
* vendedor;
* faturamento;
* lucro;
* margem.

## PRODUTOS SEM MOVIMENTAÇÃO

Permitir escolher período.

Mostrar:

* produto;
* estoque;
* marca;
* grupo;
* última compra;
* última venda;
* dias sem movimentação;
* valor parado.

## ESTOQUE

* baixo;
* zerado;
* negativo;
* movimentações.

## COMPRAS

* fornecedores;
* valores;
* produtos;
* evolução de custos.

## CLIENTES

* maiores compradores;
* frequência;
* ticket;
* faturamento.

---

# 9. DASHBOARD

Criar/ajustar Dashboard.

Mostrar dados reais.

Cards:

* faturamento;
* vendas;
* ticket médio;
* lucro;
* margem;
* estoque;
* produtos críticos;
* orçamentos;
* taxa de conversão.

Gráficos:

* vendas;
* lucro;
* produtos;
* grupos;
* estoque;
* compras.

---

# 10. ORÇAMENTO

Garantir separação de Venda.

Orçamento:

* não baixa estoque;
* não gera NF-e;
* não gera NFC-e;
* não entra no faturamento;
* pode ser impresso;
* pode ser convertido em venda.

Criar impressão A4.

Permitir ajuste de margens.

Não gerar QR Code por padrão.

Preparar estrutura para PIX futuro.

---

# 11. VENDA

Venda:

* baixa estoque;
* calcula custo;
* calcula lucro;
* calcula margem;
* calcula tributação.

Manter vínculo com orçamento quando houver conversão.

---

# 12. BANCO DE DADOS

Preparar persistência para PostgreSQL/Neon.

Usar:

`DATABASE_URL`

como variável de ambiente.

NUNCA expor a conexão no frontend.

NUNCA commitar credenciais.

Se necessário, criar backend/API para acesso ao banco.

Não quebrar a autenticação Google/Firebase existente.

---

# 13. AUTENTICAÇÃO

Manter Google Authentication.

Validar:

* usuário autenticado;
* sessão;
* logout;
* proteção de rotas;
* autorização.

Preparar estrutura:

Admin
Operador
Consulta

Não confiar somente no frontend para permissões.

---

# 14. MULTIEMPRESA / UF

Preparar a arquitetura para que cada empresa tenha:

* CNPJ;
* IE;
* UF;
* município;
* regime;
* CRT;
* configurações fiscais.

A tributação deve usar a empresa atual.

Nunca usar Presidente Prudente/SP como regra fixa.

A empresa pode estar em:

SP

ou:

MT

ou qualquer outra UF.

---

# 15. TESTES FUNCIONAIS

Executar testes reais.

### CLIENTES

PF
PJ
CPF
CNPJ

### PRODUTOS

Marca
Grupo
Subgrupo

### ESTOQUE

Filtro
Entrada
Saída
Ajuste

### PRODUTO

Última compra
Última venda
Quantidade vendida
Estoque
Margem

### ORÇAMENTO

Criar
Editar
Imprimir
Converter

Confirmar:

ORÇAMENTO NÃO BAIXA ESTOQUE.

### VENDA

Criar
Confirmar
Baixar estoque

### RELATÓRIOS

Produto mais vendido
Cliente que mais comprou
Produto sem movimentação

### DASHBOARD

Confirmar que os números correspondem aos dados reais.

---

# 16. CRITÉRIO DE ACEITE

Só considerar concluído quando:

* aplicação compilar;
* login Google funcionar;
* usuário autenticado acessar o sistema;
* menu funcionar;
* Cadastro funcionar;
* Cliente PF funcionar;
* Cliente PJ funcionar;
* Produto funcionar;
* Marca funcionar;
* Grupo/Subgrupo funcionar;
* Pesquisa funcionar;
* Estoque funcionar;
* filtros funcionarem;
* detalhes do produto funcionarem;
* Orçamento funcionar;
* impressão A4 funcionar;
* Venda funcionar;
* Relatórios funcionarem;
* Dashboard funcionar;
* persistência funcionar;
* não houver erros críticos no console;
* não houver regressão evidente.

Ao final, entregar:

## IMPLEMENTADO

## TESTADO

## NÃO IMPLEMENTADO

## PENDÊNCIAS

## ERROS ENCONTRADOS

## ERROS CORRIGIDOS

## RISCOS

## PRÓXIMOS PASSOS
