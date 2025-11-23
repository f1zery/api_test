const { contextBridge, ipcRenderer } = require('electron');

// Безопасный API мост между процессами
contextBridge.exposeInMainWorld('electronAPI', {
  // Приложение
  app: {
    getVersion: () => ipcRenderer.invoke('app:get-version'),
    getPlatform: () => ipcRenderer.invoke('app:get-platform')
  },
  
  // Окна
  window: {
    createCallPopup: (callData) => ipcRenderer.invoke('window:create-call-popup', callData),
    closeCallPopup: () => ipcRenderer.invoke('window:close-call-popup')
  },
  
  // Хранилище
  store: {
    get: (key) => ipcRenderer.invoke('store:get', key),
    set: (key, value) => ipcRenderer.invoke('store:set', key, value)
  },
  
  // Диалоги
  dialog: {
    showMessageBox: (options) => ipcRenderer.invoke('dialog:show-message-box', options)
  },
  
  // Тестирование
  test: {
    simulateIncomingCall: () => ipcRenderer.invoke('test:incoming-call')
  }
});

console.log('Preload script loaded');