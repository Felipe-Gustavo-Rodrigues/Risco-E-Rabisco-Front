// Componentes visuais reutilizáveis do Risco e Rabisco:
// - Avisos discretos (toasts) de sucesso, erro e informação
// - Indicador de carregamento global e em botões
// - Janela modal de confirmação

const UI = (() => {
    let containerAvisos = null;
    let overlayCarregamento = null;

    // Garante que exista uma área fixa na tela para exibir os avisos
    function obterContainerAvisos() {
        if (containerAvisos) return containerAvisos;

        containerAvisos = document.createElement("div");
        containerAvisos.className = "toast-container";
        containerAvisos.setAttribute("aria-live", "polite");
        document.body.appendChild(containerAvisos);
        return containerAvisos;
    }

    // Cria um ícone SVG minimalista conforme o tipo de aviso
    function criarIconeAviso(tipo) {
        if (tipo === "sucesso") {
            return `
                <svg class="toast-icone" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            `;
        }

        if (tipo === "erro") {
            return `
                <svg class="toast-icone" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
            `;
        }

        return `
            <svg class="toast-icone" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
        `;
    }

    // Exibe uma mensagem discreta no canto superior direito da tela
    function mostrarAviso(mensagem, tipo = "info", duracaoMs = 4000) {
        const container = obterContainerAvisos();

        const toast = document.createElement("div");
        toast.className = `toast toast-${tipo}`;
        toast.setAttribute("role", "status");

        const conteudo = document.createElement("div");
        conteudo.className = "toast-conteudo";
        conteudo.innerHTML = criarIconeAviso(tipo);

        const texto = document.createElement("span");
        texto.textContent = mensagem;
        conteudo.appendChild(texto);

        const botaoFechar = document.createElement("button");
        botaoFechar.type = "button";
        botaoFechar.className = "toast-fechar";
        botaoFechar.setAttribute("aria-label", "Fechar aviso");
        botaoFechar.textContent = "×";
        botaoFechar.addEventListener("click", () => toast.remove());

        toast.appendChild(conteudo);
        toast.appendChild(botaoFechar);
        container.appendChild(toast);

        if (duracaoMs > 0) {
            setTimeout(() => {
                if (toast.isConnected) {
                    toast.remove();
                }
            }, duracaoMs);
        }
    }

    // Exibe o indicador de carregamento em tela cheia
    function mostrarCarregamento(texto = "Carregando...") {
        if (!overlayCarregamento) {
            overlayCarregamento = document.createElement("div");
            overlayCarregamento.className = "carregamento-overlay";
            overlayCarregamento.setAttribute("role", "status");
            overlayCarregamento.setAttribute("aria-live", "polite");

            const spinner = document.createElement("div");
            spinner.className = "spinner";

            const legenda = document.createElement("p");
            legenda.className = "carregamento-texto";

            overlayCarregamento.appendChild(spinner);
            overlayCarregamento.appendChild(legenda);
            document.body.appendChild(overlayCarregamento);
        }

        const legenda = overlayCarregamento.querySelector(".carregamento-texto");
        if (legenda) {
            legenda.textContent = texto;
        }
        overlayCarregamento.classList.remove("oculto");
    }

    // Oculta o indicador de carregamento global
    function esconderCarregamento() {
        if (overlayCarregamento) {
            overlayCarregamento.classList.add("oculto");
        }
    }

    // Alterna um botão entre estado normal e carregando (com spinner pequeno)
    function definirCarregandoBotao(botao, carregando, textoCarregando = "Aguarde...") {
        if (!botao) return;

        if (carregando) {
            if (!botao.dataset.textoOriginal) {
                botao.dataset.textoOriginal = botao.textContent;
            }
            botao.disabled = true;
            botao.innerHTML = `<span class="spinner spinner-pequeno" aria-hidden="true"></span><span>${textoCarregando}</span>`;
        } else {
            botao.disabled = false;
            if (botao.dataset.textoOriginal !== undefined) {
                botao.textContent = botao.dataset.textoOriginal;
            }
        }
    }

    // Abre uma janela de confirmação e devolve uma Promise (true se confirmar, false se cancelar)
    function confirmar({
        titulo = "Confirmar ação",
        mensagem = "Deseja continuar?",
        textoConfirmar = "Confirmar",
        textoCancelar = "Cancelar"
    } = {}) {
        return new Promise((resolver) => {
            const backdrop = document.createElement("div");
            backdrop.className = "modal-backdrop";

            const caixa = document.createElement("div");
            caixa.className = "modal-caixa";
            caixa.setAttribute("role", "dialog");
            caixa.setAttribute("aria-modal", "true");
            caixa.setAttribute("aria-labelledby", "modal-confirmacao-titulo");

            const cabecalho = document.createElement("div");
            cabecalho.className = "modal-cabecalho";

            const h2 = document.createElement("h2");
            h2.id = "modal-confirmacao-titulo";
            h2.className = "modal-titulo";
            h2.textContent = titulo;
            cabecalho.appendChild(h2);

            const p = document.createElement("p");
            p.className = "modal-mensagem";
            p.textContent = mensagem;

            const acoes = document.createElement("div");
            acoes.className = "modal-acoes";

            const btnCancelar = document.createElement("button");
            btnCancelar.type = "button";
            btnCancelar.className = "btn btn-secundario";
            btnCancelar.textContent = textoCancelar;

            const btnConfirmar = document.createElement("button");
            btnConfirmar.type = "button";
            btnConfirmar.className = "btn btn-primario";
            btnConfirmar.textContent = textoConfirmar;

            acoes.appendChild(btnCancelar);
            acoes.appendChild(btnConfirmar);

            caixa.appendChild(cabecalho);
            caixa.appendChild(p);
            caixa.appendChild(acoes);
            backdrop.appendChild(caixa);
            document.body.appendChild(backdrop);

            function fechar(resultado) {
                document.removeEventListener("keydown", aoPressionarTecla);
                backdrop.remove();
                resolver(resultado);
            }

            function aoPressionarTecla(evento) {
                if (evento.key === "Escape") {
                    fechar(false);
                }
            }

            btnCancelar.addEventListener("click", () => fechar(false));
            btnConfirmar.addEventListener("click", () => fechar(true));
            backdrop.addEventListener("click", (evento) => {
                if (evento.target === backdrop) {
                    fechar(false);
                }
            });
            document.addEventListener("keydown", aoPressionarTecla);

            btnConfirmar.focus();
        });
    }

    // Fecha um modal aberto quando o usuário pressiona a tecla Escape
    function vincularFechamentoEsc(modalEl, aoFechar) {
        if (!modalEl || typeof aoFechar !== "function") return;

        document.addEventListener("keydown", (evento) => {
            if (evento.key === "Escape" && !modalEl.classList.contains("oculto")) {
                aoFechar();
            }
        });
    }

    return {
        mostrarAviso,
        mostrarCarregamento,
        esconderCarregamento,
        definirCarregandoBotao,
        confirmar,
        vincularFechamentoEsc
    };
})();
