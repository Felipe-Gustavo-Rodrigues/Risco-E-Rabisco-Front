// Organização de tarefas em pastas por categoria (Etapa 10).
// Requer: ui.js, tarefas.js e app.js.

const GRUPOS = (() => {
    let categoriaAberta = null;

    function iniciar() {
        const btnVoltar = document.getElementById("btn-voltar-grupos");
        if (btnVoltar) {
            btnVoltar.addEventListener("click", () => {
                categoriaAberta = null;
                renderizar();
            });
        }

        // Atualiza a visualização sempre que entrar na aba "Grupos"
        window.addEventListener("app:secao-alterada", (evento) => {
            if (evento.detail && evento.detail.secao === "grupos") {
                categoriaAberta = null;
                garantirERenderizar();
            }
        });

        // Mantém as pastas e listas sincronizadas quando alguma tarefa muda
        window.addEventListener("tarefas:atualizadas", () => {
            const secaoGrupos = document.getElementById("secao-grupos");
            if (secaoGrupos && !secaoGrupos.classList.contains("oculto")) {
                renderizar();
            }
        });
    }

    async function garantirERenderizar() {
        if (TAREFAS.obterTarefas().length === 0) {
            await TAREFAS.carregarTarefas();
        }
        renderizar();
    }

    // Agrupa as tarefas por categoria usando um Map (chave = categoria, valor = lista de tarefas)
    function agruparPorCategoria() {
        const mapa = new Map();
        const tarefas = TAREFAS.obterTarefas();

        tarefas.forEach((tarefa) => {
            const categoria = (tarefa.categoria || "geral").trim() || "geral";
            if (!mapa.has(categoria)) {
                mapa.set(categoria, []);
            }
            mapa.get(categoria).push(tarefa);
        });

        // Ordena as pastas em ordem alfabética
        return Array.from(mapa.entries()).sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
    }

    function renderizar() {
        const pastasView = document.getElementById("grupos-pastas-view");
        const detalheView = document.getElementById("grupos-detalhe-view");
        const gradePastas = document.getElementById("grupos-pastas-grid");
        const vazioPastas = document.getElementById("grupos-estado-vazio");

        const grupos = agruparPorCategoria();

        // Se uma pasta estava aberta, mas ficou sem nenhuma tarefa, ela desaparece automaticamente
        if (categoriaAberta !== null) {
            const encontrado = grupos.find(([nome]) => nome === categoriaAberta);
            if (!encontrado) {
                categoriaAberta = null;
            } else {
                renderizarDetalhePasta(encontrado[0], encontrado[1], pastasView, detalheView);
                return;
            }
        }

        detalheView.classList.add("oculto");
        pastasView.classList.remove("oculto");
        gradePastas.innerHTML = "";

        if (grupos.length === 0) {
            gradePastas.classList.add("oculto");
            vazioPastas.classList.remove("oculto");
            vazioPastas.textContent = "Nenhuma pasta encontrada. Crie uma tarefa em \"Todas as tarefas\" para criar sua primeira categoria.";
            return;
        }

        vazioPastas.classList.add("oculto");
        gradePastas.classList.remove("oculto");

        grupos.forEach(([categoria, tarefas]) => {
            const total = tarefas.length;
            const pendentes = tarefas.filter((t) => !t.statusConclusao).length;

            const card = document.createElement("button");
            card.type = "button";
            card.className = "pasta-card";

            card.innerHTML = `
                <div class="pasta-icone" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
                    </svg>
                </div>
                <div class="pasta-info">
                    <span class="pasta-nome"></span>
                    <span class="pasta-contagem"></span>
                </div>
                <span class="pasta-seta" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                </span>
            `;

            card.querySelector(".pasta-nome").textContent = categoria;
            card.querySelector(".pasta-contagem").textContent =
                `${total} tarefa(s) · ${pendentes} pendente(s)`;

            card.addEventListener("click", () => {
                categoriaAberta = categoria;
                renderizar();
            });

            gradePastas.appendChild(card);
        });
    }

    function renderizarDetalhePasta(nomeCategoria, tarefasDaCategoria, pastasView, detalheView) {
        pastasView.classList.add("oculto");
        detalheView.classList.remove("oculto");

        document.getElementById("grupo-detalhe-titulo").textContent = nomeCategoria;
        const pendentes = tarefasDaCategoria.filter((t) => !t.statusConclusao).length;
        document.getElementById("grupo-detalhe-resumo").textContent =
            `${tarefasDaCategoria.length} tarefa(s) · ${pendentes} pendente(s)`;

        const listaEl = document.getElementById("grupo-detalhe-lista");
        listaEl.innerHTML = "";

        tarefasDaCategoria.forEach((tarefa) => {
            listaEl.appendChild(TAREFAS.criarElementoLinhaTarefa(tarefa, renderizar));
        });
    }

    return {
        iniciar,
        renderizar
    };
})();

document.addEventListener("DOMContentLoaded", () => {
    GRUPOS.iniciar();
});
