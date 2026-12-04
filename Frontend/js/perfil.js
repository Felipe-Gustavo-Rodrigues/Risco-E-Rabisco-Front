// Gerenciamento do Perfil do usuário (Etapa 11):
// - Busca o nome atualizado do usuário na API ao iniciar
// - Permite editar somente o próprio nome (e-mail e imagem padrão não mudam)

const PERFIL = (() => {
    function iniciar() {
        const usuario = APP.obterUsuarioAtual();
        if (!usuario) return;

        sincronizarNomeComApi(usuario.id);
        configurarModalEditarNome();
    }

    // Busca os dados atuais no servidor para refletir alterações mesmo antes de gerar novo JWT
    async function sincronizarNomeComApi(idUsuario) {
        try {
            const dados = await API.get(`/api/Usuarios/${idUsuario}`);
            if (dados && dados.nome) {
                APP.atualizarNomeLocal(dados.nome);
            }
        } catch {
            // Se falhar momentaneamente, mantém os dados já lidos do JWT
        }
    }

    function configurarModalEditarNome() {
        const btnAbrir = document.getElementById("btn-abrir-editar-nome");
        const popover = document.getElementById("perfil-popover");
        const btnMenuPerfil = document.getElementById("btn-menu-perfil");

        const modal = document.getElementById("modal-editar-nome");
        const btnFechar = document.getElementById("btn-fechar-editar-nome");
        const btnCancelar = document.getElementById("btn-cancelar-editar-nome");
        const form = document.getElementById("form-editar-nome");

        const inputNome = document.getElementById("perfil-input-nome");
        const contadorNome = document.getElementById("perfil-contador-nome");
        const erroNome = document.getElementById("erro-perfil-nome");
        const emailFixo = document.getElementById("perfil-modal-email");
        const btnSalvar = document.getElementById("btn-salvar-nome");

        if (!btnAbrir || !modal) return;

        function validarNome() {
            const valor = inputNome.value.trim();
            contadorNome.textContent = `${inputNome.value.length} / 100 caracteres`;

            if (!valor) {
                inputNome.classList.add("invalido");
                erroNome.textContent = "Informe seu nome.";
                erroNome.classList.remove("oculto");
                return false;
            }
            if (valor.length < 3) {
                inputNome.classList.add("invalido");
                erroNome.textContent = "O nome deve ter pelo menos 3 caracteres.";
                erroNome.classList.remove("oculto");
                return false;
            }
            if (valor.length > 100) {
                inputNome.classList.add("invalido");
                erroNome.textContent = "O nome pode ter no máximo 100 caracteres.";
                erroNome.classList.remove("oculto");
                return false;
            }

            inputNome.classList.remove("invalido");
            erroNome.textContent = "";
            erroNome.classList.add("oculto");
            return true;
        }

        function abrirModal() {
            const usuario = APP.obterUsuarioAtual();
            if (!usuario) return;

            // Fecha o pequeno menu do perfil antes de abrir a janela
            if (popover) popover.classList.add("oculto");
            if (btnMenuPerfil) btnMenuPerfil.setAttribute("aria-expanded", "false");

            inputNome.value = usuario.nome || "";
            emailFixo.value = usuario.email || "";
            validarNome();

            modal.classList.remove("oculto");
            inputNome.focus();
            inputNome.select();
        }

        function fecharModal() {
            modal.classList.add("oculto");
        }

        btnAbrir.addEventListener("click", abrirModal);
        btnFechar.addEventListener("click", fecharModal);
        btnCancelar.addEventListener("click", fecharModal);
        modal.addEventListener("click", (evento) => {
            if (evento.target === modal) {
                fecharModal();
            }
        });
        UI.vincularFechamentoEsc(modal, fecharModal);

        inputNome.addEventListener("input", validarNome);

        form.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            if (!validarNome()) return;

            const usuario = APP.obterUsuarioAtual();
            if (!usuario) return;

            const novoNome = inputNome.value.trim();
            if (novoNome === usuario.nome) {
                fecharModal();
                return;
            }

            try {
                UI.definirCarregandoBotao(btnSalvar, true, "Salvando...");

                await API.put(`/api/Usuarios/${usuario.id}`, { nome: novoNome });

                APP.atualizarNomeLocal(novoNome);
                fecharModal();
                UI.mostrarAviso("Nome atualizado com sucesso!", "sucesso");
            } catch (erro) {
                UI.mostrarAviso(erro.message, "erro");
            } finally {
                UI.definirCarregandoBotao(btnSalvar, false);
            }
        });
    }

    return {
        iniciar
    };
})();

document.addEventListener("DOMContentLoaded", () => {
    PERFIL.iniciar();
});
