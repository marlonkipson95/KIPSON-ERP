Atue como Engenheiro de Software Sênior Full Stack, Arquiteto de ERP Comercial e Especialista em sistemas fiscais brasileiros.

Você está trabalhando no projeto existente **KIPSON ERP 1.0**.

IMPORTANTE:

* Não reescreva o sistema.
* Não remova funcionalidades existentes.
* Analise primeiro a arquitetura, componentes, tipos, serviços, persistência e fluxo atual.
* Faça alterações incrementais.
* Preserve o Motor Fiscal, Estoque, NF-e, Vendas, Produtos, Clientes, Fornecedores, Grupos e demais módulos existentes.
* Não invente regras tributárias.
* Quando uma informação fiscal não puder ser determinada com segurança, mostrar "NÃO CONFIGURADO", "NÃO DETERMINADO" ou "PROJEÇÃO", conforme o caso.
* Todas as regras fiscais devem possuir vigência e fonte.
* O sistema deve estar preparado para mudanças futuras da legislação.

# OBJETIVO

Evoluir o KIPSON ERP 1.0 para diferenciar claramente:

1. ORÇAMENTO
2. VENDA / PEDIDO
3. DOCUMENTO FISCAL

Esses três conceitos não devem ser tratados como a mesma coisa.

O orçamento é uma proposta comercial.

A venda representa a operação comercial efetivamente confirmada.

O documento fiscal representa a etapa fiscal, quando aplicável e habilitada.

# 1. ORÇAMENTO

Criar ou adaptar o módulo de Orçamentos.

Um orçamento deve permitir:

* selecionar cliente;
* cadastrar cliente durante o orçamento, se necessário;
* adicionar produtos;
* quantidade;
* preço unitário;
* desconto;
* acréscimo;
* observações;
* validade do orçamento;
* condições de pagamento;
* vendedor/usuário responsável;
* situação do orçamento.

Status sugeridos:

* RASCUNHO
* ABERTO
* ENVIADO
* APROVADO
* RECUSADO
* EXPIRADO
* CONVERTIDO EM VENDA
* CANCELADO

IMPORTANTE:

Orçamento NÃO deve:

* baixar estoque;
* gerar movimentação definitiva de estoque;
* gerar NF-e;
* gerar NFC-e;
* registrar receita como venda realizada;
* registrar pagamento como recebido.

O orçamento pode fazer uma simulação fiscal/comercial, mas deve ficar claramente identificado como:

"SIMULAÇÃO / ORÇAMENTO — NÃO É DOCUMENTO FISCAL"

# 2. QR CODE DE PAGAMENTO NO ORÇAMENTO

Por padrão, o orçamento NÃO deve gerar QR Code de pagamento.

Entretanto, estruturar o sistema para permitir futuramente:

* QR Code PIX;
* chave PIX;
* valor;
* vencimento;
* Copia e Cola;
* cobrança vinculada ao orçamento.

Criar configuração:

pagamentoEmOrcamento:
enabled: false

Quando estiver false:

* não mostrar QR Code;
* não mostrar Copia e Cola;
* não gerar cobrança.

Quando futuramente estiver true:

* permitir geração do pagamento;
* manter a informação claramente separada do documento fiscal.

Não implementar pagamento como obrigatório no orçamento.

# 3. IMPRESSÃO DO ORÇAMENTO

O orçamento deve possuir impressão profissional em formato A4.

Criar uma visualização específica:

"Imprimir Orçamento"

O documento deve conter:

## CABEÇALHO

Informações da empresa/usuário responsável pela emissão.

Se existir empresa cadastrada:

* razão social;
* nome fantasia;
* CNPJ;
* inscrição estadual, quando aplicável;
* endereço;
* município;
* UF;
* telefone;
* e-mail;
* logotipo, se cadastrado.

Se o sistema estiver configurado para uso profissional/autônomo sem empresa formal cadastrada, permitir informações do usuário/emissor conforme configuração do sistema.

Não inventar dados.

## IDENTIFICAÇÃO

Exibir:

ORÇAMENTO Nº XXXXX

Data de emissão

Validade

Vendedor/usuário responsável

## CLIENTE

Abaixo das informações do emissor, mostrar os dados do cliente:

* nome/razão social;
* CPF/CNPJ;
* IE, quando cadastrada;
* tipo: PF ou PJ;
* indicador de contribuinte, quando cadastrado;
* endereço;
* número;
* bairro;
* município;
* UF;
* telefone;
* e-mail.

Não mostrar dados que não estejam cadastrados.

## ITENS

Tabela A4 contendo:

* código/SKU;
* descrição;
* NCM, se configurado para exibição;
* quantidade;
* unidade;
* preço unitário;
* desconto;
* subtotal;
* total.

## TOTAIS

Mostrar:

* subtotal;
* descontos;
* acréscimos;
* frete, quando houver;
* total do orçamento.

## CONDIÇÕES

Mostrar:

* forma de pagamento;
* prazo;
* validade;
* observações;
* condições comerciais.

## TRIBUTAÇÃO

Quando houver simulação tributária, mostrar de maneira clara:

"Tributação estimada/simulada"

Nunca apresentar uma tributação estimada como se fosse um documento fiscal autorizado.

Permitir configuração para exibir ou ocultar detalhes fiscais no orçamento.

# 4. CONFIGURAÇÃO DE IMPRESSÃO

Criar configuração para impressão:

* A4;
* margem superior;
* margem inferior;
* margem esquerda;
* margem direita;
* tamanho da fonte;
* tamanho do cabeçalho;
* exibir logotipo;
* exibir dados fiscais;
* exibir observações;
* número de cópias;
* orientação retrato/paisagem.

Preparar estrutura para outras impressoras/formats futuramente.

A impressão deve funcionar pelo navegador utilizando CSS de impressão quando controle direto da impressora não estiver disponível.

Não assumir que o navegador possui acesso direto à impressora.

# 5. CONVERSÃO DE ORÇAMENTO EM VENDA

Criar ação:

"Converter em Venda"

Fluxo:

ORÇAMENTO
↓
Revisão
↓
Confirmação
↓
VENDA

Ao converter:

* copiar cliente;
* copiar itens;
* copiar quantidades;
* copiar preços;
* copiar descontos;
* recalcular tributação;
* recalcular margem;
* verificar estoque;
* criar venda;
* manter vínculo com o orçamento original.

Relacionamento:

Orçamento → Venda

O orçamento original nunca deve ser apagado.

Registrar:

convertedFromQuotationId

# 6. VENDA

A venda é diferente do orçamento.

Ao confirmar uma venda:

* validar cliente;
* validar produtos;
* validar estoque;
* calcular preço;
* calcular custo;
* calcular lucro;
* calcular margem;
* calcular tributação aplicável;
* registrar movimentação de estoque;
* registrar pagamento, quando houver;
* gerar documento comercial;
* preparar emissão fiscal, quando habilitada.

A venda pode posteriormente originar:

* NFC-e;
* NF-e;
* outro documento fiscal compatível com o cenário configurado.

Nunca considerar uma venda automaticamente como NF-e autorizada.

# 7. CLIENTE PF / PJ

O cadastro do cliente deve possuir:

* PF/PJ;
* CPF/CNPJ;
* IE;
* indicador de contribuinte;
* consumidor final;
* UF;
* município;
* endereço;
* regime/informações fiscais quando aplicável.

O tipo do cliente deve participar do contexto tributário.

Não assumir que:

PF = sempre isento

ou:

PJ = sempre contribuinte

Essas condições precisam ser determinadas pelo contexto cadastral e fiscal.

# 8. REVENDEDOR X CONSUMIDOR FINAL

O Motor Fiscal deve diferenciar o destino da operação.

Criar contexto:

customerType:

* PF
* PJ

customerTaxpayerStatus:

* CONTRIBUINTE
* NAO_CONTRIBUINTE
* ISENTO
* NAO_INFORMADO

finalConsumer:

* true
* false
* NAO_DETERMINADO

operationDestination:

* REVENDA
* CONSUMO_PROPRIO
* INDUSTRIALIZACAO
* OUTRO

IMPORTANTE:

Não usar apenas "revendedor" ou "consumidor" para decidir toda a tributação.

O Motor Fiscal deve considerar:

* UF origem;
* UF destino;
* regime da empresa;
* CRT;
* tipo do cliente;
* contribuinte ou não;
* consumidor final;
* NCM;
* CEST;
* CFOP;
* origem da mercadoria;
* CST/CSOSN;
* cClassTrib;
* benefícios;
* reduções;
* substituição tributária;
* DIFAL;
* FCP;
* demais regras aplicáveis;
* data da operação;
* vigência da regra.

# 9. TRIBUTAÇÃO POR ESTADO

Este é um requisito fundamental do KIPSON ERP.

A tributação NÃO pode ficar presa ao estado do desenvolvedor.

Exemplo:

O desenvolvedor está em:

Presidente Prudente - SP

Mas um cliente do KIPSON ERP pode estar em:

Mato Grosso - MT

Nesse caso, a empresa cadastrada no KIPSON ERP deverá possuir sua própria configuração fiscal.

Criar configuração da empresa:

CompanyFiscalProfile:

* companyId
* razaoSocial
* nomeFantasia
* cnpj
* ie
* im
* regimeTributario
* CRT
* UF
* municipio
* codigoMunicipio
* endereco
* ambienteFiscal
* configuracoesFiscais

A UF da empresa deve ser obtida da empresa cadastrada no sistema.

NUNCA utilizar a localização do desenvolvedor como regra fiscal.

# 10. ORIGEM E DESTINO

Todo cálculo de saída deve considerar:

originUF = UF da empresa emissora

destinationUF = UF do cliente

Exemplo:

Empresa:
SP

Cliente:
SP

Resultado:

Operação interna.

Outro exemplo:

Empresa:
SP

Cliente:
MT

Resultado:

Operação interestadual.

Outro:

Empresa:
MT

Cliente:
SP

Resultado:

Operação interestadual com origem MT.

O Motor Fiscal deve ser independente da localização física do desenvolvedor.

# 11. EMPRESA MULTI-UF / MULTIEMPRESA

Preparar arquitetura para que futuramente seja possível possuir:

Empresa A:
SP

Empresa B:
MT

Empresa C:
PR

Cada empresa deve possuir suas próprias:

* configurações fiscais;
* endereço;
* UF;
* regime;
* certificado;
* regras específicas;
* ambiente fiscal;
* parâmetros.

Nunca compartilhar automaticamente a tributação de uma empresa com outra.

# 12. REGRAS DE VIGÊNCIA

Toda regra tributária deve possuir:

validFrom

validTo

source

sourceType

Exemplo:

source:
"SEFAZ-SP"

sourceType:
"LEGISLACAO"

validFrom:
data correspondente

validTo:
null quando vigente

O Motor Fiscal deve selecionar a regra válida para a data da operação.

Não usar regra futura para operação anterior.

Não usar regra vencida para operação atual.

# 13. ATENÇÃO À LEGISLAÇÃO DE SP

O sistema deverá acompanhar regras específicas do Estado de São Paulo, inclusive alterações relacionadas ao RICMS/SP e regimes como substituição tributária.

A referência informada para o desenvolvimento é:

SEFAZ-SP — RICMS — Artigo 313-O a 313-P

URL:
https://legislacao.fazenda.sp.gov.br/Paginas/art313o.aspx

A página oficial atualmente apresenta regras do art. 313-O relacionadas a operações com autopeças e alterações normativas, incluindo referências a atos e vigências. Portanto, NÃO codificar simplesmente uma regra fixa.

Criar estrutura para:

* regra;
* produto/NCM;
* CEST;
* segmento;
* UF origem;
* UF destino;
* operação;
* regime;
* cliente;
* contribuinte;
* consumidor final;
* CFOP;
* vigência;
* legislação;
* fonte;
* observações.

Quando houver alteração legislativa futura, permitir atualizar a regra sem reescrever o Motor Fiscal.

# 14. OUTROS ESTADOS

Embora a primeira configuração do KIPSON ERP seja voltada principalmente para empresas de São Paulo, o sistema deve ser arquitetado desde já para vendas interestaduais.

Não limitar o banco de dados ou o Motor Fiscal a SP.

Criar:

UF_ORIGEM

UF_DESTINO

e permitir regras por combinação.

Exemplo:

SP → SP
SP → MT
SP → PR
SP → BA

E futuramente:

MT → SP
PR → SP
MG → RJ

# 15. NÃO USAR REGRAS GENÉRICAS INSEGURAS

Nunca fazer:

if cliente.estado !== empresa.estado:
aplicar taxa interestadual fixa

Também não fazer:

if cliente.tipo === "PJ":
aplicar determinada tributação

ou:

if cliente.tipo === "PF":
isentar automaticamente

Essas simplificações são proibidas.

O Motor Fiscal deve avaliar o contexto completo.

# 16. ORÇAMENTO E TRIBUTAÇÃO

No orçamento, a tributação pode ser calculada como simulação.

O resultado deve possuir status:

REGRA ENCONTRADA

REGRA PARCIAL

PROJEÇÃO

NÃO CONFIGURADA

NÃO DETERMINADA

DADO INFORMADO PELO XML

DIVERGÊNCIA COM XML

Se faltar informação:

mostrar aviso.

Exemplo:

"Tributação não determinada: informe o indicador de contribuinte do cliente."

Não inventar a alíquota.

# 17. DIFERENÇA ENTRE ORÇAMENTO E VENDA

Criar tabela/modelo independente:

Quotation

e:

Sale

Não reutilizar Sale como se fosse Quotation apenas alterando status.

Relacionamento:

Quotation
↓
Sale
↓
FiscalDocument
↓
NF-e/NFC-e

Mas o orçamento pode existir sem venda.

# 18. ESTOQUE

Orçamento:

NÃO altera estoque.

Venda confirmada:

ALTERA estoque.

NF-e de entrada:

ALTERA estoque conforme fluxo existente.

Ajuste:

ALTERA estoque.

Cancelamento/estorno:

REVERTE a movimentação correspondente.

Garantir idempotência para evitar baixa duplicada.

# 19. PAGAMENTO

Separar:

CommercialDocument

de:

Payment

O orçamento pode futuramente gerar cobrança.

A venda pode registrar pagamento.

O documento fiscal não deve ser confundido com o pagamento.

Preparar arquitetura para:

* PIX;
* dinheiro;
* cartão;
* boleto;
* transferência;
* outros.

Mas não tornar QR Code obrigatório no orçamento.

# 20. AUDITORIA

Registrar:

* criação do orçamento;
* alteração;
* impressão;
* envio;
* aprovação;
* conversão para venda;
* cancelamento;
* usuário responsável;
* data/hora.

Na conversão:

quotationId deve ficar gravado na venda.

# 21. DASHBOARD

Não contar orçamento como venda.

Criar métricas separadas:

Vendas:

* faturamento;
* quantidade;
* ticket médio;
* lucro;
* margem.

Orçamentos:

* quantidade;
* valor total;
* aprovados;
* recusados;
* expirados;
* convertidos;
* taxa de conversão;
* valor médio;
* tempo médio até conversão.

Exemplo:

"R$ 50.000 em orçamentos"

NÃO pode aparecer como:

"R$ 50.000 em vendas"

# 22. RELATÓRIOS

Criar relatórios separados:

RELATÓRIO DE ORÇAMENTOS

* período;
* cliente;
* vendedor;
* status;
* valor;
* data;
* validade;
* convertido ou não.

RELATÓRIO DE VENDAS

* período;
* cliente;
* produtos;
* valor;
* custo;
* lucro;
* margem;
* tributação;
* pagamento.

# 23. TESTES OBRIGATÓRIOS

Criar testes para:

1. Criar orçamento.
2. Editar orçamento.
3. Imprimir orçamento A4.
4. Ajustar margens.
5. Cliente PF.
6. Cliente PJ.
7. Cliente contribuinte.
8. Cliente não contribuinte.
9. Cliente consumidor final.
10. Cliente revendedor.
11. Venda interna SP → SP.
12. Venda SP → MT.
13. Empresa configurada em MT.
14. Empresa configurada em SP.
15. Regra com vigência futura.
16. Regra vencida.
17. Produto com ST.
18. Produto sem regra.
19. Conversão orçamento → venda.
20. Venda baixando estoque.
21. Orçamento NÃO baixando estoque.
22. Orçamento NÃO gerando documento fiscal.
23. Orçamento sem QR Code.
24. Configuração futura de QR Code.
25. Orçamento não contado como venda.
26. Estorno da venda.
27. Auditoria da conversão.

# 24. RESULTADO ESPERADO

Ao final, o KIPSON ERP 1.0 deve possuir uma separação clara:

ORÇAMENTO
→ proposta comercial
→ não baixa estoque
→ não é documento fiscal
→ impressão A4
→ pode futuramente possuir cobrança/PIX
→ pode ser convertido em venda

VENDA
→ operação comercial confirmada
→ baixa estoque
→ calcula custo/lucro/margem
→ calcula tributação
→ pode originar documento fiscal

DOCUMENTO FISCAL
→ etapa fiscal
→ depende da configuração e integração fiscal
→ não deve ser simulada como autorização SEFAZ

E o Motor Fiscal deve calcular de acordo com:

EMPRESA

* UF ORIGEM
* UF DESTINO
* CLIENTE
* PF/PJ
* CONTRIBUINTE
* CONSUMIDOR FINAL
* OPERAÇÃO
* NCM
* CEST
* CFOP
* CST/CSOSN
* ORIGEM
* REGIME
* DATA/VIGÊNCIA
* DEMAIS REGRAS APLICÁVEIS

Preserve todo o sistema existente e faça a implementação incrementalmente.

Antes de alterar código, analise os componentes atuais e identifique quais podem ser reutilizados.

Ao final, apresente:

* arquivos alterados;
* novos modelos/tipos;
* novas regras;
* testes realizados;
* possíveis pendências fiscais;
* possíveis pendências técnicas;
* confirmação de que orçamento não baixa estoque;
* confirmação de que orçamento não é contado como venda.
