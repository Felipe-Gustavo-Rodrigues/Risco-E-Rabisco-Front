// Painel de Administração (Etapa 12 — exclusivo para o usuário administrador ID 1):
// - Lista usuários cadastrados (GET /api/Usuarios)
// - Edita somente o nome de um usuário (PUT /api/Usuarios/{id})
// - Altera a senha de um usuário (POST /api/Acount/trocar-senha/{id})
// - Exclui usuário após confirmação informando que suas tarefas também serão excluídas (DELETE /api/Usuarios/{id})

const ADMIN = (() => {
    let usuarios = [];
    let termoBusca = "";
    let usuarioSelecionado = null;

    function iniciar() {
        const usuarioAtual = APP.obterUsuarioAtual();
        if (!usuarioAtual || !usuarioAtual.ehAdmin) return;

        configurarBuscaEAtualizacao();
        configurarModalEditarUsuario();
        configurarModalTrocarSenha();

        window.addEventListener("app:secao-alterada", (evento) => {
            if (evento.detail && evento.detail.secao === "admin") {
                carregarUsuarios();
            }
        });
    }

    async function carregarUsuarios() {
        const carregandoEl = document.getElementById("admin-carregando");
        const listaCaixa = document.getElementById("admin-lista-caixa");
        const vazioEl = document.getElementById("admin-estado-vazio");

        carregandoEl.classList.remove("oculto");
        listaCaixa.classList.add("oculto");
        vazioEl.classList.add("oculto");

        try {
            const resposta = await API.get("/api/Usuarios");
            usuarios = Array.isArray(resposta) ? resposta : [];
            renderizarUsuarios();
        } catch (erro) {
            vazioEl.textContent = erro.message || "Não foi possível carregar os usuários.";
            vazioEl.classList.remove("oculto");
            UI.mostrarAviso(erro.message, "erro");
        } finally {
            carregandoEl.classList.add("oculto");
        }
    }

    function renderizarUsuarios() {
        const ul = document.getElementById("lista-usuarios-admin");
        const listaCaixa = document.getElementById("admin-lista-caixa");
        const vazioEl = document.getElementById("admin-estado-vazio");
        const resumoEl = document.getElementById("admin-resumo");

        const termo = TAREFAS.normalizarTexto(termoBusca.trim());
        const filtrados = usuarios.filter((u) => {
            if (!termo) return true;
            const nomeNorm = TAREFAS.normalizarTexto(u.nome);
            const emailNorm = TAREFAS.normalizarTexto(u.email);
            const idTexto = String(u.idUsuario);
            return nomeNorm.includes(termo) || emailNorm.includes(termo) || idTexto === termo;
        });

        resumoEl.textContent = `${usuarios.length} usuário(s) cadastrado(s)`;
        ul.innerHTML = "";

        if (filtrados.length === 0) {
            listaCaixa.classList.add("oculto");
            vazioEl.classList.remove("oculto");
            vazioEl.textContent = "Nenhum usuário encontrado.";
            return;
        }

        vazioEl.classList.add("oculto");
        listaCaixa.classList.remove("oculto");

        filtrados.forEach((usuario) => {
            ul.appendChild(criarLinhaUsuario(usuario));
        });
    }

    function criarLinhaUsuario(usuario) {
        const li = document.createElement("li");
        li.className = "admin-usuario-linha";

        const info = document.createElement("div");
        info.className = "admin-usuario-info";

        const cabecalho = document.createElement("div");
        cabecalho.className = "admin-usuario-topo";

        const badgeId = document.createElement("span");
        badgeId.className = "admin-badge-id";
        badgeId.textContent = `ID ${usuario.idUsuario}`;

        const nomeEl = document.createElement("strong");
        nomeEl.className = "admin-usuario-nome";
        nomeEl.textContent = usuario.nome;

        cabecalho.appendChild(badgeId);
        cabecalho.appendChild(nomeEl);

        if (usuario.idUsuario === 1) {
            const badgeAdm = document.createElement("span");
            badgeAdm.className = "admin-badge-adm";
            badgeAdm.textContent = "Administrador";
            cabecalho.appendChild(badgeAdm);
        }

        const emailEl = document.createElement("span");
        emailEl.className = "admin-usuario-email";
        emailEl.textContent = usuario.email;

        info.appendChild(cabecalho);
        info.appendChild(emailEl);

        const acoes = document.createElement("div");
        acoes.className = "admin-usuario-acoes";

        const btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "btn btn-secundario btn-pequeno";
        btnEditar.textContent = "Editar nome";
        btnEditar.addEventListener("click", () => abrirModalEditarUsuario(usuario));

        const btnSenha = document.createElement("button");
        btnSenha.type = "button";
        btnSenha.className = "btn btn-secundario btn-pequeno";
        btnSenha.textContent = "Alterar senha";
        btnSenha.addEventListener("click", () => abrirModalTrocarSenha(usuario));

        acoes.appendChild(btnEditar);
        acoes.appendChild(btnSenha);

        // Impede excluir o administrador principal (ID 1) para não bloquear o painel administrativo
        if (usuario.idUsuario !== 1) {
            const btnExcluir = document.createElement("button");
            btnExcluir.type = "button";
            btnExcluir.className = "btn btn-secundario btn-pequeno";
            btnExcluir.textContent = "Excluir";
            btnExcluir.addEventListener("click", () => confirmarExclusaoUsuario(usuario));
            acoes.appendChild(btnExcluir);
        }

        li.appendChild(info);
        li.appendChild(acoes);
        return li;
    }

    function configurarBuscaEAtualizacao() {
        const inputBusca = document.getElementById("admin-pesquisa");
        const btnAtualizar = document.getElementById("btn-admin-atualizar");

        inputBusca.addEventListener("input", () => {
            termoBusca = inputBusca.value;
            renderizarUsuarios();
        });

        btnAtualizar.addEventListener("click", () => {
            carregarUsuarios();
        });
    }

    // ==========================================================================
    // EDITAR NOME DO USUÁRIO (E-MAIL NÃO PODE SER ALTERADO)
    // ==========================================================================

    function abrirModalEditarUsuario(usuario) {
        usuarioSelecionado = usuario;
        const modal = document.getElementById("modal-admin-editar-usuario");
        const inputNome = document.getElementById("admin-editar-nome");
        const inputEmail = document.getElementById("admin-editar-email");
        const erroNome = document.getElementById("erro-admin-editar-nome");
        const contador = document.getElementById("admin-contador-nome");

        inputNome.value = usuario.nome || "";
        inputEmail.value = usuario.email || "";
        contador.textContent = `${inputNome.value.length} / 100 caracteres`;
        inputNome.classList.remove("invalido");
        erroNome.classList.add("oculto");

        modal.classList.remove("oculto");
        inputNome.focus();
        inputNome.select();
    }

    function configurarModalEditarUsuario() {
        const modal = document.getElementById("modal-admin-editar-usuario");
        const btnFechar = document.getElementById("btn-fechar-admin-editar");
        const btnCancelar = document.getElementById("btn-cancelar-admin-editar");
        const form = document.getElementById("form-admin-editar-usuario");
        const inputNome = document.getElementById("admin-editar-nome");
        const erroNome = document.getElementById("erro-admin-editar-nome");
        const contador = document.getElementById("admin-contador-nome");
        const btnSalvar = document.getElementById("btn-salvar-admin-editar");

        function fechar() {
            modal.classList.add("oculto");
            usuarioSelecionado = null;
        }

        function validarNome() {
            const valor = inputNome.value.trim();
            contador.textContent = `${inputNome.value.length} / 100 caracteres`;

            if (!valor || valor.length < 3 || valor.length > 100) {
                inputNome.classList.add("invalido");
                erroNome.textContent = "O nome deve ter entre 3 e 100 caracteres.";
                erroNome.classList.remove("oculto");
                return false;
            }
            inputNome.classList.remove("invalido");
            erroNome.classList.add("oculto");
            return true;
        }

        btnFechar.addEventListener("click", fechar);
        btnCancelar.addEventListener("click", fechar);
        modal.addEventListener("click", (evento) => {
            if (evento.target === modal) fechar();
        });
        UI.vincularFechamentoEsc(modal, fechar);
        inputNome.addEventListener("input", validarNome);

        form.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            if (!usuarioSelecionado || !validarNome()) return;

            const novoNome = inputNome.value.trim();

            try {
                UI.definirCarregandoBotao(btnSalvar, true, "Salvando...");

                await API.put(`/api/Usuarios/${usuarioSelecionado.idUsuario}`, {
                    nome: novoNome
                });

                usuarioSelecionado.nome = novoNome;
                if (usuarioSelecionado.idUsuario === 1) {
                    APP.atualizarNomeLocal(novoNome);
                }

                renderizarUsuarios();
                fechar();
                UI.mostrarAviso("Nome do usuário atualizado com sucesso!", "sucesso");
            } catch (erro) {
                UI.mostrarAviso(erro.message, "erro");
            } finally {
                UI.definirCarregandoBotao(btnSalvar, false);
            }
        });
    }

    // ==========================================================================
    // ALTERAR SENHA DO USUÁRIO VIA ENDPOINT ADMINISTRATIVO
    // ==========================================================================

    function abrirModalTrocarSenha(usuario) {
        usuarioSelecionado = usuario;
        const modal = document.getElementById("modal-admin-trocar-senha");
        const subtitulo = document.getElementById("admin-senha-subtitulo");
        const inputSenha = document.getElementById("admin-nova-senha");
        const erroSenha = document.getElementById("erro-admin-nova-senha");

        subtitulo.textContent = `Definir nova senha para ${usuario.nome} (${usuario.email}).`;
        inputSenha.value = "";
        inputSenha.type = "password";
        document.getElementById("btn-admin-mostrar-senha").textContent = "Ver";
        inputSenha.classList.remove("invalido");
        erroSenha.classList.add("oculto");

        modal.classList.remove("oculto");
        inputSenha.focus();
    }

    function configurarModalTrocarSenha() {
        const modal = document.getElementById("modal-admin-trocar-senha");
        const btnFechar = document.getElementById("btn-fechar-admin-senha");
        const btnCancelar = document.getElementById("btn-cancelar-admin-senha");
        const form = document.getElementById("form-admin-trocar-senha");
        const inputSenha = document.getElementById("admin-nova-senha");
        const erroSenha = document.getElementById("erro-admin-nova-senha");
        const btnMostrar = document.getElementById("btn-admin-mostrar-senha");
        const btnSalvar = document.getElementById("btn-salvar-admin-senha");

        function fechar() {
            modal.classList.add("oculto");
            usuarioSelecionado = null;
        }

        function validarSenha() {
            const senha = inputSenha.value;
            const valida = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,100}$/.test(senha);

            if (!valida) {
                inputSenha.classList.add("invalido");
                erroSenha.textContent = "A senha deve ter no mínimo 8 caracteres, com letra minúscula, maiúscula e número.";
                erroSenha.classList.remove("oculto");
                return false;
            }
            inputSenha.classList.remove("invalido");
            erroSenha.classList.add("oculto");
            return true;
        }

        btnMostrar.addEventListener("click", () => {
            const mostrando = inputSenha.type === "text";
            inputSenha.type = mostrando ? "password" : "text";
            btnMostrar.textContent = mostrando ? "Ver" : "Ocultar";
        });

        btnFechar.addEventListener("click", fechar);
        btnCancelar.addEventListener("click", fechar);
        modal.addEventListener("click", (evento) => {
            if (evento.target === modal) fechar();
        });
        UI.vincularFechamentoEsc(modal, fechar);
        inputSenha.addEventListener("input", validarSenha);

        form.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            if (!usuarioSelecionado || !validarSenha()) return;

            try {
                UI.definirCarregandoBotao(btnSalvar, true, "Alterando...");

                await API.post(`/api/Acount/trocar-senha/${usuarioSelecionado.idUsuario}`, {
                    senha: inputSenha.value
                });

                fechar();
                UI.mostrarAviso("Senha do usuário alterada com sucesso!", "sucesso");
            } catch (erro) {
                UI.mostrarAviso(erro.message, "erro");
            } finally {
                UI.definirCarregandoBotao(btnSalvar, false);
            }
        });
    }

    // ==========================================================================
    // EXCLUIR USUÁRIO (AVISANDO SOBRE EXCLUSÃO DAS TAREFAS)
    // ==========================================================================

    async function confirmarExclusaoUsuario(usuario) {
        const confirmou = await UI.confirmar({
            titulo: "Excluir usuário",
            mensagem: `Tem certeza de que deseja excluir "${usuario.nome}" (${usuario.email})? Atenção: todas as tarefas associadas a este usuário também serão excluídas permanentemente.`,
            textoConfirmar: "Excluir usuário e tarefas",
            textoCancelar: "Cancelar"
        });

        if (!confirmou) return;

        try {
            UI.mostrarCarregamento("Excluindo usuário...");
            await API.delete(`/api/Usuarios/${usuario.idUsuario}`);

            usuarios = usuarios.filter((u) => u.idUsuario !== usuario.idUsuario);
            renderizarUsuarios();
            UI.mostrarAviso("Usuário excluído com sucesso.", "sucesso");
        } catch (erro) {
            UI.mostrarAviso(erro.message, "erro");
        } finally {
            UI.esconderCarregamento();
        }
    }

    return {
        iniciar,
        carregarUsuarios
    };
})();

document.addEventListener("DOMContentLoaded", () => {
    ADMIN.iniciar();
});
