const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const tasksStore = require('./src/tasksStore');

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 600,
    minWidth: 700,
    minHeight: 480,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  ipcMain.handle('tasks:list', async () => {
    return tasksStore.getAllTasks();
  });

  ipcMain.handle('tasks:add', async (_event, { text, priority }) => {
    return tasksStore.addTask({ text, priority });
  });

  ipcMain.handle('tasks:update', async (_event, { id, patch }) => {
    return tasksStore.updateTask(id, patch);
  });

  ipcMain.handle('tasks:delete', async (_event, { id }) => {
    return tasksStore.deleteTask(id);
  });

  ipcMain.handle('tasks:deleteAllCompleted', async () => {
    return tasksStore.deleteAllCompleted();
  });

  createWindow();
});

app.on('window-all-closed', () => {
  // On Windows/macOS we generally quit when all windows are closed.
  // Keeping it explicit makes behavior predictable.
  if (process.platform !== 'darwin') app.quit();
});

