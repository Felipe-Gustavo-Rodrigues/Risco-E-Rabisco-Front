
# Risco e Rabisco — Front-end

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" />
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" />
  <img src="https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" />
  <img src="https://img.shields.io/badge/Deploy-Vercel-black?style=for-the-badge&logo=vercel" />
</p>

<p align="center">
  <strong>Organize suas tarefas, simplifique sua rotina.</strong>
</p>

---

## Sobre o Projeto

O **Risco e Rabisco** é uma aplicação web de gerenciamento de tarefas pessoais, desenvolvida como Projeto Final de Conclusão de Curso do SENAI.

Este repositório contém o Front-end da aplicação, responsável pela interface de interação com os usuários, organização visual das tarefas e comunicação com a API do sistema.

A aplicação oferece uma experiência simples e intuitiva, permitindo que cada usuário organize suas atividades e acompanhe suas tarefas por meio de categorias personalizadas.

## Objetivo

Oferecer uma interface acessível e responsiva que facilite o gerenciamento de atividades pessoais, permitindo que os usuários organizem suas tarefas de maneira prática e visual.

## Funcionalidades

- **Autenticação:** telas de cadastro, confirmação de conta e login.
- **Recuperação de senha:** interface para solicitação e redefinição de senha.
- **Gerenciamento de tarefas:** criação, edição, pesquisa e exclusão de tarefas.
- **Filtros:** visualização de todas as tarefas, pendentes e concluídas.
- **Categorias personalizadas:** organização das tarefas por categorias criadas pelo usuário.
- **Grupos visuais:** criação automática de grupos no Front-end para organizar as tarefas por categoria.
- **Perfil:** interface para edição das informações permitidas do usuário.
- **Painel administrativo:** interface para gerenciamento de usuários pelo administrador.

## Tecnologias Utilizadas

| Tecnologia | Finalidade |
|---|---|
| HTML5 | Estrutura das páginas |
| CSS3 | Estilização e responsividade |
| JavaScript ES6+ | Interatividade e lógica da aplicação |
| Fetch API | Comunicação com o Back-end |
| Vercel | Hospedagem da aplicação |

## Interface da Aplicação

Adicione capturas de tela reais para apresentar as principais funcionalidades.

### Página Inicial
<img width="1590" height="732" alt="image" src="https://github.com/user-attachments/assets/61802f01-c17f-4538-bda3-c363918d9aad" />

### Login e Cadastro
<img width="1586" height="791" alt="image" src="https://github.com/user-attachments/assets/c69a05b1-0187-42e0-9ab0-30c091797fb7" />

### Painel de Tarefas
<img width="1587" height="790" alt="image" src="https://github.com/user-attachments/assets/bd1dad77-87ae-4fb6-8466-e9387ff9c4d4" />

### Organização por Categorias
<img width="1586" height="791" alt="image" src="https://github.com/user-attachments/assets/e5c26c69-5b23-4984-8da8-d3f5f459d1a4" />

### Painel Administrativo
<img width="1583" height="775" alt="image" src="https://github.com/user-attachments/assets/2e0cb8eb-2bfb-4c4c-abed-ae0aeefe5f96" />

## Integração com o Back-end

O Front-end se comunica com uma API REST desenvolvida em ASP.NET Core 8.0.

As requisições são realizadas utilizando a Fetch API, permitindo operações de autenticação, gerenciamento de tarefas, categorias e usuários.

**API em produção:**

https://risco-rabisco-backend.onrender.com

**Swagger:**

https://risco-rabisco-backend.onrender.com/swagger

A URL utilizada para comunicação com a API é configurada no arquivo:

`js/config.js`

Por meio da variável `API_BASE_URL`, é possível definir o endereço da API conforme o ambiente de execução.

## Deploy

**Aplicação em produção:**

https://riscoerabisco.vercel.app

**Repositório Back-end:**

https://github.com/Felipe-Gustavo-Rodrigues/Risco-Rabisco-Backend

## Executando Localmente

### Pré-requisitos

- Navegador web moderno.
- Visual Studio Code ou editor de sua preferência.
- Live Server ou outro servidor HTTP local.
- API do Risco e Rabisco em execução.

### 1. Clonar o repositório

```bash
git clone URL_DO_REPOSITORIO_FRONTEND
```

### 2. Acessar o projeto

```bash
cd Risco-E-Rabisco-Front/Frontend
```

### 3. Configurar a API

Abra o arquivo:

`js/config.js`

Configure a variável `API_BASE_URL` com o endereço local da API.

Exemplo:

```javascript
API_BASE_URL = "http://localhost:PORTA";
```

Substitua `PORTA` pela porta em que a API estiver executando.

### 4. Executar a aplicação

Abra o projeto no Visual Studio Code e utilize a extensão Live Server para iniciar a aplicação.

Depois, acesse o endereço disponibilizado pelo servidor local no navegador.

## Estrutura do Projeto

```text
Risco-E-Rabisco-Front/
│
├── Frontend/
│   ├── css/
│   │   ├── app.css
│   │   ├── auth.css
│   │   ├── global.css
│   │   └── home.css
│   │
│   ├── js/
│   │   ├── admin.js
│   │   ├── api.js
│   │   ├── app.js
│   │   ├── auth-pages.js
│   │   ├── auth.js
│   │   ├── config.js
│   │   ├── grupos.js
│   │   ├── home.js
│   │   ├── perfil.js
│   │   ├── tarefas.js
│   │   └── ui.js
│   │
│   ├── app.html
│   ├── auth.html
│   ├── confirmar-cadastro.html
│   ├── index.html
│   ├── recuperar-senha.html
│   └── redefinir-senha.html
│
├── README.md
└── vercel.json
```

## Desenvolvedores

**Projeto:** Risco e Rabisco  
**Instituição:** SENAI  
**Equipe:** Paulo, Caio e Felipe

---

<p align="center">
  Desenvolvido como Projeto Final de Conclusão de Curso.
</p>
