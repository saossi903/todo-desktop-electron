const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const PRIORITIES = ['low', 'medium', 'high'];

let storeLock = Promise.resolve();

function withStoreLock(work) {
  // Simple queue to avoid overlapping read/modify/write cycles via IPC.
  const run = () => Promise.resolve().then(work);
  const next = storeLock.then(run, run);
  storeLock = next.catch(() => {});
  return next;
}

function getTasksFilePath() {
  // Called only after Electron is up (main process).
  return path.join(app.getPath('userData'), 'tasks.json');
}

function normalizePriority(p) {
  const v = (p ?? '').toString().trim().toLowerCase();
  return PRIORITIES.includes(v) ? v : 'medium';
}

function createId() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function readTasksSync() {
  const file = getTasksFilePath();
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch (err) {
    // If file doesn't exist or is invalid, treat it as empty.
    return [];
  }
}

async function writeTasksAsync(tasks) {
  const file = getTasksFilePath();
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  await fs.promises.writeFile(file, JSON.stringify(tasks, null, 2), 'utf8');
}

async function getAllTasks() {
  // Reads are fine without lock; writes are serialized.
  return readTasksSync();
}

async function addTask({ text, priority }) {
  const taskText = (text ?? '').toString().trim();
  if (!taskText) throw new Error('Task text is required.');

  const normalizedPriority = normalizePriority(priority);

  return withStoreLock(async () => {
    const tasks = readTasksSync();
    const now = Date.now();

    const newTask = {
      id: createId(),
      text: taskText,
      priority: normalizedPriority,
      completed: false,
      createdAt: now,
      updatedAt: now,
    };

    tasks.push(newTask);
    await writeTasksAsync(tasks);
    return newTask;
  });
}

async function updateTask(id, patch) {
  if (!id) throw new Error('Task id is required.');
  const safePatch = patch ?? {};

  return withStoreLock(async () => {
    const tasks = readTasksSync();
    const idx = tasks.findIndex((t) => t && t.id === id);
    if (idx === -1) throw new Error('Task not found.');

    const task = tasks[idx];

    if (safePatch.text !== undefined) {
      const nextText = (safePatch.text ?? '').toString().trim();
      if (!nextText) throw new Error('Task text cannot be empty.');
      task.text = nextText;
    }

    if (safePatch.priority !== undefined) {
      task.priority = normalizePriority(safePatch.priority);
    }

    if (safePatch.completed !== undefined) {
      task.completed = !!safePatch.completed;
    }

    task.updatedAt = Date.now();
    tasks[idx] = task;

    await writeTasksAsync(tasks);
    return task;
  });
}

async function deleteTask(id) {
  if (!id) throw new Error('Task id is required.');

  return withStoreLock(async () => {
    const tasks = readTasksSync();
    const next = tasks.filter((t) => t && t.id !== id);
    await writeTasksAsync(next);
    return { deleted: tasks.length !== next.length };
  });
}

async function deleteAllCompleted() {
  return withStoreLock(async () => {
    const tasks = readTasksSync();
    const next = tasks.filter((t) => t && !t.completed);
    await writeTasksAsync(next);
    return next;
  });
}

module.exports = {
  getAllTasks,
  addTask,
  updateTask,
  deleteTask,
  deleteAllCompleted,
};

