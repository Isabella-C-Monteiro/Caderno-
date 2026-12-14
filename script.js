const TASKS_STORAGE_KEY = "caderno.tasks.v1";
const CATEGORIES_STORAGE_KEY = "caderno.categories.v1";

const DEFAULT_CATEGORIES = [
  { name: "Estudos", color: "#2f6f5e" },
  { name: "Trabalho", color: "#3d7ea6" },
  { name: "Pessoal", color: "#c96a4b" }
];

const CATEGORY_PALETTE = ["#2f6f5e", "#3d7ea6", "#c96a4b", "#8a6d3b", "#6b5b95", "#4f772d"];

const elements = {
  taskList: document.querySelector("#taskList"),
  emptyState: document.querySelector("#emptyState"),
  modal: document.querySelector("#taskModal"),
  form: document.querySelector("#taskForm"),
  title: document.querySelector("#taskTitle"),
  description: document.querySelector("#taskDescription"),
  category: document.querySelector("#taskCategory"),
  categoryList: document.querySelector("#categoryList"),
  priority: document.querySelector("#taskPriority"),
  due: document.querySelector("#taskDue"),
  id: document.querySelector("#taskId"),
  search: document.querySelector("#searchInput"),
  sort: document.querySelector("#sortSelect"),
  toast: document.querySelector("#toast")
};

let tasks = normalizeTasks(loadFromStorage(TASKS_STORAGE_KEY, []));
let categories = normalizeCategories(loadFromStorage(CATEGORIES_STORAGE_KEY, DEFAULT_CATEGORIES));
let currentView = "all";
let currentFilter = "all";
let selectedCategory = null;
let toastTimer;
let lastFocusedElement = null;

function normalizeTasks(value) {
  if (!Array.isArray(value)) return [];

  return value
    .filter(task => task && typeof task === "object"
      && typeof task.id === "string"
      && typeof task.title === "string"
      && task.title.trim())
    .map(task => ({
      id: task.id,
      title: task.title.trim().slice(0, 90),
      description: typeof task.description === "string" ? task.description.slice(0, 240) : "",
      category: typeof task.category === "string" && task.category.trim() ? task.category : "Estudos",
      priority: ["high", "medium", "low"].includes(task.priority) ? task.priority : "medium",
      dueDate: typeof task.dueDate === "string" ? task.dueDate : "",
      completed: Boolean(task.completed),
      createdAt: Number.isFinite(Number(task.createdAt)) ? Number(task.createdAt) : Date.now()
    }));
}

function normalizeCategories(value) {
  if (!Array.isArray(value)) return [...DEFAULT_CATEGORIES];

  const validCategories = value
    .filter(category => category && typeof category.name === "string" && category.name.trim())
    .map(category => ({
      name: category.name.trim().slice(0, 24),
      color: typeof category.color === "string" && /^#[0-9a-f]{6}$/i.test(category.color)
        ? category.color
        : CATEGORY_PALETTE[0]
    }));

  return validCategories.length ? validCategories : [...DEFAULT_CATEGORIES];
}

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Erro ao ler ${key} do localStorage:`, error);
    return fallback;
  }
}

function saveTasks() {
  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Não foi possível salvar as tarefas:", error);
    showToast("Não foi possível salvar. Verifique o armazenamento do navegador.");
  }
}

function saveCategories() {
  try {
    localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
  } catch (error) {
    console.error("Não foi possível salvar as categorias:", error);
    showToast("Não foi possível salvar a categoria.");
  }
}

function makeId() {
  return window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getLocalTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(`${dateString}T12:00:00`);
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(date);
}

function isOverdue(task) {
  if (!task.dueDate || task.completed) return false;
  return task.dueDate < getLocalTodayISO();
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2400);
}

function renderCategories() {
  elements.categoryList.innerHTML = "";
  elements.category.innerHTML = "";

  categories.forEach(cat => {
    const button = document.createElement("button");
    button.className = `category-item${selectedCategory === cat.name ? " active" : ""}`;
    button.dataset.category = cat.name;

    const dot = document.createElement("span");
    dot.className = "category-dot";
    dot.style.backgroundColor = cat.color;

    button.append(dot, document.createTextNode(cat.name));
    button.addEventListener("click", () => setView("all", cat.name));
    elements.categoryList.append(button);

    elements.category.add(new Option(cat.name, cat.name));
  });
}

function openModal(task = null) {
  lastFocusedElement = document.activeElement;
  elements.form.reset();
  elements.id.value = task?.id || "";
  document.querySelector("#modalTitle").textContent = task ? "Editar tarefa" : "Nova tarefa";
  document.querySelector("#saveTaskBtn").textContent = task ? "Salvar alterações" : "Salvar tarefa";

  if (task) {
    elements.title.value = task.title;
    elements.description.value = task.description || "";
    elements.category.value = task.category;
    elements.priority.value = task.priority;
    elements.due.value = task.dueDate || "";
  } else if (selectedCategory) {
    elements.category.value = selectedCategory;
  }

  elements.modal.classList.add("open");
  elements.modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  setTimeout(() => elements.title.focus(), 0);
}

function closeModal() {
  if (!elements.modal.classList.contains("open")) return;

  elements.modal.classList.remove("open");
  elements.modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");

  if (lastFocusedElement instanceof HTMLElement && lastFocusedElement.isConnected) {
    lastFocusedElement.focus();
  }
}

function getVisibleTasks() {
  const query = elements.search.value.trim().toLocaleLowerCase("pt-BR");
  const today = getLocalTodayISO();

  const result = tasks.filter(task => {
    const searchable = `${task.title} ${task.description || ""} ${task.category}`.toLocaleLowerCase("pt-BR");
    const matchesQuery = searchable.includes(query);
    const matchesCategory = !selectedCategory || task.category === selectedCategory;
    const matchesFilter =
      currentFilter === "all" ||
      (currentFilter === "completed" ? task.completed : !task.completed);

    let matchesView = true;
    if (currentView === "today") matchesView = task.dueDate === today;
    if (currentView === "upcoming") matchesView = Boolean(task.dueDate && task.dueDate > today && !task.completed);

    return matchesQuery && matchesCategory && matchesFilter && matchesView;
  });

  const sort = elements.sort.value;
  result.sort((a, b) => {
    if (sort === "due") {
      return (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31");
    }
    if (sort === "priority") {
      const weight = { high: 0, medium: 1, low: 2 };
      return weight[a.priority] - weight[b.priority];
    }
    return b.createdAt - a.createdAt;
  });

  return result;
}

function renderStats() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const pending = total - completed;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const today = getLocalTodayISO();

  document.querySelector("#totalStat").textContent = total;
  document.querySelector("#pendingStat").textContent = pending;
  document.querySelector("#completedStat").textContent = completed;
  document.querySelector("#progressStat").textContent = `${percent}%`;
  document.querySelector("#progressBar").style.width = `${percent}%`;
  document.querySelector("#progressCaption").textContent = total
    ? `${completed} de ${total} concluídas`
    : "Nenhuma tarefa ainda";

  document.querySelector("#allCount").textContent = total;
  document.querySelector("#todayCount").textContent = tasks.filter(task => task.dueDate === today).length;
}

function createActionButton(label, svgMarkup, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.innerHTML = svgMarkup;
  button.addEventListener("click", onClick);
  return button;
}

function renderTasks() {
  const visibleTasks = getVisibleTasks();
  elements.taskList.innerHTML = "";

  document.querySelector("#resultsCount").textContent =
    `${visibleTasks.length} ${visibleTasks.length === 1 ? "tarefa" : "tarefas"}`;
  elements.emptyState.classList.toggle("visible", visibleTasks.length === 0);

  visibleTasks.forEach(task => {
    const row = document.createElement("article");
    row.className = "task-row";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Marcar ${task.title} como ${task.completed ? "pendente" : "concluída"}`);
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const main = document.createElement("div");
    main.className = "task-main";

    const title = document.createElement("div");
    title.className = `task-title${task.completed ? " done" : ""}`;
    title.textContent = task.title;
    main.append(title);

    if (task.description) {
      const description = document.createElement("div");
      description.className = "task-description";
      description.textContent = task.description;
      main.append(description);
    }

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const category = document.createElement("span");
    category.className = "tag";
    category.textContent = task.category;

    const priority = document.createElement("span");
    priority.className = `priority ${task.priority}`;
    priority.textContent = { high: "Alta", medium: "Média", low: "Baixa" }[task.priority];

    meta.append(category, priority);

    const due = document.createElement("span");
    due.className = `due-date${isOverdue(task) ? " overdue" : ""}`;
    due.textContent = task.dueDate
      ? `${isOverdue(task) ? "Atrasada · " : ""}${formatDate(task.dueDate)}`
      : "Sem prazo";

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = createActionButton(
      `Editar ${task.title}`,
      `<svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" fill="none" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
      () => openModal(task)
    );

    const deleteBtn = createActionButton(
      `Excluir ${task.title}`,
      `<svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" fill="none" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>`,
      () => deleteTask(task.id)
    );

    actions.append(editBtn, deleteBtn);
    row.append(checkbox, main, meta, due, actions);
    elements.taskList.append(row);
  });
}

function render() {
  renderCategories();
  renderStats();
  renderTasks();
}

function toggleTask(id) {
  tasks = tasks.map(task => (task.id === id ? { ...task, completed: !task.completed } : task));
  saveTasks();
  render();
  showToast("Status atualizado.");
}

function deleteTask(id) {
  const task = tasks.find(item => item.id === id);
  if (!task || !window.confirm(`Excluir "${task.title}"?`)) return;
  tasks = tasks.filter(item => item.id !== id);
  saveTasks();
  render();
  showToast("Tarefa removida.");
}

function setView(view, category = null) {
  currentView = view;
  selectedCategory = category;
  currentFilter = view === "completed" ? "completed" : "all";

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active", !category && button.dataset.view === view);
  });

  document.querySelectorAll(".category-item").forEach(button => {
    button.classList.toggle("active", button.dataset.category === category);
  });

  document.querySelectorAll(".filter-chip").forEach(button => {
    button.classList.toggle("selected", button.dataset.filter === currentFilter);
  });

  const labels = {
    all: ["Todas as tarefas", "Acompanhe prazos, prioridades e o andamento das suas atividades.", "Lista de atividades", "Filtre por status ou busque por palavra-chave."],
    today: ["Para hoje", "Tarefas com entrega prevista para a data de hoje.", "Entregas de hoje", "Atividades programadas para hoje."],
    upcoming: ["Próximas tarefas", "Compromissos futuros organizados por prazo.", "Próximas atividades", "Tarefas pendentes com data futura."],
    completed: ["Concluídas", "Histórico de tarefas já finalizadas.", "Tarefas concluídas", "Atividades marcadas como concluídas."]
  };

  const info = category
    ? [category, `Tarefas vinculadas à categoria ${category}.`, category, "Filtre ou ordene os itens desta categoria."]
    : labels[view];

  document.querySelector("#breadcrumbTitle").textContent = info[0];
  document.querySelector("#pageTitle").textContent = info[0];
  document.querySelector("#pageSubtitle").textContent = info[1];
  document.querySelector("#listHeading").textContent = info[2];
  document.querySelector("#listDescription").textContent = info[3];
  document.querySelector("#sidebar").classList.remove("open");

  renderTasks();
}

elements.form.addEventListener("submit", event => {
  event.preventDefault();
  const title = elements.title.value.trim();
  if (!title) return;

  const id = elements.id.value;
  const existing = tasks.find(task => task.id === id);

  const taskData = {
    id: id || makeId(),
    title,
    description: elements.description.value.trim(),
    category: elements.category.value,
    priority: elements.priority.value,
    dueDate: elements.due.value,
    completed: existing?.completed || false,
    createdAt: existing?.createdAt || Date.now()
  };

  if (existing) {
    tasks = tasks.map(task => (task.id === id ? taskData : task));
    showToast("Tarefa atualizada.");
  } else {
    tasks.unshift(taskData);
    showToast("Tarefa adicionada.");
  }

  saveTasks();
  closeModal();
  render();
});

document.querySelector("#newTaskBtn").addEventListener("click", () => openModal());
document.querySelector("#emptyNewTaskBtn").addEventListener("click", () => openModal());
document.querySelector("#closeModal").addEventListener("click", closeModal);
document.querySelector("#cancelModal").addEventListener("click", closeModal);

elements.modal.addEventListener("click", event => {
  if (event.target === elements.modal) closeModal();
});

document.addEventListener("keydown", event => {
  if (!elements.modal.classList.contains("open")) return;

  if (event.key === "Escape") {
    event.preventDefault();
    closeModal();
    return;
  }

  if (event.key === "Tab") {
    const focusableElements = [...elements.modal.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )].filter(element => element.offsetParent !== null);

    if (!focusableElements.length) {
      event.preventDefault();
      elements.modal.querySelector('[role="dialog"]').focus();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  }
});

elements.search.addEventListener("input", renderTasks);
elements.sort.addEventListener("change", renderTasks);

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => setView(button.dataset.view));
});

document.querySelectorAll(".filter-chip").forEach(button => {
  button.addEventListener("click", () => {
    // "Concluídas" no menu lateral já aplica um filtro de status.
    // Se a pessoa escolher outro status, volta para a lista geral para
    // evitar combinar filtros incompatíveis.
    if (currentView === "completed") {
      setView("all");
    }

    currentFilter = button.dataset.filter;
    document.querySelectorAll(".filter-chip").forEach(item => {
      item.classList.toggle("selected", item === button);
    });
    renderTasks();
  });
});

document.querySelector("#addCategoryBtn").addEventListener("click", () => {
  const name = window.prompt("Nome da nova categoria:");
  if (!name || !name.trim()) return;

  const cleanName = name.trim().slice(0, 24);
  const exists = categories.some(cat => cat.name.toLowerCase() === cleanName.toLowerCase());
  if (exists) {
    showToast("Essa categoria já existe.");
    return;
  }

  const color = CATEGORY_PALETTE[categories.length % CATEGORY_PALETTE.length];
  categories.push({ name: cleanName, color });
  saveCategories();
  renderCategories();
  showToast("Categoria criada.");
});

document.querySelector("#mobileMenu").addEventListener("click", () => {
  document.querySelector("#sidebar").classList.toggle("open");
});

document.querySelector("#todayDate").textContent = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "2-digit",
  month: "long"
}).format(new Date());

render();
