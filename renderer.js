const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

const taskForm = document.getElementById('taskForm');
const taskText = document.getElementById('taskText');
const taskPriority = document.getElementById('taskPriority');
const addBtn = document.getElementById('addBtn');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');
const statusEl = document.getElementById('status');
const taskList = document.getElementById('taskList');

function setStatus(message) {
  statusEl.textContent = message || '';
}

function priorityRank(priority) {
  if (priority === 'high') return 0;
  if (priority === 'medium') return 1;
  return 2; // low
}

function sortTasks(tasks) {
  // Incomplete first, then highest priority, then newest first.
  return [...tasks].sort((a, b) => {
    const ac = a.completed ? 1 : 0;
    const bc = b.completed ? 1 : 0;
    if (ac !== bc) return ac - bc;
    const pr = priorityRank(a.priority) - priorityRank(b.priority);
    if (pr !== 0) return pr;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
}

function createPrioritySelect(currentValue) {
  const select = document.createElement('select');
  select.className = 'edit-priority';

  for (const p of ['low', 'medium', 'high']) {
    const opt = document.createElement('option');
    opt.value = p;
    opt.textContent = PRIORITY_LABELS[p];
    if (p === currentValue) opt.selected = true;
    select.appendChild(opt);
  }

  return select;
}

function renderTasks(tasks) {
  taskList.innerHTML = '';
  const sorted = sortTasks(tasks);

  if (sorted.length === 0) {
    setStatus('No tasks yet. Add one above.');
    return;
  }

  setStatus('');

  for (const task of sorted) {
    const li = document.createElement('li');
    li.className = `task ${task.completed ? 'completed' : ''}`;
    li.dataset.id = task.id;

    const badgeClass = task.priority || 'medium';

    const top = document.createElement('div');
    top.className = 'task-top';

    const main = document.createElement('div');
    main.className = 'task-main';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-check';
    checkbox.checked = !!task.completed;

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.text;

    const badge = document.createElement('span');
    badge.className = `badge ${badgeClass}`;
    badge.textContent = PRIORITY_LABELS[badgeClass] || badgeClass;

    main.appendChild(checkbox);
    main.appendChild(text);
    main.appendChild(badge);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'edit-btn';
    editBtn.textContent = 'Edit';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-btn danger';
    deleteBtn.textContent = 'Delete';

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    top.appendChild(main);
    top.appendChild(actions);

    const editWrap = document.createElement('div');
    editWrap.className = 'edit';

    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.className = 'edit-text';
    editInput.value = task.text;

    const editPrioritySelect = createPrioritySelect(task.priority);

    const editActions = document.createElement('div');
    editActions.className = 'edit-actions';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'save-btn';
    saveBtn.textContent = 'Save';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'cancel-btn secondary';
    cancelBtn.textContent = 'Cancel';

    editActions.appendChild(saveBtn);
    editActions.appendChild(cancelBtn);

    editWrap.appendChild(editInput);
    editWrap.appendChild(editPrioritySelect);
    editWrap.appendChild(editActions);

    // Checkbox toggle updates completion state.
    checkbox.addEventListener('change', async () => {
      try {
        await window.electronAPI.updateTask({ id: task.id, patch: { completed: checkbox.checked } });
        await refreshTasks();
      } catch (err) {
        setStatus(`Failed to update task: ${err?.message || err}`);
        checkbox.checked = !checkbox.checked; // revert local UI
      }
    });

    // Toggle editing mode.
    editBtn.addEventListener('click', () => {
      li.classList.add('editing');
      editInput.focus();
      editInput.select();
    });

    cancelBtn.addEventListener('click', () => {
      li.classList.remove('editing');
    });

    saveBtn.addEventListener('click', async () => {
      const nextText = (editInput.value || '').trim();
      if (!nextText) {
        setStatus('Task text cannot be empty.');
        editInput.focus();
        return;
      }

      try {
        await window.electronAPI.updateTask({
          id: task.id,
          patch: { text: nextText, priority: editPrioritySelect.value },
        });
        li.classList.remove('editing');
        await refreshTasks();
      } catch (err) {
        setStatus(`Failed to save changes: ${err?.message || err}`);
      }
    });

    deleteBtn.addEventListener('click', async () => {
      const ok = window.confirm('Delete this task?');
      if (!ok) return;
      try {
        await window.electronAPI.deleteTask({ id: task.id });
        await refreshTasks();
      } catch (err) {
        setStatus(`Failed to delete: ${err?.message || err}`);
      }
    });

    li.appendChild(top);
    li.appendChild(editWrap);

    taskList.appendChild(li);
  }
}

async function refreshTasks() {
  const tasks = await window.electronAPI.listTasks();
  renderTasks(tasks);
}

taskText.addEventListener('input', () => {
  const hasText = (taskText.value || '').trim().length > 0;
  addBtn.disabled = !hasText;
});

taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const text = (taskText.value || '').trim();
  if (!text) return;

  const priority = taskPriority.value;

  try {
    addBtn.disabled = true;
    await window.electronAPI.addTask({ text, priority });
    taskText.value = '';
    taskPriority.value = 'medium';
    addBtn.disabled = true;
    await refreshTasks();
    setStatus('Task added.');
  } catch (err) {
    setStatus(`Failed to add task: ${err?.message || err}`);
  } finally {
    addBtn.disabled = (taskText.value || '').trim().length === 0;
  }
});

clearCompletedBtn.addEventListener('click', async () => {
  const ok = window.confirm('Clear all completed tasks?');
  if (!ok) return;

  try {
    await window.electronAPI.deleteAllCompleted();
    await refreshTasks();
    setStatus('Completed tasks cleared.');
  } catch (err) {
    setStatus(`Failed to clear completed tasks: ${err?.message || err}`);
  }
});

// Initial load.
addBtn.disabled = true;
refreshTasks().catch((err) => {
  setStatus(`Failed to load tasks: ${err?.message || err}`);
});

