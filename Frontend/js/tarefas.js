// Gerenciamento de tarefas (Etapa 8: listagem, pesquisa, filtros e criação).
// Requer: config.js, ui.js, api.js, auth.js e app.js.

const TAREFAS = (() => {
    let listaCompleta = [];
    let filtroAtual = "todas";
    let termoPesquisa = "";
    let jaCarregou = false;

    const VALOR_NOVA_CATEGORIA = "__nova__";

    function iniciar() {
        configurarPesquisaEFiltros();
        configurarModalNovaTarefa();
        configurarFechamentoMenuAcoesMobile();

        // Carrega as tarefas sempre que entrar na seção "tarefas"
        window.addEventListener("app:secao-alterada", (evento) => {
            if (evento.detail && evento.detail.secao === "tarefas" && !jaCarregou) {
                carregarTarefas();
            }
        });
    }

    // Remove acentos e deixa tudo minúsculo para facilitar a pesquisa
    function normalizarTexto(texto) {
        return String(texto || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();
    }

    function formatarData(dataIso) {
        if (!dataIso) return "";
        const data = new Date(dataIso);
        if (Number.isNaN(data.getTime())) return "";
        return data.toLocaleDateString("pt-BR");
    }

    // Retorna todas as categorias distintas presentes nas tarefas carregadas
    function obterCategoriasDistintas() {
        const conjunto = new Set();
        listaCompleta.forEach((tarefa) => {
            const cat = (tarefa.categoria || "").trim();
            if (cat) {
                conjunto.add(cat);
            }
        });
        return Array.from(conjunto).sort((a, b) => a.localeCompare(b, "pt-BR"));
    }

    function obterTarefas() {
        return [...listaCompleta];
    }

    async function carregarTarefas() {
        const carregandoEl = document.getElementById("tarefas-carregando");
        const caixaEl = document.getElementById("tarefas-caixa");
        const vazioEl = document.getElementById("tarefas-estado-vazio");

        carregandoEl.classList.remove("oculto");
        caixaEl.classList.add("oculto");
        vazioEl.classList.add("oculto");

        try {
            const resposta = await API.get("/api/Tarefas");
            const usuario = APP.obterUsuarioAtual();

            // O endpoint GET /api/Tarefas retorna tarefas de todos os usuários quando o admin (ID 1) consulta.
            // Conforme combinado, em "Todas as tarefas" exibimos apenas as tarefas do próprio usuário logado.
            const todasDaApi = Array.isArray(resposta) ? resposta : [];
            listaCompleta = todasDaApi.filter((t) => !usuario || t.idUsuario === usuario.id);
            jaCarregou = true;

            renderizarLista();
        } catch (erro) {
            vazioEl.textContent = erro.message || "Não foi possível carregar suas tarefas.";
            vazioEl.classList.remove("oculto");
            UI.mostrarAviso(erro.message, "erro");
        } finally {
            carregandoEl.classList.add("oculto");
        }
    }

    function filtrarTarefas(origem = listaCompleta, filtro = filtroAtual, busca = termoPesquisa) {
        const buscaNormalizada = normalizarTexto(busca.trim());

        return origem.filter((tarefa) => {
            if (filtro === "pendentes" && tarefa.statusConclusao) return false;
            if (filtro === "concluidas" && !tarefa.statusConclusao) return false;

            if (buscaNormalizada) {
                const textoNorm = normalizarTexto(tarefa.textoTarefa);
                const catNorm = normalizarTexto(tarefa.categoria);
                return textoNorm.includes(buscaNormalizada) || catNorm.includes(buscaNormalizada);
            }

            return true;
        });
    }

    function renderizarLista() {
        const ul = document.getElementById("lista-tarefas");
        const caixaEl = document.getElementById("tarefas-caixa");
        const vazioEl = document.getElementById("tarefas-estado-vazio");
        const resumoEl = document.getElementById("tarefas-resumo");

        const filtradas = filtrarTarefas();

        const total = listaCompleta.length;
        const pendentes = listaCompleta.filter((t) => !t.statusConclusao).length;
        const concluidas = total - pendentes;
        resumoEl.textContent = `${total} tarefa(s) no total · ${pendentes} pendente(s) · ${concluidas} concluída(s)`;

        ul.innerHTML = "";

        if (filtradas.length === 0) {
            caixaEl.classList.add("oculto");
            vazioEl.classList.remove("oculto");
            vazioEl.textContent = total === 0
                ? "Você ainda não tem tarefas. Clique em \"+ Nova tarefa\" para começar!"
                : "Nenhuma tarefa encontrada com esse filtro ou pesquisa.";
            return;
        }

        vazioEl.classList.add("oculto");
        caixaEl.classList.remove("oculto");

        filtradas.forEach((tarefa) => {
            ul.appendChild(criarElementoLinhaTarefa(tarefa));
        });
    }

    function notificarAtualizacao(aoAtualizar) {
        renderizarLista();
        if (typeof aoAtualizar === "function") {
            aoAtualizar();
        }
        window.dispatchEvent(new CustomEvent("tarefas:atualizadas"));
    }

    // Constrói uma linha compacta reutilizável (usada aqui e também na tela de Grupos na Etapa 10)
    function criarElementoLinhaTarefa(tarefa, aoAtualizar = null) {
        const li = document.createElement("li");
        li.className = "tarefa-linha";
        li.dataset.id = tarefa.idTarefa;
        if (tarefa.statusConclusao) {
            li.classList.add("concluida");
        }

        const principal = document.createElement("div");
        principal.className = "tarefa-principal";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "tarefa-checkbox";
        checkbox.checked = Boolean(tarefa.statusConclusao);
        checkbox.setAttribute("aria-label", `Marcar tarefa "${tarefa.textoTarefa}" como concluída`);

        // Atualiza o status de conclusão imediatamente no backend
        checkbox.addEventListener("change", async () => {
            const novoStatus = checkbox.checked;
            checkbox.disabled = true;

            try {
                await API.patch(`/api/Tarefas/status/${tarefa.idTarefa}`, {
                    statusConclusao: novoStatus
                });

                tarefa.statusConclusao = novoStatus;
                notificarAtualizacao(aoAtualizar);
            } catch (erro) {
                checkbox.checked = !novoStatus;
                UI.mostrarAviso(erro.message, "erro");
            } finally {
                checkbox.disabled = false;
            }
        });

        const conteudo = document.createElement("div");
        conteudo.className = "tarefa-conteudo";

        const textoSpan = document.createElement("span");
        textoSpan.className = "tarefa-texto";
        textoSpan.textContent = tarefa.textoTarefa;

        const meta = document.createElement("div");
        meta.className = "tarefa-metadados";

        const catSpan = document.createElement("span");
        catSpan.className = "tarefa-categoria";
        catSpan.textContent = tarefa.categoria || "geral";

        const dataSpan = document.createElement("span");
        dataSpan.className = "tarefa-data";
        dataSpan.textContent = formatarData(tarefa.dataCriacao);

        meta.appendChild(catSpan);
        meta.appendChild(dataSpan);
        conteudo.appendChild(textoSpan);
        conteudo.appendChild(meta);

        principal.appendChild(checkbox);
        principal.appendChild(conteudo);

        // Ações de editar e excluir (ícones no computador, menu de três pontos no celular)
        const acoesEnvoltura = document.createElement("div");
        acoesEnvoltura.className = "tarefa-acoes-envoltura";

        const btnTresPontos = document.createElement("button");
        btnTresPontos.type = "button";
        btnTresPontos.className = "btn-icone btn-tres-pontos";
        btnTresPontos.setAttribute("aria-label", "Abrir ações da tarefa");
        btnTresPontos.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="12" cy="5" r="2"></circle>
                <circle cx="12" cy="12" r="2"></circle>
                <circle cx="12" cy="19" r="2"></circle>
            </svg>
        `;
        btnTresPontos.addEventListener("click", (evento) => {
            evento.stopPropagation();
            fecharMenusAcoes(acoesEnvoltura);
            acoesEnvoltura.classList.toggle("menu-aberto");
        });

        const acoesLista = document.createElement("div");
        acoesLista.className = "tarefa-acoes-lista";

        const btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "btn-icone";
        btnEditar.title = "Editar tarefa";
        btnEditar.setAttribute("aria-label", "Editar tarefa");
        btnEditar.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
            <span class="btn-acao-rotulo">Editar</span>
        `;
        btnEditar.addEventListener("click", () => {
            fecharMenusAcoes();
            entrarModoEdicaoLinha(li, tarefa, aoAtualizar);
        });

        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button";
        btnExcluir.className = "btn-icone";
        btnExcluir.title = "Excluir tarefa";
        btnExcluir.setAttribute("aria-label", "Excluir tarefa");
        btnExcluir.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                <path d="M10 11v6"></path>
                <path d="M14 11v6"></path>
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
            </svg>
            <span class="btn-acao-rotulo">Excluir</span>
        `;
        btnExcluir.addEventListener("click", () => {
            fecharMenusAcoes();
            excluirTarefa(tarefa, aoAtualizar);
        });

        acoesLista.appendChild(btnEditar);
        acoesLista.appendChild(btnExcluir);
        acoesEnvoltura.appendChild(btnTresPontos);
        acoesEnvoltura.appendChild(acoesLista);

        li.appendChild(principal);
        li.appendChild(acoesEnvoltura);
        return li;
    }

    // Transforma a própria linha em formulário de edição (sem abrir outra janela)
    function entrarModoEdicaoLinha(li, tarefa, aoAtualizar) {
        li.className = "tarefa-linha editando";
        li.innerHTML = "";

        const form = document.createElement("form");
        form.className = "tarefa-edicao-form";
        form.noValidate = true;

        const campos = document.createElement("div");
        campos.className = "tarefa-edicao-campos";

        const inputTexto = document.createElement("input");
        inputTexto.type = "text";
        inputTexto.className = "campo-controle tarefa-edicao-texto";
        inputTexto.maxLength = 1000;
        inputTexto.value = tarefa.textoTarefa;
        inputTexto.setAttribute("aria-label", "Editar texto da tarefa");

        const selectCat = document.createElement("select");
        selectCat.className = "campo-controle tarefa-edicao-categoria";
        selectCat.setAttribute("aria-label", "Editar categoria da tarefa");
        preencherSelectCategorias(selectCat, tarefa.categoria || "geral");

        const inputNovaCat = document.createElement("input");
        inputNovaCat.type = "text";
        inputNovaCat.className = "campo-controle tarefa-edicao-nova-cat oculto";
        inputNovaCat.maxLength = 50;
        inputNovaCat.placeholder = "Nova categoria";
        inputNovaCat.setAttribute("aria-label", "Nome da nova categoria");

        selectCat.addEventListener("change", () => {
            const criandoNova = selectCat.value === VALOR_NOVA_CATEGORIA;
            inputNovaCat.classList.toggle("oculto", !criandoNova);
            if (criandoNova) {
                inputNovaCat.focus();
            }
        });

        campos.appendChild(inputTexto);
        campos.appendChild(selectCat);
        campos.appendChild(inputNovaCat);

        const botoes = document.createElement("div");
        botoes.className = "tarefa-edicao-botoes";

        const btnCancelar = document.createElement("button");
        btnCancelar.type = "button";
        btnCancelar.className = "btn btn-secundario btn-pequeno";
        btnCancelar.textContent = "Cancelar";

        const btnSalvar = document.createElement("button");
        btnSalvar.type = "submit";
        btnSalvar.className = "btn btn-primario btn-pequeno";
        btnSalvar.textContent = "Salvar";

        botoes.appendChild(btnCancelar);
        botoes.appendChild(btnSalvar);

        form.appendChild(campos);
        form.appendChild(botoes);
        li.appendChild(form);

        function cancelarEdicao() {
            const linhaRestaurada = criarElementoLinhaTarefa(tarefa, aoAtualizar);
            li.replaceWith(linhaRestaurada);
        }

        btnCancelar.addEventListener("click", cancelarEdicao);
        form.addEventListener("keydown", (evento) => {
            if (evento.key === "Escape") {
                cancelarEdicao();
            }
        });

        form.addEventListener("submit", async (evento) => {
            evento.preventDefault();

            const novoTexto = inputTexto.value.trim();
            if (!novoTexto) {
                UI.mostrarAviso("O texto da tarefa não pode ficar vazio.", "erro");
                inputTexto.focus();
                return;
            }

            let novaCategoria = selectCat.value;
            if (novaCategoria === VALOR_NOVA_CATEGORIA) {
                novaCategoria = inputNovaCat.value.trim();
                if (!novaCategoria) {
                    UI.mostrarAviso("Digite o nome da nova categoria.", "erro");
                    inputNovaCat.focus();
                    return;
                }
            }

            const categoriaNormalizada = novaCategoria.trim().toLowerCase();
            const textoMudou = novoTexto !== tarefa.textoTarefa;
            const categoriaMudou = categoriaNormalizada !== (tarefa.categoria || "").trim().toLowerCase();

            if (!textoMudou && !categoriaMudou) {
                cancelarEdicao();
                return;
            }

            try {
                UI.definirCarregandoBotao(btnSalvar, true, "Salvando...");

                if (textoMudou && categoriaMudou) {
                    await API.put(`/api/Tarefas/${tarefa.idTarefa}`, {
                        textoTarefa: novoTexto,
                        categoria: novaCategoria,
                        statusConclusao: Boolean(tarefa.statusConclusao)
                    });
                } else if (textoMudou) {
                    await API.patch(`/api/Tarefas/texto/${tarefa.idTarefa}`, {
                        textoTarefa: novoTexto
                    });
                } else {
                    await API.patch(`/api/Tarefas/categoria/${tarefa.idTarefa}`, {
                        categoria: novaCategoria
                    });
                }

                tarefa.textoTarefa = novoTexto;
                tarefa.categoria = categoriaNormalizada;
                notificarAtualizacao(aoAtualizar);
                UI.mostrarAviso("Tarefa atualizada!", "sucesso");
            } catch (erro) {
                UI.mostrarAviso(erro.message, "erro");
                UI.definirCarregandoBotao(btnSalvar, false);
            }
        });

        inputTexto.focus();
        inputTexto.select();
    }

    async function excluirTarefa(tarefa, aoAtualizar) {
        const confirmou = await UI.confirmar({
            titulo: "Excluir tarefa",
            mensagem: `Tem certeza de que deseja excluir "${tarefa.textoTarefa}"?`,
            textoConfirmar: "Excluir",
            textoCancelar: "Cancelar"
        });

        if (!confirmou) return;

        try {
            UI.mostrarCarregamento("Excluindo tarefa...");
            await API.delete(`/api/Tarefas/${tarefa.idTarefa}`);

            listaCompleta = listaCompleta.filter((item) => item.idTarefa !== tarefa.idTarefa);
            notificarAtualizacao(aoAtualizar);
            UI.mostrarAviso("Tarefa excluída com sucesso.", "sucesso");
        } catch (erro) {
            UI.mostrarAviso(erro.message, "erro");
        } finally {
            UI.esconderCarregamento();
        }
    }

    function fecharMenusAcoes(exceto = null) {
        document.querySelectorAll(".tarefa-acoes-envoltura.menu-aberto").forEach((el) => {
            if (el !== exceto) {
                el.classList.remove("menu-aberto");
            }
        });
    }

    function configurarFechamentoMenuAcoesMobile() {
        document.addEventListener("click", () => fecharMenusAcoes());
    }

    function configurarPesquisaEFiltros() {
        const inputPesquisa = document.getElementById("tarefas-pesquisa");
        const botoesFiltro = document.querySelectorAll(".filtro-btn[data-filtro]");

        inputPesquisa.addEventListener("input", () => {
            termoPesquisa = inputPesquisa.value;
            renderizarLista();
        });

        botoesFiltro.forEach((botao) => {
            botao.addEventListener("click", () => {
                filtroAtual = botao.dataset.filtro;
                botoesFiltro.forEach((b) => b.classList.toggle("ativo", b === botao));
                renderizarLista();
            });
        });
    }

    // ==========================================================================
    // CRIAÇÃO DE NOVA TAREFA (MODAL)
    // ==========================================================================

    function preencherSelectCategorias(selectEl, categoriaAtual = "") {
        const categorias = obterCategoriasDistintas();
        if (categoriaAtual && !categorias.includes(categoriaAtual)) {
            categorias.unshift(categoriaAtual);
        }

        selectEl.innerHTML = "";

        // Se ainda não existir nenhuma categoria nas tarefas, oferece "geral" como padrão
        const opcoes = categorias.length > 0 ? categorias : ["geral"];

        opcoes.forEach((cat) => {
            const option = document.createElement("option");
            option.value = cat;
            option.textContent = cat;
            selectEl.appendChild(option);
        });

        const optionNova = document.createElement("option");
        optionNova.value = VALOR_NOVA_CATEGORIA;
        optionNova.textContent = "+ Criar nova categoria...";
        selectEl.appendChild(optionNova);

        if (categoriaAtual) {
            selectEl.value = categoriaAtual;
        }
    }

    function configurarModalNovaTarefa() {
        const modal = document.getElementById("modal-nova-tarefa");
        const btnAbrir = document.getElementById("btn-abrir-nova-tarefa");
        const btnFechar = document.getElementById("btn-fechar-nova-tarefa");
        const btnCancelar = document.getElementById("btn-cancelar-nova-tarefa");
        const form = document.getElementById("form-nova-tarefa");

        const textoInput = document.getElementById("nova-tarefa-texto");
        const contadorTexto = document.getElementById("nova-tarefa-contador");
        const erroTexto = document.getElementById("erro-nova-tarefa-texto");

        const selectCategoria = document.getElementById("nova-tarefa-categoria-select");
        const grupoNovaCategoria = document.getElementById("grupo-nova-categoria");
        const inputNovaCategoria = document.getElementById("nova-tarefa-categoria-custom");
        const erroCategoria = document.getElementById("erro-nova-tarefa-categoria");
        const btnSalvar = document.getElementById("btn-salvar-nova-tarefa");

        function limparErros() {
            textoInput.classList.remove("invalido");
            erroTexto.textContent = "";
            erroTexto.classList.add("oculto");

            inputNovaCategoria.classList.remove("invalido");
            erroCategoria.textContent = "";
            erroCategoria.classList.add("oculto");
        }

        function abrirModal() {
            form.reset();
            limparErros();
            contadorTexto.textContent = "0 / 1000 caracteres";
            preencherSelectCategorias(selectCategoria);
            grupoNovaCategoria.classList.add("oculto");
            modal.classList.remove("oculto");
            textoInput.focus();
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

        textoInput.addEventListener("input", () => {
            contadorTexto.textContent = `${textoInput.value.length} / 1000 caracteres`;
            if (textoInput.value.trim()) {
                textoInput.classList.remove("invalido");
                erroTexto.classList.add("oculto");
            }
        });

        selectCategoria.addEventListener("change", () => {
            const criandoNova = selectCategoria.value === VALOR_NOVA_CATEGORIA;
            grupoNovaCategoria.classList.toggle("oculto", !criandoNova);
            if (criandoNova) {
                inputNovaCategoria.focus();
            } else {
                inputNovaCategoria.classList.remove("invalido");
                erroCategoria.classList.add("oculto");
            }
        });

        inputNovaCategoria.addEventListener("input", () => {
            if (inputNovaCategoria.value.trim()) {
                inputNovaCategoria.classList.remove("invalido");
                erroCategoria.classList.add("oculto");
            }
        });

        form.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            limparErros();

            const textoTarefa = textoInput.value.trim();
            if (!textoTarefa) {
                textoInput.classList.add("invalido");
                erroTexto.textContent = "Escreva a descrição da tarefa.";
                erroTexto.classList.remove("oculto");
                textoInput.focus();
                return;
            }

            let categoria = selectCategoria.value;
            if (categoria === VALOR_NOVA_CATEGORIA) {
                categoria = inputNovaCategoria.value.trim();
                if (!categoria) {
                    inputNovaCategoria.classList.add("invalido");
                    erroCategoria.textContent = "Digite o nome da nova categoria.";
                    erroCategoria.classList.remove("oculto");
                    inputNovaCategoria.focus();
                    return;
                }
            }

            try {
                UI.definirCarregandoBotao(btnSalvar, true, "Salvando...");

                const novaTarefa = await API.post("/api/Tarefas", {
                    textoTarefa,
                    categoria
                });

                listaCompleta.unshift(novaTarefa);
                notificarAtualizacao();
                fecharModal();
                UI.mostrarAviso("Tarefa criada com sucesso!", "sucesso");
            } catch (erro) {
                UI.mostrarAviso(erro.message, "erro");
            } finally {
                UI.definirCarregandoBotao(btnSalvar, false);
            }
        });
    }

    return {
        iniciar,
        carregarTarefas,
        obterTarefas,
        obterCategoriasDistintas,
        criarElementoLinhaTarefa,
        normalizarTexto,
        formatarData
    };
})();

document.addEventListener("DOMContentLoaded", () => {
    TAREFAS.iniciar();
});
