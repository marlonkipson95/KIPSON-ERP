<div align="center">

# 🚀 KIPSON ERP 1.0
### *Gestão Comercial, PDV Inteligente e Motor Fiscal da Reforma Tributária (2026–2033)*

[![Status](https://img.shields.io/badge/Status-Em%20Produção-00C853?style=for-the-badge)](https://kipson-erp.vercel.app)
[![Vercel Deployment](https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://kipson-erp.vercel.app)
[![React](https://img.shields.io/badge/React%2019-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon%20Serverless-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://neon.tech)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)

<br/>

### 🌐 **Acesse a Aplicação em Produção:**
## 🔗 [**https://kipson-erp.vercel.app**](https://kipson-erp.vercel.app)

</div>

---

## 📌 Sumário

- [Visão Geral](#-visão-geral)
- [Diferenciais Exclusivos](#-diferenciais-exclusivos)
- [Módulos do Sistema](#-módulos-do-sistema)
  - [1. Dashboard Executivo & Métricas em Tempo Real](#1-dashboard-executivo--métricas-em-tempo-real)
  - [2. PDV & Gestão de Vendas](#2-pdv--gestão-de-vendas)
  - [3. Controle de Estoque, Catálogo e Movimentações](#3-controle-de-estoque-catálogo-e-movimentações)
  - [4. Motor Fiscal & Reforma Tributária 2026–2033](#4-motor-fiscal--reforma-tributária-20262033)
  - [5. Gestão de NF-e & Importador XML Inteligente](#5-gestão-de-nf-e--importador-xml-inteligente)
  - [6. Orçamentos e Pedidos Comerciais](#6-orçamentos-e-pedidos-comerciais)
  - [7. Clientes e Fornecedores com Consulta CNPJ](#7-clientes-e-fornecedores-com-consulta-cnpj)
  - [8. Relatórios Gerenciais & Curva ABC](#8-relatórios-gerenciais--curva-abc)
  - [9. Segurança, Multi-usuários e Autenticação](#9-segurança-multi-usuários-e-autenticação)
- [Stack Tecnológica](#-stack-tecnológica)
- [Arquitetura & Persistência de Dados](#-arquitetura--persistência-de-dados)
- [Como Rodar Localmente](#-como-rodar-localmente)
- [Variáveis de Ambiente](#-variáveis-de-ambiente)
- [Estrutura do Repositório](#-estrutura-do-repositório)
- [Deploy na Vercel](#-deploy-na-vercel)
- [Autor & Licença](#-autor--licença)

---

## 📖 Visão Geral

O **KIPSON ERP** é uma plataforma moderna e completa de gestão empresarial (Enterprise Resource Planning), projetada para atender micro, pequenas e médias empresas com máxima velocidade, interface fluida e conformidade fiscal de ponta.

Desenvolvido com o ecossistema mais moderno de desenvolvimento web (**React 19**, **TypeScript**, **Vite**, **Tailwind CSS 4** e **PostgreSQL Neon Serverless**), o KIPSON ERP se destaca por ser um dos pioneiros no suporte nativo à **Reforma Tributária Brasileira (Emenda Constitucional nº 132/2023)**, implementando cálculo em tempo real de **CBS** (federal), **IBS** (estadual/municipal) e a transição gradual programada para os anos de **2026 a 2033**.

---

## ⚡ Diferenciais Exclusivos

- 🛡️ **Pioneirismo na Reforma Tributária**: Motor de cálculo fiscal temporal com simulação automática da transição PIS/COFINS/ICMS/ISS para CBS e IBS ano a ano (2026 a 2033).
- 🏷️ **Simulador de Precificação "Por Dentro"**: Formação de preço de venda automática baseada em custos brutos, deduções tributárias na entrada, alíquotas vigentes e margem líquida desejada.
- 📥 **Importador XML de NF-e em Lote**: Reconhecimento automático de emitentes, produtos, conversão de unidades, NCM, alíquotas e atualização instantânea de estoque.
- 💳 **Checkout PDV com PIX Dinâmico**: Geração instantânea de payload EMV e QR Code PIX com confirmação rápida de recebimento.
- ☁️ **Sincronização em Nuvem Híbrida**: Alta performance com cache local reativo aliado à persistência multitenant isolada em banco de dados **PostgreSQL Neon Serverless**.
- 🧾 **Emissão de Recibo / Cupom Fiscal**: Geração visual do comprovante de venda detalhado com cálculo de transparência tributária (Lei 12.741/12 - IBPT).

---

## 🧩 Módulos do Sistema

### 1. Dashboard Executivo & Métricas em Tempo Real
- Gráficos interativos com evolução diária e mensal de faturamento.
- Indicadores de Faturamento Bruto, Lucro Estimado, Ticket Médio e Quantidade de Vendas.
- Alertas de estoque crítico e produtos com baixo giro.
- Resumo da carga tributária consolidada do período.

### 2. PDV & Gestão de Vendas
- Ponto de Venda ágil com busca instantânea por código de barras, SKU ou descrição.
- Múltiplas formas de pagamento: **Dinheiro**, **PIX (QR Code dinâmico)**, **Cartão de Crédito**, **Cartão de Débito**, **Boleto** e **Venda a Prazo**.
- Cálculo automático de troco e conferência de recebimentos.
- Emissão e impressão de comprovante / recibo fiscal não-fiscal com transparência de impostos.

### 3. Controle de Estoque, Catálogo e Movimentações
- Cadastro completo de produtos com SKU, código de barras (EAN-13), unidade de medida e NCM.
- Hierarquia por Categorias/Grupos e Marcas.
- Controle de estoque mínimo, estoque de segurança e ponto de ressuprimento.
- Rastreamento completo de entradas, saídas, baixas manuais e devoluções (Kardex).

### 4. Motor Fiscal & Reforma Tributária 2026–2033
- **Linha do Tempo Interativa**: Acompanhamento visual da transição tributária brasileira até 2033.
- **Motor CBS & IBS**: Alíquotas federais, estaduais e municipais parametrizáveis por UF.
- **Regras Fiscais Avançadas**: Tratamento de benefícios, isenções, alíquotas reduzidas (ex: cesta básica, saúde, educação) e regimes tributários (Simples Nacional, Lucro Presumido, Lucro Real).
- **Certificado Digital A1**: Módulo de configuração e gestão de certificado digital `.pfx` para emissões fiscais seguras.

### 5. Gestão de NF-e & Importador XML Inteligente
- Importador arrastar-e-soltar de arquivos XML de Notas Fiscais Eletrônicas (modelo 55/65).
- **Gestão de Pendências**: Consulta e reabertura de notas fiscais com status *Pendente de Entrada* para conferência antes do lançamento.
- Desmembramento de itens, extração de dados do fornecedor e conferência de impostos destacados (ICMS, PIS, COFINS, IPI, CBS, IBS).
- **Entrada Direta e Precificação Automática**: Conversão instantânea das mercadorias da NF-e para produtos físicos com aplicação da margem alvo e projeção da Reforma Tributária.
- **Cancelamento de Cadastro & Estorno do Estoque**: Permite estornar notas fiscais já cadastradas, debitando automaticamente os itens do estoque físico, gerando movimentação de saída e sincronizando as alterações diretamente no **PostgreSQL Neon**.
- DANFE simplificada em tela e download do arquivo XML original.

### 6. Orçamentos e Pedidos Comerciais
- Elaboração de orçamentos detalhados com validade configurável.
- Cálculo de descontos, acréscimos e frete.
- Exportação e impressão padronizada de propostas comerciais para envio a clientes.
- Conversão direta de Orçamento em Venda aprovada em 1 clique.

### 7. Clientes e Fornecedores com Consulta CNPJ
- Cadastro corporativo com integração e preenchimento automático via API de CNPJ (Receita Federal).
- Controle de limites de crédito, histórico financeiro e registro de compras de cada cliente.
- Gestão de fornecedores com rastreio de pedidos e prazos de entrega.

### 8. Relatórios Gerenciais & Curva ABC
- Relatório de produtos parados (estoque ocioso e capital imobilizado).
- Histórico de movimentações detalhado por operador e data.
- Relatório de lucratividade por produto e por categoria.

### 9. Segurança, Multi-usuários e Autenticação
- Autenticação corporativa com **Firebase Authentication**.
- Suporte a verificação de e-mail e recuperação de senha.
- Controle de perfil de acesso por operador/administrador.
- Isolamento estrito de dados por conta de usuário no banco de dados.

### 10. Banco de Dados PostgreSQL Neon Console Integrado
- Comunicação direta com a base **Neon Serverless** no projeto `rough-glade-90760159` (Database: `neondb`).
- Persistência permanente na nuvem para Produtos, Clientes, Movimentações e Documentos NF-e (`nfe_documents`).
- Suporte total a operações atômicas de inserção (`POST /api/...`), atualização e remoção (`DELETE /api/...`).
- Endpoint de monitoramento em tempo real: `GET /api/db/status` com latência de conexão, tabelas ativas e contagem de registros.

---

## 🛠 Stack Tecnológica

| Camada | Tecnologias Utilizadas |
|---|---|
| **Frontend** | [React 19](https://react.dev), [TypeScript](https://www.typescriptlang.org), [Vite 6](https://vitejs.dev) |
| **Estilização** | [Tailwind CSS 4](https://tailwindcss.com), [Lucide React Icons](https://lucide.dev), [Motion](https://motion.dev) |
| **Gráficos** | [Recharts](https://recharts.org) |
| **Backend & APIs** | [Express 4](https://expressjs.com), [Node.js](https://nodejs.org), Vercel Serverless Functions |
| **Banco de Dados** | [PostgreSQL Neon Serverless](https://neon.tech) via `@neondatabase/serverless` |
| **Autenticação** | [Firebase Authentication](https://firebase.google.com) |
| **Utilitários Fiscais** | Motor proprietário de tributos (CBS/IBS/IBPT), Gerador de QR Code PIX (EMVCo) |
| **Hospedagem & CI/CD** | [Vercel](https://vercel.com) |

---

## 🏗 Arquitetura & Persistência de Dados

```mermaid
graph TD
    User([Usuário / Navegador]) -->|HTTPS| Vercel[Vercel Edge / CDN]
    Vercel -->|SPA| ReactApp[React 19 + TypeScript SPA]
    Vercel -->|API REST| Serverless[Vercel Serverless API / Express]
    
    ReactApp -->|Auth / Tokens| Firebase[Firebase Authentication]
    ReactApp -->|Leitura / Gravação| Serverless
    
    Serverless -->|Pool Conexões SSL| NeonDB[(PostgreSQL Neon Database)]
    
    subgraph Módulos Locais
        ReactApp --> StorageService[Storage Service & Local Cache]
        ReactApp --> TaxEngine[Motor Tributário CBS / IBS]
        ReactApp --> PixEngine[Gerador de Carga PIX EMV]
    end
```

---

## 💻 Como Rodar Localmente

### Pré-requisitos
- **Node.js**: Versão 18 ou superior instalada ([download](https://nodejs.org/))
- **Git**: Para clonar o repositório ([download](https://git-scm.com/))
- **Conta Neon / PostgreSQL**: Para banco de dados (opcional para testes com dados em memória/mock)
- **Projeto Firebase**: Para autenticação com e-mail/senha

### 1. Clonar o Repositório
```bash
git clone https://github.com/marlonkipson95/KIPSON-ERP.git
cd KIPSON-ERP
```

### 2. Instalar as Dependências
```bash
npm install
```

### 3. Configurar as Variáveis de Ambiente
Crie um arquivo `.env` na raiz do projeto baseado no `.env.example`:
```bash
cp .env.example .env
```

Preencha as variáveis com suas credenciais:
```env
# Banco de Dados PostgreSQL Neon (utilizado pelo backend/API)
DATABASE_URL="postgresql://usuario:senha@ep-exemplo.us-east-1.aws.neon.tech/neondb?sslmode=require"

# Firebase Authentication (Frontend)
VITE_FIREBASE_API_KEY="sua-api-key"
VITE_FIREBASE_AUTH_DOMAIN="seu-app.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="seu-app"
VITE_FIREBASE_STORAGE_BUCKET="seu-app.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="seu-sender-id"
VITE_FIREBASE_APP_ID="seu-app-id"

# Chave Pix Padrão (Opcional)
VITE_DEFAULT_PIX_KEY="00.000.000/0001-00"
```

### 4. Executar em Modo de Desenvolvimento
```bash
npm run dev
```
Acesse `http://localhost:3000` no seu navegador.

### 5. Compilar para Produção (Build)
```bash
npm run build
```

---

## 📁 Estrutura do Repositório

```text
kipson-erp/
├── api/                   # Serverless Functions (Vercel API handlers)
│   └── index.ts           # Roteamento Express no ambiente serverless
├── public/                # Ativos públicos e ícones
├── server/                # Configuração do backend Express e rotas de dados
│   ├── db/                # Conexão e queries com Neon PostgreSQL
│   └── routes/            # Endpoints REST (produtos, vendas, clientes, etc.)
├── src/
│   ├── components/        # Componentes visuais dos módulos do ERP
│   │   ├── AuthScreen.tsx            # Tela de Login e Cadastro com Firebase
│   │   ├── DashboardView.tsx         # Dashboard analítico e gráficos
│   │   ├── SalesManager.tsx          # PDV e Frente de Caixa
│   │   ├── StockManager.tsx          # Gestão de Estoque e Catálogo
│   │   ├── OrderQuoteBuilder.tsx     # Emissor de Orçamentos Comerciais
│   │   ├── PricingSimulator.tsx      # Simulador de Formação de Preço
│   │   ├── TaxTimelineView.tsx       # Linha do Tempo da Reforma Tributária
│   │   ├── TaxReformGuide.tsx        # Guia Prático da Reforma
│   │   ├── FiscalRulesManager.tsx    # Regras e Alíquotas por Estado
│   │   ├── NfeManager.tsx            # Gerenciador de NF-e
│   │   ├── NfeXmlImporter.tsx        # Importador inteligente de XML
│   │   ├── CustomersManager.tsx      # Gestão de Clientes e busca de CNPJ
│   │   ├── SuppliersManager.tsx      # Gestão de Fornecedores
│   │   ├── ReportsManager.tsx        # Relatórios de Vendas, Estoque e Giro
│   │   └── CertificateConfigModal.tsx# Configuração de Certificado Digital
│   ├── context/           # Contextos React (Autenticação, Sessão)
│   ├── data/              # Dados iniciais e parâmetros fiscais
│   ├── services/          # Serviços de API, persistência e storage
│   ├── utils/             # Motores de cálculo (tributos, PIX, IBPT, etc.)
│   ├── App.tsx            # Componente raiz e orquestrador de navegação
│   ├── index.css          # Design system e tokens Tailwind
│   └── main.tsx           # Entrypoint da aplicação React
├── server.ts              # Servidor local Node/Express para desenvolvimento
├── vercel.json            # Configuração de rewrites e deployment na Vercel
├── vite.config.ts         # Configurações do empacotador Vite
└── package.json           # Dependências e scripts do projeto
```

---

## 🚀 Deploy na Vercel

O projeto já está configurado para implantação contínua na **Vercel**:

1. Faça o fork ou envie este repositório para o seu GitHub.
2. Acesse [vercel.com](https://vercel.com) e importe o repositório `KIPSON-ERP`.
3. Configure as **Environment Variables** no painel da Vercel (`DATABASE_URL` e as variáveis `VITE_FIREBASE_*`).
4. Clique em **Deploy**. A Vercel detectará automaticamente o Vite e as rotas em `api/`.
5. O sistema estará online instantaneamente!

> 🌐 **URL de Produção**: [https://kipson-erp.vercel.app](https://kipson-erp.vercel.app)

---

## 👤 Autor

**Marlon Kipson**  
- GitHub: [@marlonkipson95](https://github.com/marlonkipson95)  
- Sistema em Produção: [kipson-erp.vercel.app](https://kipson-erp.vercel.app)

---

## 📄 Licença

Este projeto está sob a licença [Apache License 2.0](LICENSE). Sinta-se livre para usar, estudar e aprimorar.
