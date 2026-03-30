const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  listTasks: () => ipcRenderer.invoke('tasks:list'),
  addTask: (payload) => ipcRenderer.invoke('tasks:add', payload),
  updateTask: (payload) => ipcRenderer.invoke('tasks:update', payload),
  deleteTask: (payload) => ipcRenderer.invoke('tasks:delete', payload),
  deleteAllCompleted: () => ipcRenderer.invoke('tasks:deleteAllCompleted'),
});

