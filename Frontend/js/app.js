// Controla a estrutura principal do sistema autenticado (app.html):
// - Proteção da página via JWT (AUTH.exigirAutenticacao)
// - Menu lateral recolhível (expandido no computador, escondido no celular)
// - Navegação entre Todas as tarefas, Grupos e Administração (somente ID 1)
// - Menu do Perfil e botão Sair

const APP = (() => {
    let usuarioAtual = null;
    let secaoAtual = "tarefas";

    const TITULOS_SECAO = {
        tarefas: "Todas as tarefas",
        grupos: "Grupos",
        admin: "Administração"
    };

    function iniciar() {
        // Bloqueia o acesso se não estiver logado ou se o token expirou
        usuarioAtual = AUTH.exigirAutenticacao();
        if (!usuarioAtual) return;

        AUTH.monitorarSessao();

        preencherDadosBasicosPerfil();
        configurarVisibilidadeAdmin();
        configurarMenuLateral();
        configurarMenuPerfil();
        configurarNavegacaoSecoes();

        // Após o login, o usuário começa sempre em "Todas as tarefas"
        navegarPara("tarefas");
    }

    function obterUsuarioAtual() {
        return usuarioAtual;
    }

    function atualizarNomeLocal(novoNome) {
        if (!usuarioAtual) return;
        usuarioAtual.nome = novoNome;
        preencherDadosBasicosPerfil();
    }

    function preencherDadosBasicosPerfil() {
        const nome = usuarioAtual.nome || "Usuário";
        const email = usuarioAtual.email || "";

        document.getElementById("sidebar-perfil-nome").textContent = nome;
        document.getElementById("sidebar-perfil-email").textContent = email;
        document.getElementById("perfil-nome-exibicao").textContent = nome;
        document.getElementById("perfil-email-exibicao").textContent = email;
    }

    function configurarVisibilidadeAdmin() {
        const navAdmin = document.getElementById("nav-item-admin");
        if (!navAdmin) return;

        if (usuarioAtual.ehAdmin) {
            navAdmin.classList.remove("oculto");
        } else {
            navAdmin.remove();
            const secaoAdmin = document.getElementById("secao-admin");
            if (secaoAdmin) secaoAdmin.remove();
        }
    }

    function configurarMenuLateral() {
        const layout = document.getElementById("app-layout");
        const btnRecolher = document.getElementById("btn-recolher-menu");
        const btnAbrirMobile = document.getElementById("btn-abrir-menu-mobile");
        const backdrop = document.getElementById("sidebar-backdrop");

        btnRecolher.addEventListener("click", () => {
            // No celular, o botão da barra fecha a gaveta; no computador, recolhe/expande
            if (window.innerWidth <= 820) {
                layout.classList.remove("menu-mobile-aberto");
                return;
            }

            const recolhido = layout.classList.toggle("menu-recolhido");
            btnRecolher.setAttribute("aria-expanded", String(!recolhido));
            btnRecolher.setAttribute(
                "aria-label",
                recolhido ? "Expandir menu lateral" : "Minimizar menu lateral"
            );
        });

        btnAbrirMobile.addEventListener("click", () => {
            layout.classList.add("menu-mobile-aberto");
        });

        backdrop.addEventListener("click", () => {
            layout.classList.remove("menu-mobile-aberto");
        });
    }

    function configurarMenuPerfil() {
        const btnPerfil = document.getElementById("btn-menu-perfil");
        const popover = document.getElementById("perfil-popover");
        const btnSair = document.getElementById("btn-sair-conta");

        function alternarPopover(forcarFechar = false) {
            const deveOcultar = forcarFechar ? true : !popover.classList.contains("oculto");
            popover.classList.toggle("oculto", deveOcultar);
            btnPerfil.setAttribute("aria-expanded", String(!deveOcultar));
        }

        btnPerfil.addEventListener("click", (evento) => {
            evento.stopPropagation();
            alternarPopover(false);
        });

        // Fecha o menu de perfil ao clicar fora dele
        document.addEventListener("click", (evento) => {
            if (!popover.classList.contains("oculto") && !popover.contains(evento.target)) {
                alternarPopover(true);
            }
        });

        btnSair.addEventListener("click", () => {
            AUTH.sair();
        });
    }

    function configurarNavegacaoSecoes() {
        const botoesNavegacao = document.querySelectorAll(".nav-item[data-secao]");

        botoesNavegacao.forEach((botao) => {
            botao.addEventListener("click", () => {
                const destino = botao.dataset.secao;
                navegarPara(destino);
            });
        });
    }

    function navegarPara(secao) {
        if (secao === "admin" && (!usuarioAtual || !usuarioAtual.ehAdmin)) {
            secao = "tarefas";
        }

        secaoAtual = secao;

        // Atualiza destaque no menu lateral
        document.querySelectorAll(".nav-item[data-secao]").forEach((botao) => {
            botao.classList.toggle("ativo", botao.dataset.secao === secao);
        });

        // Exibe apenas a seção escolhida
        document.querySelectorAll(".app-secao").forEach((painel) => {
            painel.classList.toggle("oculto", painel.id !== `secao-${secao}`);
        });

        // Atualiza o título da barra no celular e fecha o menu deslizante e popover do perfil
        const tituloMobile = document.getElementById("topbar-titulo-mobile");
        if (tituloMobile) {
            tituloMobile.textContent = TITULOS_SECAO[secao] || "Risco e Rabisco";
        }
        document.getElementById("app-layout").classList.remove("menu-mobile-aberto");

        const popover = document.getElementById("perfil-popover");
        const btnPerfil = document.getElementById("btn-menu-perfil");
        if (popover && !popover.classList.contains("oculto")) {
            popover.classList.add("oculto");
            if (btnPerfil) btnPerfil.setAttribute("aria-expanded", "false");
        }

        // Avisa os módulos (tarefas, grupos, admin) que a seção mudou
        window.dispatchEvent(new CustomEvent("app:secao-alterada", { detail: { secao } }));
    }

    return {
        iniciar,
        navegarPara,
        obterUsuarioAtual,
        atualizarNomeLocal
    };
})();

document.addEventListener("DOMContentLoaded", () => {
    APP.iniciar();
});
