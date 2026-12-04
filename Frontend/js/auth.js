// Gerenciamento de autenticação, leitura do JWT e proteção das páginas internas.
// Requer que api.js (com CHAVE_TOKEN_STORAGE) tenha sido carregado antes.

const AUTH = (() => {
    const CHAVE_MOTIVO_SAIDA = "risco_rabisco_motivo_saida";

    // Decodifica uma parte em Base64Url para texto UTF-8 (preserva acentos)
    function decodificarBase64Url(parte) {
        const base64 = parte.replace(/-/g, "+").replace(/_/g, "/");
        const preenchido = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
        const binario = atob(preenchido);
        const bytes = Uint8Array.from(binario, (caractere) => caractere.charCodeAt(0));
        return new TextDecoder("utf-8").decode(bytes);
    }

    function obterToken() {
        return localStorage.getItem(CHAVE_TOKEN_STORAGE);
    }

    function salvarToken(token) {
        if (typeof token === "string" && token.trim() !== "") {
            localStorage.setItem(CHAVE_TOKEN_STORAGE, token);
        }
    }

    function removerToken() {
        localStorage.removeItem(CHAVE_TOKEN_STORAGE);
    }

    // Extrai o payload (segunda parte) do JWT: header.payload.signature
    function decodificarToken(token = obterToken()) {
        if (!token || typeof token !== "string") {
            return null;
        }

        const partes = token.split(".");
        if (partes.length !== 3) {
            return null;
        }

        try {
            const json = decodificarBase64Url(partes[1]);
            return JSON.parse(json);
        } catch {
            return null;
        }
    }

    // Confere se o token tem estrutura válida e ainda não passou do horário "exp"
    function tokenEstaValido(token = obterToken()) {
        const payload = decodificarToken(token);
        if (!payload || typeof payload.exp !== "number") {
            return false;
        }

        // O campo "exp" do JWT vem em segundos; Date.now() está em milissegundos
        const expiraEmMs = payload.exp * 1000;
        return Date.now() < expiraEmMs;
    }

    // Devolve os dados do usuário logado extraídos do JWT (ou null se inválido/expirado)
    function obterUsuarioLogado() {
        const token = obterToken();
        if (!tokenEstaValido(token)) {
            return null;
        }

        const payload = decodificarToken(token);
        if (!payload) {
            return null;
        }

        const idBruto =
            payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] ??
            payload.nameid ??
            payload.sub;

        const email =
            payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"] ??
            payload.email ??
            "";

        const nome =
            payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] ??
            payload.unique_name ??
            payload.name ??
            "";

        const id = Number(idBruto);
        if (!Number.isFinite(id) || id <= 0) {
            return null;
        }

        return {
            id,
            nome,
            email,
            ehAdmin: id === 1,
            expiraEm: new Date(payload.exp * 1000)
        };
    }

    function redirecionarParaLogin(mensagem) {
        removerToken();
        if (mensagem) {
            sessionStorage.setItem(CHAVE_MOTIVO_SAIDA, mensagem);
        }
        window.location.href = "auth.html?modo=login";
    }

    // Protege páginas internas: se não houver token válido, redireciona para o login
    function exigirAutenticacao() {
        const token = obterToken();
        if (!token) {
            redirecionarParaLogin("Faça login para acessar o sistema.");
            return null;
        }

        const usuario = obterUsuarioLogado();
        if (!usuario) {
            redirecionarParaLogin("Sua sessão terminou. Faça login novamente.");
            return null;
        }

        return usuario;
    }

    // Verifica novamente se o token expirou quando o usuário volta para a aba do navegador
    function monitorarSessao() {
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible" && !obterUsuarioLogado()) {
                redirecionarParaLogin("Sua sessão terminou. Faça login novamente.");
            }
        });
    }

    // Encerra a sessão manualmente (botão Sair)
    function sair() {
        removerToken();
        sessionStorage.setItem(CHAVE_MOTIVO_SAIDA, "Você saiu da sua conta.");
        window.location.href = "auth.html?modo=login";
    }

    return {
        obterToken,
        salvarToken,
        removerToken,
        decodificarToken,
        tokenEstaValido,
        obterUsuarioLogado,
        exigirAutenticacao,
        monitorarSessao,
        sair
    };
})();
