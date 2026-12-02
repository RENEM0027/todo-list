const tasks = [
  {
    id: "sample-1",
    title: "Review project requirements",
    completed: false,
  },
  {
    id: "sample-2",
    title: "Complete the HTML structure",
    completed: true,
  },
  {
    id: "sample-3",
    title: "Add responsive styles",
    completed: false,
  },
];

const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const taskStatus = document.querySelector("#task-status");
const totalCount = document.querySelector("#total-count");
const activeCount = document.querySelector("#active-count");
const completedCount = document.querySelector("#completed-count");
const taskForm = document.querySelector("#task-form");
const taskTitleInput = document.querySelector("#task-title");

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
  tasks.unshift({
    id: createUniqueId(),
    title: trimmedTitle,
    completed: false,
  });

  taskTitleInput.value = "";
  updateSummary();
  renderTasks();
  taskStatus.textContent = `Added task: ${trimmedTitle}`;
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

function createTaskRow(task) {
  const item = document.createElement("li");
  item.className = "task-item";
  item.dataset.taskId = task.id;

  if (task.completed) {
    item.classList.add("completed");
  }

  const checkbox = document.createElement("input");
  checkbox.className = "task-checkbox";
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.disabled = true;
  checkbox.setAttribute(
    "aria-label",
    task.completed
      ? `Mark ${task.title} as active`
      : `Mark ${task.title} as completed`,
  );

  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "edit-task";
  editButton.textContent = "Edit";
  editButton.disabled = true;
  editButton.setAttribute("aria-label", `Edit ${task.title}`);

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "delete-task";
  deleteButton.textContent = "Delete";
  deleteButton.disabled = true;
  deleteButton.setAttribute("aria-label", `Delete ${task.title}`);

  actions.append(editButton, deleteButton);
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

function renderTasks() {
  taskList.replaceChildren();

  if (tasks.length === 0) {
    emptyState.hidden = false;
    taskStatus.textContent = "No tasks.";
    return;
  }

  emptyState.hidden = true;

  const fragment = document.createDocumentFragment();
  tasks.forEach((task) => {
    fragment.append(createTaskRow(task));
  });

  taskList.append(fragment);
  taskStatus.textContent = `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"} shown.`;
}

updateSummary();
renderTasks();