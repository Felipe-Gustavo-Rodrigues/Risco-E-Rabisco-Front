// Lógica das páginas de autenticação e recuperação de senha:
// - auth.html (Login, Cadastro com validação em tempo real e aviso de e-mail enviado)
// - confirmar-cadastro.html (Finalização do cadastro via código/token)
// - recuperar-senha.html (Solicitar e-mail de recuperação e exibir confirmação)
// - redefinir-senha.html (Cadastrar nova senha com o token recebido)

const CHAVE_ULTIMO_EMAIL = "risco_rabisco_ultimo_email";

document.addEventListener("DOMContentLoaded", () => {
    const pagina = document.body.dataset.pagina;

    iniciarBotoesMostrarSenha();

    if (pagina === "auth") {
        iniciarPaginaAuth();
    } else if (pagina === "confirmar-cadastro") {
        iniciarPaginaConfirmarCadastro();
    } else if (pagina === "recuperar-senha") {
        iniciarPaginaRecuperarSenha();
    } else if (pagina === "redefinir-senha") {
        iniciarPaginaRedefinirSenha();
    }
});

// Alterna visibilidade do campo de senha entre texto e pontinhos
function iniciarBotoesMostrarSenha() {
    document.querySelectorAll(".btn-mostrar-senha").forEach((botao) => {
        botao.addEventListener("click", () => {
            const input = document.getElementById(botao.dataset.alvo);
            if (!input) return;

            const mostrando = input.type === "text";
            input.type = mostrando ? "password" : "text";
            botao.setAttribute("aria-label", mostrando ? "Mostrar senha" : "Ocultar senha");
        });
    });
}

// Funções auxiliares de validação
function validarFormatoEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function verificarForcaSenha(senha) {
    return {
        tamanho: senha.length >= 8 && senha.length <= 100,
        minuscula: /[a-z]/.test(senha),
        maiuscula: /[A-Z]/.test(senha),
        numero: /\d/.test(senha)
    };
}

function definirErroCampo(inputEl, erroEl, mensagem) {
    if (!inputEl || !erroEl) return;

    if (mensagem) {
        inputEl.classList.add("invalido");
        erroEl.textContent = mensagem;
        erroEl.classList.remove("oculto");
    } else {
        inputEl.classList.remove("invalido");
        erroEl.textContent = "";
        erroEl.classList.add("oculto");
    }
}

// Atualiza visualmente a lista de regras de senha e retorna se a senha é forte
function validarSenhaForteComChecklist(senhaInput, erroEl, elementosRegra) {
    const senha = senhaInput.value;
    const regras = verificarForcaSenha(senha);

    elementosRegra.tamanho.classList.toggle("cumprida", regras.tamanho);
    elementosRegra.minuscula.classList.toggle("cumprida", regras.minuscula);
    elementosRegra.maiuscula.classList.toggle("cumprida", regras.maiuscula);
    elementosRegra.numero.classList.toggle("cumprida", regras.numero);

    const tudoCerto = regras.tamanho && regras.minuscula && regras.maiuscula && regras.numero;

    if (!senha) {
        definirErroCampo(senhaInput, erroEl, "Crie uma senha.");
        return false;
    }
    if (!tudoCerto) {
        definirErroCampo(
            senhaInput,
            erroEl,
            "A senha precisa ter 8+ caracteres com minúscula, maiúscula e número."
        );
        return false;
    }

    definirErroCampo(senhaInput, erroEl, "");
    return true;
}

function mostrarAlertaCaixa(alertaEl, mensagem) {
    if (!alertaEl) return;
    if (!mensagem) {
        alertaEl.textContent = "";
        alertaEl.classList.add("oculto");
        return;
    }
    alertaEl.textContent = mensagem;
    alertaEl.classList.remove("oculto");
}

// ==========================================================================
// PÁGINA AUTH.HTML (LOGIN + CADASTRO + E-MAIL ENVIADO)
// ==========================================================================

function iniciarPaginaAuth() {
    const abasContainer = document.getElementById("auth-abas");
    const abaLogin = document.getElementById("aba-login");
    const abaCadastro = document.getElementById("aba-cadastro");
    const painelLogin = document.getElementById("painel-login");
    const painelCadastro = document.getElementById("painel-cadastro");
    const painelEmailEnviado = document.getElementById("painel-email-enviado");
    const alertaEl = document.getElementById("auth-alerta");

    // Verifica se o usuário foi redirecionado por sessão expirada
    const motivoSaida = sessionStorage.getItem("risco_rabisco_motivo_saida");
    if (motivoSaida) {
        mostrarAlertaCaixa(alertaEl, motivoSaida);
        sessionStorage.removeItem("risco_rabisco_motivo_saida");
    }

    // Preenche o último e-mail usado no login (sem nunca salvar a senha)
    const loginEmailInput = document.getElementById("login-email");
    const ultimoEmail = localStorage.getItem(CHAVE_ULTIMO_EMAIL);
    if (ultimoEmail && loginEmailInput) {
        loginEmailInput.value = ultimoEmail;
    }

    function alternarModo(modo) {
        mostrarAlertaCaixa(alertaEl, "");
        abasContainer.classList.remove("oculto");
        painelEmailEnviado.classList.add("oculto");

        if (modo === "cadastro") {
            abasContainer.dataset.ativo = "cadastro";
            abaLogin.classList.remove("ativa");
            abaLogin.setAttribute("aria-selected", "false");
            abaCadastro.classList.add("ativa");
            abaCadastro.setAttribute("aria-selected", "true");

            painelLogin.classList.add("oculto");
            painelCadastro.classList.remove("oculto");
        } else {
            abasContainer.dataset.ativo = "login";
            abaCadastro.classList.remove("ativa");
            abaCadastro.setAttribute("aria-selected", "false");
            abaLogin.classList.add("ativa");
            abaLogin.setAttribute("aria-selected", "true");

            painelCadastro.classList.add("oculto");
            painelLogin.classList.remove("oculto");
        }
    }

    // Abre a aba conforme parâmetro ?modo=cadastro ou ?modo=login na URL
    const params = new URLSearchParams(window.location.search);
    if (params.get("modo") === "cadastro") {
        alternarModo("cadastro");
    }

    abaLogin.addEventListener("click", () => alternarModo("login"));
    abaCadastro.addEventListener("click", () => alternarModo("cadastro"));

    const btnVoltarLogin = document.getElementById("btn-voltar-login");
    if (btnVoltarLogin) {
        btnVoltarLogin.addEventListener("click", () => alternarModo("login"));
    }

    configurarFormularioLogin(alertaEl);
    configurarFormularioCadastro({
        abasContainer,
        painelCadastro,
        painelEmailEnviado,
        alertaEl
    });
}

function configurarFormularioLogin(alertaEl) {
    const form = document.getElementById("form-login");
    const emailInput = document.getElementById("login-email");
    const senhaInput = document.getElementById("login-senha");
    const erroEmail = document.getElementById("erro-login-email");
    const erroSenha = document.getElementById("erro-login-senha");
    const btnLogin = document.getElementById("btn-login");

    function validarEmailLogin() {
        const valor = emailInput.value.trim();
        if (!valor) {
            definirErroCampo(emailInput, erroEmail, "Informe seu e-mail.");
            return false;
        }
        if (!validarFormatoEmail(valor)) {
            definirErroCampo(emailInput, erroEmail, "Digite um e-mail válido.");
            return false;
        }
        definirErroCampo(emailInput, erroEmail, "");
        return true;
    }

    function validarSenhaLogin() {
        const valor = senhaInput.value;
        if (!valor) {
            definirErroCampo(senhaInput, erroSenha, "Informe sua senha.");
            return false;
        }
        if (valor.length < 8) {
            definirErroCampo(senhaInput, erroSenha, "A senha deve ter pelo menos 8 caracteres.");
            return false;
        }
        definirErroCampo(senhaInput, erroSenha, "");
        return true;
    }

    emailInput.addEventListener("input", validarEmailLogin);
    senhaInput.addEventListener("input", validarSenhaLogin);

    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        mostrarAlertaCaixa(alertaEl, "");

        const emailValido = validarEmailLogin();
        const senhaValida = validarSenhaLogin();
        if (!emailValido || !senhaValida) return;

        const email = emailInput.value.trim();
        const senha = senhaInput.value;

        try {
            UI.definirCarregandoBotao(btnLogin, true, "Entrando...");

            const resposta = await API.post(
                "/api/Acount/login",
                { email, senha },
                { enviarToken: false, redirecionarSeNaoAutorizado: false }
            );

            // Salva apenas o JWT e o e-mail para facilitar o próximo acesso (nunca a senha)
            AUTH.salvarToken(resposta.token);
            localStorage.setItem(CHAVE_ULTIMO_EMAIL, email);

            UI.mostrarAviso("Login realizado com sucesso!", "sucesso", 2000);
            window.location.href = "app.html";
        } catch (erro) {
            mostrarAlertaCaixa(alertaEl, erro.message);
        } finally {
            UI.definirCarregandoBotao(btnLogin, false);
        }
    });
}

function configurarFormularioCadastro({ abasContainer, painelCadastro, painelEmailEnviado, alertaEl }) {
    const form = document.getElementById("form-cadastro");
    const nomeInput = document.getElementById("cadastro-nome");
    const emailInput = document.getElementById("cadastro-email");
    const senhaInput = document.getElementById("cadastro-senha");

    const contadorNome = document.getElementById("contador-nome");
    const erroNome = document.getElementById("erro-cadastro-nome");
    const erroEmail = document.getElementById("erro-cadastro-email");
    const erroSenha = document.getElementById("erro-cadastro-senha");
    const btnCadastro = document.getElementById("btn-cadastro");
    const emailDestinoEl = document.getElementById("email-confirmacao-destino");

    const elementosRegra = {
        tamanho: document.getElementById("regra-tamanho"),
        minuscula: document.getElementById("regra-minuscula"),
        maiuscula: document.getElementById("regra-maiuscula"),
        numero: document.getElementById("regra-numero")
    };

    function validarNome() {
        const valor = nomeInput.value.trim();
        contadorNome.textContent = `${nomeInput.value.length} / 100 caracteres`;

        if (!valor) {
            definirErroCampo(nomeInput, erroNome, "Informe seu nome.");
            return false;
        }
        if (valor.length < 3) {
            definirErroCampo(nomeInput, erroNome, "O nome deve ter pelo menos 3 caracteres.");
            return false;
        }
        if (valor.length > 100) {
            definirErroCampo(nomeInput, erroNome, "O nome pode ter no máximo 100 caracteres.");
            return false;
        }
        definirErroCampo(nomeInput, erroNome, "");
        return true;
    }

    function validarEmailCadastro() {
        const valor = emailInput.value.trim();
        if (!valor) {
            definirErroCampo(emailInput, erroEmail, "Informe seu e-mail.");
            return false;
        }
        if (valor.length < 5 || valor.length > 100 || !validarFormatoEmail(valor)) {
            definirErroCampo(emailInput, erroEmail, "Digite um e-mail válido (ex: nome@dominio.com).");
            return false;
        }
        definirErroCampo(emailInput, erroEmail, "");
        return true;
    }

    function validarSenhaCadastro() {
        return validarSenhaForteComChecklist(senhaInput, erroSenha, elementosRegra);
    }

    // Valida enquanto o usuário digita
    nomeInput.addEventListener("input", validarNome);
    emailInput.addEventListener("input", validarEmailCadastro);
    senhaInput.addEventListener("input", validarSenhaCadastro);

    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        mostrarAlertaCaixa(alertaEl, "");

        const nomeOk = validarNome();
        const emailOk = validarEmailCadastro();
        const senhaOk = validarSenhaCadastro();
        if (!nomeOk || !emailOk || !senhaOk) return;

        const nome = nomeInput.value.trim();
        const email = emailInput.value.trim();
        const senha = senhaInput.value;

        try {
            UI.definirCarregandoBotao(btnCadastro, true, "Enviando...");

            await API.post(
                "/api/Usuarios/iniciar-cadastro",
                { nome, email, senha },
                { enviarToken: false, redirecionarSeNaoAutorizado: false }
            );

            // Salva o e-mail para facilitar o login depois e exibe a tela de confirmação enviada
            localStorage.setItem(CHAVE_ULTIMO_EMAIL, email);
            emailDestinoEl.textContent = email;

            abasContainer.classList.add("oculto");
            painelCadastro.classList.add("oculto");
            painelEmailEnviado.classList.remove("oculto");
            UI.mostrarAviso("E-mail de confirmação enviado!", "sucesso");
        } catch (erro) {
            mostrarAlertaCaixa(alertaEl, erro.message);
        } finally {
            UI.definirCarregandoBotao(btnCadastro, false);
        }
    });
}

// ==========================================================================
// PÁGINA CONFIRMAR-CADASTRO.HTML
// ==========================================================================

function iniciarPaginaConfirmarCadastro() {
    const form = document.getElementById("form-confirmar-cadastro");
    const tokenInput = document.getElementById("confirmar-token");
    const erroToken = document.getElementById("erro-confirmar-token");
    const alertaEl = document.getElementById("confirmar-alerta");
    const btnConfirmar = document.getElementById("btn-confirmar-cadastro");

    // Se vier ?token=... na URL, preenche automaticamente o campo
    const params = new URLSearchParams(window.location.search);
    const tokenUrl = params.get("token");
    if (tokenUrl) {
        tokenInput.value = tokenUrl.trim();
    }

    function validarToken() {
        const valor = tokenInput.value.trim();
        if (!valor) {
            definirErroCampo(tokenInput, erroToken, "Cole o código de confirmação recebido por e-mail.");
            return false;
        }
        definirErroCampo(tokenInput, erroToken, "");
        return true;
    }

    tokenInput.addEventListener("input", validarToken);

    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        mostrarAlertaCaixa(alertaEl, "");

        if (!validarToken()) return;

        const token = tokenInput.value.trim();

        try {
            UI.definirCarregandoBotao(btnConfirmar, true, "Confirmando...");

            const resposta = await API.post(
                `/api/Usuarios/finalizar-cadastro?token=${encodeURIComponent(token)}`,
                null,
                { enviarToken: false, redirecionarSeNaoAutorizado: false }
            );

            if (resposta && resposta.token) {
                AUTH.salvarToken(resposta.token);
            }

            UI.mostrarAviso("Cadastro confirmado! Bem-vindo ao Risco e Rabisco.", "sucesso");
            setTimeout(() => {
                window.location.href = "app.html";
            }, 900);
        } catch (erro) {
            mostrarAlertaCaixa(alertaEl, erro.message);
        } finally {
            UI.definirCarregandoBotao(btnConfirmar, false);
        }
    });
}

// ==========================================================================
// PÁGINA RECUPERAR-SENHA.HTML
// ==========================================================================

function iniciarPaginaRecuperarSenha() {
    const form = document.getElementById("form-recuperar-senha");
    const emailInput = document.getElementById("recuperar-email");
    const erroEmail = document.getElementById("erro-recuperar-email");
    const alertaEl = document.getElementById("recuperar-alerta");
    const btnEnviar = document.getElementById("btn-recuperar-senha");

    const painelSolicitar = document.getElementById("painel-solicitar-recuperacao");
    const painelEnviado = document.getElementById("painel-recuperacao-enviada");
    const destinoEl = document.getElementById("recuperar-email-destino");

    const ultimoEmail = localStorage.getItem(CHAVE_ULTIMO_EMAIL);
    if (ultimoEmail) {
        emailInput.value = ultimoEmail;
    }

    function validarEmail() {
        const valor = emailInput.value.trim();
        if (!valor) {
            definirErroCampo(emailInput, erroEmail, "Informe seu e-mail.");
            return false;
        }
        if (!validarFormatoEmail(valor)) {
            definirErroCampo(emailInput, erroEmail, "Digite um e-mail válido.");
            return false;
        }
        definirErroCampo(emailInput, erroEmail, "");
        return true;
    }

    emailInput.addEventListener("input", validarEmail);

    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        mostrarAlertaCaixa(alertaEl, "");

        if (!validarEmail()) return;

        const email = emailInput.value.trim();

        try {
            UI.definirCarregandoBotao(btnEnviar, true, "Enviando...");

            await API.post(
                "/api/Acount/esqueci-senha",
                { email },
                { enviarToken: false, redirecionarSeNaoAutorizado: false }
            );

            destinoEl.textContent = email;
            painelSolicitar.classList.add("oculto");
            painelEnviado.classList.remove("oculto");
            UI.mostrarAviso("Solicitação processada! Verifique seu e-mail.", "sucesso");
        } catch (erro) {
            mostrarAlertaCaixa(alertaEl, erro.message);
        } finally {
            UI.definirCarregandoBotao(btnEnviar, false);
        }
    });
}

// ==========================================================================
// PÁGINA REDEFINIR-SENHA.HTML
// ==========================================================================

function iniciarPaginaRedefinirSenha() {
    const form = document.getElementById("form-redefinir-senha");
    const emailInput = document.getElementById("redefinir-email");
    const tokenInput = document.getElementById("redefinir-token");
    const novaSenhaInput = document.getElementById("redefinir-nova-senha");
    const confirmarSenhaInput = document.getElementById("redefinir-confirmar-senha");

    const erroEmail = document.getElementById("erro-redefinir-email");
    const erroToken = document.getElementById("erro-redefinir-token");
    const erroNovaSenha = document.getElementById("erro-redefinir-nova-senha");
    const erroConfirmarSenha = document.getElementById("erro-redefinir-confirmar-senha");
    const alertaEl = document.getElementById("redefinir-alerta");
    const btnSalvar = document.getElementById("btn-redefinir-senha");

    const painelForm = document.getElementById("painel-redefinir-form");
    const painelSucesso = document.getElementById("painel-redefinir-sucesso");

    const elementosRegra = {
        tamanho: document.getElementById("redefinir-regra-tamanho"),
        minuscula: document.getElementById("redefinir-regra-minuscula"),
        maiuscula: document.getElementById("redefinir-regra-maiuscula"),
        numero: document.getElementById("redefinir-regra-numero")
    };

    // Lê ?token=...&email=... do link enviado pelo backend no e-mail
    const params = new URLSearchParams(window.location.search);
    const tokenUrl = params.get("token");
    const emailUrl = params.get("email");

    if (tokenUrl) tokenInput.value = tokenUrl.trim();
    if (emailUrl) emailInput.value = emailUrl.trim();

    function validarEmail() {
        const valor = emailInput.value.trim();
        if (!valor) {
            definirErroCampo(emailInput, erroEmail, "Informe seu e-mail.");
            return false;
        }
        if (!validarFormatoEmail(valor)) {
            definirErroCampo(emailInput, erroEmail, "Digite um e-mail válido.");
            return false;
        }
        definirErroCampo(emailInput, erroEmail, "");
        return true;
    }

    function validarToken() {
        const valor = tokenInput.value.trim();
        if (!valor) {
            definirErroCampo(tokenInput, erroToken, "Informe o token de recuperação.");
            return false;
        }
        definirErroCampo(tokenInput, erroToken, "");
        return true;
    }

    function validarNovaSenha() {
        const ok = validarSenhaForteComChecklist(novaSenhaInput, erroNovaSenha, elementosRegra);
        if (confirmarSenhaInput.value) {
            validarConfirmarSenha();
        }
        return ok;
    }

    function validarConfirmarSenha() {
        const valor = confirmarSenhaInput.value;
        if (!valor) {
            definirErroCampo(confirmarSenhaInput, erroConfirmarSenha, "Repita a nova senha.");
            return false;
        }
        if (valor !== novaSenhaInput.value) {
            definirErroCampo(confirmarSenhaInput, erroConfirmarSenha, "As senhas não coincidem.");
            return false;
        }
        definirErroCampo(confirmarSenhaInput, erroConfirmarSenha, "");
        return true;
    }

    emailInput.addEventListener("input", validarEmail);
    tokenInput.addEventListener("input", validarToken);
    novaSenhaInput.addEventListener("input", validarNovaSenha);
    confirmarSenhaInput.addEventListener("input", validarConfirmarSenha);

    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        mostrarAlertaCaixa(alertaEl, "");

        const emailOk = validarEmail();
        const tokenOk = validarToken();
        const novaSenhaOk = validarNovaSenha();
        const confirmarOk = validarConfirmarSenha();

        if (!emailOk || !tokenOk || !novaSenhaOk || !confirmarOk) return;

        try {
            UI.definirCarregandoBotao(btnSalvar, true, "Salvando...");

            await API.post(
                "/api/Acount/redefinir-senha",
                {
                    email: emailInput.value.trim(),
                    token: tokenInput.value.trim(),
                    novaSenha: novaSenhaInput.value
                },
                { enviarToken: false, redirecionarSeNaoAutorizado: false }
            );

            localStorage.setItem(CHAVE_ULTIMO_EMAIL, emailInput.value.trim());
            painelForm.classList.add("oculto");
            painelSucesso.classList.remove("oculto");
            UI.mostrarAviso("Senha redefinida com sucesso!", "sucesso");
        } catch (erro) {
            mostrarAlertaCaixa(alertaEl, erro.message);
        } finally {
            UI.definirCarregandoBotao(btnSalvar, false);
        }
    });
}
