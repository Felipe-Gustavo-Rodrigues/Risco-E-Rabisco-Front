// Lógica interativa e animações da página inicial (index.html):
// 1. Menu compacto no celular
// 2. Revelação suave das seções ao rolar a página
// 3. Demonstração animada da lista de tarefas
// 4. Carrossel de 5 vantagens com troca automática e navegação manual

document.addEventListener("DOMContentLoaded", () => {
    iniciarMenuMobile();
    iniciarAnimacaoRolagem();
    iniciarDemonstracaoTarefas();
    iniciarCarrosselVantagens();
});

// 1. Abre e fecha o menu do topo em telas de celular
function iniciarMenuMobile() {
    const botaoMenu = document.getElementById("btn-menu-mobile");
    const menuMobile = document.getElementById("menu-mobile");
    if (!botaoMenu || !menuMobile) return;

    botaoMenu.addEventListener("click", () => {
        const estaOculto = menuMobile.classList.toggle("oculto");
        botaoMenu.setAttribute("aria-expanded", String(!estaOculto));
    });

    // Fecha o menu ao clicar em qualquer link interno
    menuMobile.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            menuMobile.classList.add("oculto");
            botaoMenu.setAttribute("aria-expanded", "false");
        });
    });
}

// 2. Observa elementos com a classe ".revelar" e mostra suavemente quando entram na tela
function iniciarAnimacaoRolagem() {
    const elementos = document.querySelectorAll(".revelar");
    if (!elementos.length) return;

    if (!("IntersectionObserver" in window)) {
        elementos.forEach((el) => el.classList.add("visivel"));
        return;
    }

    const observador = new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
            if (entrada.isIntersecting) {
                entrada.target.classList.add("visivel");
                observador.unobserve(entrada.target);
            }
        });
    }, { threshold: 0.14 });

    elementos.forEach((el) => observador.observe(el));
}

// 3. Simula tarefas sendo digitadas, adicionadas e concluídas em sequência
function iniciarDemonstracaoTarefas() {
    const campoDigitando = document.getElementById("demo-digitando");
    const categoriaPreview = document.getElementById("demo-categoria-preview");
    const listaEl = document.getElementById("demo-lista");
    const contadorEl = document.getElementById("demo-contador");
    const statusEl = document.getElementById("demo-status-acao");
    const filtrosEl = document.querySelectorAll("[data-demo-filtro]");

    if (!campoDigitando || !listaEl) return;

    const tarefasBase = [
        { texto: "Organizar prioridades da manhã", categoria: "rotina", concluida: true },
        { texto: "Revisar relatório mensal", categoria: "trabalho", concluida: false },
        { texto: "Separar livros para leitura", categoria: "estudos", concluida: false }
    ];

    const roteiro = [
        {
            tipo: "digitar",
            texto: "Enviar pauta da reunião",
            categoria: "trabalho",
            status: "Adicionando nova tarefa..."
        },
        {
            tipo: "concluir",
            indice: 1,
            status: "Marcando tarefa como concluída..."
        },
        {
            tipo: "filtro",
            filtro: "concluidas",
            status: "Filtrando tarefas concluídas..."
        },
        {
            tipo: "filtro",
            filtro: "todas",
            status: "Exibindo todas as tarefas novamente..."
        }
    ];

    let tarefas = [];
    let filtroAtual = "todas";
    let passoAtual = 0;

    function atualizarFiltroVisual(nomeFiltro) {
        filtroAtual = nomeFiltro;
        filtrosEl.forEach((item) => {
            item.classList.toggle("ativo", item.dataset.demoFiltro === nomeFiltro);
        });
    }

    function renderizarLista(indiceNovo = -1) {
        const visiveis = tarefas.filter((tarefa) => {
            if (filtroAtual === "pendentes") return !tarefa.concluida;
            if (filtroAtual === "concluidas") return tarefa.concluida;
            return true;
        });

        listaEl.innerHTML = "";

        visiveis.forEach((tarefa, idx) => {
            const li = document.createElement("li");
            li.className = "demo-item";
            if (tarefa.concluida) li.classList.add("concluida");
            if (idx === indiceNovo) li.classList.add("entrando");

            const esquerda = document.createElement("div");
            esquerda.className = "demo-item-esquerda";

            const checkbox = document.createElement("span");
            checkbox.className = "demo-checkbox";
            checkbox.innerHTML = tarefa.concluida
                ? `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`
                : "";

            const texto = document.createElement("span");
            texto.className = "demo-texto";
            texto.textContent = tarefa.texto;

            esquerda.appendChild(checkbox);
            esquerda.appendChild(texto);

            const tag = document.createElement("span");
            tag.className = "demo-tag";
            tag.textContent = tarefa.categoria;

            li.appendChild(esquerda);
            li.appendChild(tag);
            listaEl.appendChild(li);
        });

        const totalConcluidas = tarefas.filter((t) => t.concluida).length;
        contadorEl.textContent = `${totalConcluidas} de ${tarefas.length} concluídas`;
    }

    function esperar(ms) {
        return new Promise((resolver) => setTimeout(resolver, ms));
    }

    async function digitarTexto(texto) {
        campoDigitando.textContent = "";
        for (const letra of texto) {
            campoDigitando.textContent += letra;
            await esperar(55);
        }
    }

    async function executarCiclo() {
        // Reinicia o estado inicial da demonstração
        tarefas = tarefasBase.map((t) => ({ ...t }));
        atualizarFiltroVisual("todas");
        campoDigitando.textContent = "";
        categoriaPreview.textContent = "trabalho";
        statusEl.textContent = "Organizando prioridades do dia...";
        renderizarLista();

        await esperar(1400);

        while (true) {
            const acao = roteiro[passoAtual];
            statusEl.textContent = acao.status;

            if (acao.tipo === "digitar") {
                categoriaPreview.textContent = acao.categoria;
                await digitarTexto(acao.texto);
                await esperar(400);
                tarefas.unshift({
                    texto: acao.texto,
                    categoria: acao.categoria,
                    concluida: false
                });
                campoDigitando.textContent = "";
                renderizarLista(0);
            } else if (acao.tipo === "concluir") {
                if (tarefas[acao.indice]) {
                    tarefas[acao.indice].concluida = true;
                }
                renderizarLista();
            } else if (acao.tipo === "filtro") {
                atualizarFiltroVisual(acao.filtro);
                renderizarLista();
            }

            await esperar(2000);
            passoAtual += 1;

            if (passoAtual >= roteiro.length) {
                passoAtual = 0;
                tarefas = tarefasBase.map((t) => ({ ...t }));
                atualizarFiltroVisual("todas");
                statusEl.textContent = "Ciclo reiniciado — pronto para novas tarefas.";
                renderizarLista();
                await esperar(1600);
            }
        }
    }

    executarCiclo();
}

// 4. Carrossel de 5 vantagens com troca automática e controles manuais
function iniciarCarrosselVantagens() {
    const carrossel = document.getElementById("carrossel-vantagens");
    const trilho = document.getElementById("carrossel-trilho");
    const btnAnterior = document.getElementById("carrossel-anterior");
    const btnProximo = document.getElementById("carrossel-proximo");
    const indicadores = document.querySelectorAll("#carrossel-indicadores .indicador");

    if (!carrossel || !trilho || !indicadores.length) return;

    const totalSlides = indicadores.length;
    let slideAtual = 0;
    let temporizador = null;

    function irParaSlide(indice) {
        slideAtual = (indice + totalSlides) % totalSlides;
        trilho.style.transform = `translateX(-${slideAtual * 100}%)`;

        indicadores.forEach((bolinha, idx) => {
            bolinha.classList.toggle("ativo", idx === slideAtual);
        });
    }

    function iniciarAutoRotacao() {
        pararAutoRotacao();
        temporizador = setInterval(() => {
            irParaSlide(slideAtual + 1);
        }, 3500);
    }

    function pararAutoRotacao() {
        if (temporizador) {
            clearInterval(temporizador);
            temporizador = null;
        }
    }

    btnAnterior.addEventListener("click", () => {
        irParaSlide(slideAtual - 1);
        iniciarAutoRotacao();
    });

    btnProximo.addEventListener("click", () => {
        irParaSlide(slideAtual + 1);
        iniciarAutoRotacao();
    });

    indicadores.forEach((bolinha) => {
        bolinha.addEventListener("click", () => {
            const indice = Number(bolinha.dataset.slide);
            irParaSlide(indice);
            iniciarAutoRotacao();
        });
    });

    // Pausa a troca automática quando o mouse está em cima para facilitar a leitura
    carrossel.addEventListener("mouseenter", pararAutoRotacao);
    carrossel.addEventListener("mouseleave", iniciarAutoRotacao);

    iniciarAutoRotacao();
}
