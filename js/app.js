const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const taskStatus = document.querySelector("#task-status");
const totalCount = document.querySelector("#total-count");
const activeCount = document.querySelector("#active-count");
const completedCount = document.querySelector("#completed-count");
const taskForm = document.querySelector("#task-form");
const taskTitleInput = document.querySelector("#task-title");
const filterControls = document.querySelectorAll("[data-filter]");
const STORAGE_KEY = "ngogaTodoTasks";

let tasks = [];
let currentFilter = "all";
let editingTaskId = null;

function isValidIsoDate(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function isValidTask(task) {
  return (
    task !== null &&
    typeof task === "object" &&
    typeof task.id === "string" &&
    task.id.trim() !== "" &&
    typeof task.title === "string" &&
    task.title.trim() !== "" &&
    typeof task.completed === "boolean" &&
    isValidIsoDate(task.createdAt) &&
    isValidIsoDate(task.updatedAt)
  );
}

function recoverInvalidTasks(message) {
  tasks = [];

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Could not remove invalid saved tasks:", error);
  }

  taskStatus.textContent = message;
}

function loadTasks() {
  let storedTasks;

  try {
    storedTasks = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error("Could not access localStorage:", error);
    recoverInvalidTasks(
      "Browser storage is unavailable. Tasks will remain available only for this session.",
    );
    return;
  }

  if (storedTasks === null) {
    tasks = [];
    return;
  }

  try {
    const parsedTasks = JSON.parse(storedTasks);

    if (
      !Array.isArray(parsedTasks) ||
      !parsedTasks.every(isValidTask)
    ) {
      recoverInvalidTasks(
        "Saved tasks were invalid. Starting with an empty task list.",
      );
      return;
    }

    tasks = parsedTasks;
  } catch (error) {
    console.error("Could not parse saved tasks:", error);
    recoverInvalidTasks(
      "Saved tasks could not be read. Starting with an empty task list.",
    );
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    console.error("Could not save tasks:", error);
    taskStatus.textContent =
      "The task changed, but browser storage could not save it.";
    return false;
  }
}

function createUniqueId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function addTask(title) {
  const trimmedTitle = title.trim();

  if (trimmedTitle === "") {
    taskTitleInput.setCustomValidity("Enter a task title.");
    taskStatus.textContent = "Task title cannot be blank.";
    taskTitleInput.reportValidity();
    taskTitleInput.focus();
    return false;
  }

  taskTitleInput.setCustomValidity("");
  const timestamp = new Date().toISOString();
  tasks.unshift({
    id: createUniqueId(),
    title: trimmedTitle,
    completed: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  taskTitleInput.value = "";
  const saved = saveTasks();
  updateSummary();
  renderTasks();
  taskStatus.textContent = saved
    ? `Added task: ${trimmedTitle}`
    : "The task changed, but browser storage could not save it.";
  taskTitleInput.focus();
  return true;
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask(taskTitleInput.value);
});

taskTitleInput.addEventListener("input", () => {
  taskTitleInput.setCustomValidity("");
});

function setFilter(filter) {
  if (!["all", "active", "completed"].includes(filter)) {
    return;
  }

  currentFilter = filter;

  filterControls.forEach((control) => {
    control.setAttribute(
      "aria-pressed",
      String(control.dataset.filter === currentFilter),
    );
  });

  renderTasks();
}

filterControls.forEach((control) => {
  control.addEventListener("click", () => {
    setFilter(control.dataset.filter);
  });
});

function toggleTask(id) {
  const task = tasks.find((item) => item.id === id);

  if (!task) {
    taskStatus.textContent = "That task could not be found.";
    return;
  }

  task.completed = !task.completed;
  task.updatedAt = new Date().toISOString();

  const saved = saveTasks();
  updateSummary();
  renderTasks();
  taskStatus.textContent = saved
    ? `${task.title} marked ${task.completed ? "completed" : "active"}`
    : `${task.title} changed, but browser storage could not save it.`;
}

function saveTaskEdits(task, title, completed) {
  const trimmedTitle = title.trim();

  if (trimmedTitle === "") {
    taskStatus.textContent = "Task title cannot be blank.";
    return false;
  }

  task.title = trimmedTitle;
  task.completed = completed;
  task.updatedAt = new Date().toISOString();
  editingTaskId = null;

  const saved = saveTasks();
  updateSummary();
  renderTasks();
  taskStatus.textContent = saved
    ? `Updated task: ${task.title}`
    : "The task changed, but browser storage could not save it.";
  return true;
}

function deleteTask(task) {
  const confirmed = window.confirm(
    `Delete "${task.title}"? This action cannot be undone.`,
  );

  if (!confirmed) {
    return;
  }

  tasks = tasks.filter((item) => item.id !== task.id);

  const saved = saveTasks();
  updateSummary();
  renderTasks();
  taskStatus.textContent = saved
    ? `Deleted task: ${task.title}`
    : "The task was deleted, but browser storage could not save the change.";
}

function createTaskRow(task) {
  const item = document.createElement("li");
  item.className = "task-item";
  item.dataset.taskId = task.id;

  if (task.completed) {
    item.classList.add("completed");
  }

  if (editingTaskId === task.id) {
    item.classList.add("is-editing");

    const editForm = document.createElement("form");
    editForm.className = "task-edit-form";

    const titleInput = document.createElement("input");
    titleInput.className = "task-edit-input";
    titleInput.type = "text";
    titleInput.value = task.title;
    titleInput.required = true;
    titleInput.setAttribute("aria-label", `Title for ${task.title}`);

    const statusSelect = document.createElement("select");
    statusSelect.className = "task-edit-status";
    statusSelect.setAttribute("aria-label", `Status for ${task.title}`);

    const activeOption = document.createElement("option");
    activeOption.value = "active";
    activeOption.textContent = "Active";

    const completedOption = document.createElement("option");
    completedOption.value = "completed";
    completedOption.textContent = "Completed";
    statusSelect.append(activeOption, completedOption);
    statusSelect.value = task.completed ? "completed" : "active";

    const editActions = document.createElement("div");
    editActions.className = "task-edit-actions";

    const saveButton = document.createElement("button");
    saveButton.type = "submit";
    saveButton.textContent = "Save";

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";
    cancelButton.addEventListener("click", () => {
      editingTaskId = null;
      renderTasks();
      taskStatus.textContent = "Task editing canceled.";
    });

    editActions.append(saveButton, cancelButton);
    editForm.append(titleInput, statusSelect, editActions);
    editForm.addEventListener("submit", (event) => {
      event.preventDefault();
      saveTaskEdits(task, titleInput.value, statusSelect.value === "completed");
    });

    item.append(editForm);
    return item;
  }

  const checkbox = document.createElement("input");
  checkbox.className = "task-checkbox";
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute(
    "aria-label",
    task.completed
      ? `Mark ${task.title} as active`
      : `Mark ${task.title} as completed`,
  );
  checkbox.addEventListener("change", () => {
    toggleTask(task.id);
  });

  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "edit-task";
  editButton.textContent = "Edit";
  editButton.setAttribute("aria-label", `Edit ${task.title}`);
  editButton.addEventListener("click", () => {
    editingTaskId = task.id;
    renderTasks();
    const editInput = taskList.querySelector(".task-edit-input");
    editInput.focus();
    editInput.select();
  });

  const toggleButton = document.createElement("button");
  toggleButton.type = "button";
  toggleButton.className = "toggle-task";
  toggleButton.textContent = task.completed
    ? "Mark as Active"
    : "Mark as Completed";
  toggleButton.setAttribute(
    "aria-label",
    task.completed
      ? `Mark ${task.title} as active`
      : `Mark ${task.title} as completed`,
  );
  toggleButton.addEventListener("click", () => {
    toggleTask(task.id);
  });

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "delete-task";
  deleteButton.textContent = "Delete";
  deleteButton.setAttribute("aria-label", `Delete ${task.title}`);
  deleteButton.addEventListener("click", () => {
    deleteTask(task);
  });

  actions.append(toggleButton, editButton, deleteButton);
  item.append(checkbox, title, actions);

  return item;
}

function updateSummary() {
  const activeTasks = tasks.filter((task) => !task.completed).length;
  const completedTasks = tasks.filter((task) => task.completed).length;

  totalCount.textContent = String(tasks.length);
  activeCount.textContent = String(activeTasks);
  completedCount.textContent = String(completedTasks);
}

function getVisibleTasks() {
  if (currentFilter === "active") {
    return tasks.filter((task) => !task.completed);
  }

  if (currentFilter === "completed") {
    return tasks.filter((task) => task.completed);
  }

  return tasks;
}

function renderTasks() {
  taskList.replaceChildren();
  const visibleTasks = getVisibleTasks();

  if (tasks.length === 0) {
    emptyState.hidden = false;
    emptyState.textContent = "No tasks yet.";
    if (taskStatus.textContent === "") {
      taskStatus.textContent = "No tasks.";
    }
    return;
  }

  if (visibleTasks.length === 0) {
    emptyState.hidden = false;
    emptyState.textContent =
      currentFilter === "active"
        ? "No active tasks match this filter."
        : "No completed tasks match this filter.";
    taskStatus.textContent = `No ${currentFilter} tasks to show.`;
    return;
  }

  emptyState.hidden = true;
  emptyState.textContent = "No tasks yet.";

  const fragment = document.createDocumentFragment();
  visibleTasks.forEach((task) => {
    fragment.append(createTaskRow(task));
  });

  taskList.append(fragment);
  taskStatus.textContent = `${visibleTasks.length} ${visibleTasks.length === 1 ? "task" : "tasks"} shown.`;
}

loadTasks();
updateSummary();
renderTasks();