// Centraliza toda a comunicação HTTP com o backend usando a Fetch API.
// Requer que CONFIG (js/config.js) tenha sido carregado antes.

const CHAVE_TOKEN_STORAGE = "risco_rabisco_token";

// Extrai uma mensagem amigável das diferentes respostas de erro do ASP.NET Core
function extrairMensagemErro(dados, status) {
    if (dados && typeof dados === "object") {
        if (typeof dados.mensagem === "string" && dados.mensagem.trim() !== "") {
            return dados.mensagem;
        }

        // Erros de validação padrão do ASP.NET Core (objeto "errors")
        if (dados.errors && typeof dados.errors === "object") {
            const campos = Object.values(dados.errors);
            if (campos.length > 0 && Array.isArray(campos[0]) && campos[0].length > 0) {
                return campos[0][0];
            }
        }

        if (typeof dados.title === "string" && dados.title.trim() !== "") {
            return dados.title;
        }
    }

    if (typeof dados === "string" && dados.trim() !== "") {
        return dados;
    }

    if (status === 401) {
        return "Sua sessão expirou. Faça login novamente.";
    }
    if (status === 403) {
        return "Você não tem permissão para realizar esta ação.";
    }
    if (status === 404) {
        return "O recurso solicitado não foi encontrado.";
    }
    if (status >= 500) {
        return "Ocorreu um erro no servidor. Tente novamente em instantes.";
    }

    return "Não foi possível concluir a solicitação.";
}

// Lê o corpo da resposta HTTP com segurança (JSON, texto ou vazio como 204 No Content)
async function lerCorpoResposta(resposta) {
    if (resposta.status === 204) {
        return null;
    }

    const tipoConteudo = resposta.headers.get("content-type") || "";
    const texto = await resposta.text();

    if (!texto) {
        return null;
    }

    if (tipoConteudo.includes("application/json")) {
        try {
            return JSON.parse(texto);
        } catch {
            return texto;
        }
    }

    return texto;
}

// Função principal reutilizável para chamadas à API
async function apiRequisitar(caminho, opcoes = {}) {
    const {
        metodo = "GET",
        dados = null,
        enviarToken = true,
        redirecionarSeNaoAutorizado = true
    } = opcoes;

    const url = `${CONFIG.API_BASE_URL}${caminho}`;
    const cabecalhos = {
        Accept: "application/json"
    };

    if (dados !== null) {
        cabecalhos["Content-Type"] = "application/json";
    }

    if (enviarToken) {
        const token = localStorage.getItem(CHAVE_TOKEN_STORAGE);
        if (token) {
            cabecalhos["Authorization"] = `Bearer ${token}`;
        }
    }

    let resposta;
    try {
        resposta = await fetch(url, {
            method: metodo,
            headers: cabecalhos,
            body: dados !== null ? JSON.stringify(dados) : undefined
        });
    } catch {
        // Ocorre quando a internet cai ou o servidor não está respondendo
        const erroConexao = new Error("Não foi possível conectar ao servidor. Verifique se o backend está em execução.");
        erroConexao.status = 0;
        throw erroConexao;
    }

    const corpo = await lerCorpoResposta(resposta);

    if (!resposta.ok) {
        // Se recebeu 401 em área protegida, limpa o token e redireciona para o login
        if (resposta.status === 401 && redirecionarSeNaoAutorizado) {
            localStorage.removeItem(CHAVE_TOKEN_STORAGE);
            sessionStorage.setItem("risco_rabisco_motivo_saida", "Sua sessão terminou. Faça login novamente.");
            window.location.href = "auth.html";
        }

        const mensagem = extrairMensagemErro(corpo, resposta.status);
        const erroApi = new Error(mensagem);
        erroApi.status = resposta.status;
        erroApi.dados = corpo;
        throw erroApi;
    }

    return corpo;
}

// Atalhos simples para cada verbo HTTP usado no projeto
const API = {
    get: (caminho, opcoes = {}) => apiRequisitar(caminho, { ...opcoes, metodo: "GET" }),
    post: (caminho, dados, opcoes = {}) => apiRequisitar(caminho, { ...opcoes, metodo: "POST", dados }),
    put: (caminho, dados, opcoes = {}) => apiRequisitar(caminho, { ...opcoes, metodo: "PUT", dados }),
    patch: (caminho, dados, opcoes = {}) => apiRequisitar(caminho, { ...opcoes, metodo: "PATCH", dados }),
    delete: (caminho, opcoes = {}) => apiRequisitar(caminho, { ...opcoes, metodo: "DELETE" })
};
