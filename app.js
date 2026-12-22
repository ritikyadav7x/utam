const promptForm = document.querySelector("#prompt-form");
const promptInput = document.querySelector("#prompt");
const taskContent = document.querySelector("#task-content");
const activityList = document.querySelector("#activity-list");
const clearActivityButton = document.querySelector("#clear-activity");

function formatTime(date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function showEmptyActivity() {
  activityList.replaceChildren();
  const emptyState = document.createElement("div");
  emptyState.className = "activity-empty";

  const icon = document.createElement("span");
  icon.className = "activity-empty-line";
  icon.setAttribute("aria-hidden", "true");

  const title = document.createElement("p");
  title.textContent = "Nothing to report just yet.";

  const description = document.createElement("span");
  description.textContent = "Task updates will show up here.";

  emptyState.append(icon, title, description);
  activityList.append(emptyState);
  clearActivityButton.hidden = true;
}

function addActivity(prompt, date) {
  const entry = document.createElement("div");
  entry.className = "activity-entry";

  const icon = document.createElement("span");
  icon.className = "activity-entry-icon";
  icon.textContent = "✦";
  icon.setAttribute("aria-hidden", "true");

  const copy = document.createElement("div");
  copy.className = "activity-entry-copy";

  const message = document.createElement("p");
  message.textContent = `Task added: ${prompt}`;

  const time = document.createElement("time");
  time.dateTime = date.toISOString();
  time.textContent = `${formatTime(date)} · Saved in this preview`;

  copy.append(message, time);
  entry.append(icon, copy);
  if (activityList.querySelector(".activity-empty")) {
    activityList.replaceChildren();
  }
  activityList.prepend(entry);
  clearActivityButton.hidden = false;
}

promptForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const prompt = promptInput.value.trim();

  if (!prompt) {
    promptInput.focus();
    return;
  }

  const task = document.createElement("p");
  task.className = "task-summary";
  task.textContent = prompt;
  taskContent.replaceChildren(task);
  addActivity(prompt, new Date());
  promptInput.value = "";
  promptInput.focus();
});

clearActivityButton.addEventListener("click", showEmptyActivity);
