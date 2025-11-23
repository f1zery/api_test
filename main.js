const { app, BrowserWindow, ipcMain, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// Простое хранилище на основе JSON файла
class SimpleStore {
    constructor() {
        this.storePath = path.join(__dirname, 'store.json');
        this.data = this.load();
    }

    load() {
        try {
            if (fs.existsSync(this.storePath)) {
                return JSON.parse(fs.readFileSync(this.storePath, 'utf8'));
            }
        } catch (error) {
            console.error('Error loading store:', error);
        }
        return {};
    }

    save() {
        try {
            fs.writeFileSync(this.storePath, JSON.stringify(this.data, null, 2));
        } catch (error) {
            console.error('Error saving store:', error);
        }
    }

    get(key) {
        return this.data[key];
    }

    set(key, value) {
        this.data[key] = value;
        this.save();
    }
}

// Инициализация хранилища
const store = new SimpleStore();

// Глобальные ссылки на окна
let mainWindow = null;
let callPopupWindow = null;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      enableRemoteModule: false,
      webSecurity: true
    },
    show: false,
    titleBarStyle: 'default',
    backgroundColor: '#2c3e50'
  });

  // Загружаем главную страницу
  mainWindow.loadFile('index.html');

  // Показываем окно когда готово
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    // Открываем DevTools в режиме разработки
    if (process.env.NODE_ENV === 'development') {
      mainWindow.webContents.openDevTools();
    }
  });

  // Обработчик закрытия окна
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Убираем стандартное меню
  Menu.setApplicationMenu(null);

  return mainWindow;
}

function createCallPopup(callData) {
  if (callPopupWindow) {
    callPopupWindow.focus();
    callPopupWindow.webContents.send('call-data', callData);
    return callPopupWindow;
  }

  callPopupWindow = new BrowserWindow({
    width: 400,
    height: 300,
    parent: mainWindow,
    modal: false,
    alwaysOnTop: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    show: false,
    title: 'Входящий звонок'
  });

  // Создаем простой HTML для окна звонка
  const callPopupHTML = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Входящий звонок</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                margin: 0;
                padding: 20px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                text-align: center;
            }
            .call-info {
                margin: 20px 0;
            }
            .phone-number {
                font-size: 24px;
                font-weight: bold;
                margin: 10px 0;
            }
            .caller-name {
                font-size: 16px;
                opacity: 0.8;
            }
            .call-buttons {
                display: flex;
                gap: 10px;
                justify-content: center;
                margin-top: 30px;
            }
            .btn {
                padding: 10px 20px;
                border: none;
                border-radius: 5px;
                cursor: pointer;
                font-size: 14px;
            }
            .btn-answer {
                background: #27ae60;
                color: white;
            }
            .btn-decline {
                background: #e74c3c;
                color: white;
            }
            .btn-appeal {
                background: #3498db;
                color: white;
            }
        </style>
    </head>
    <body>
        <h2>📞 Входящий звонок</h2>
        <div class="call-info">
            <div class="phone-number" id="caller-number">+79161234567</div>
            <div class="caller-name" id="caller-name">Абонент</div>
        </div>
        <div class="call-buttons">
            <button class="btn btn-answer" onclick="answerCall()">Ответить</button>
            <button class="btn btn-decline" onclick="declineCall()">Отклонить</button>
            <button class="btn btn-appeal" onclick="createAppeal()">Создать обращение</button>
        </div>
        
        <script>
            function updateCallData(callData) {
                document.getElementById('caller-number').textContent = callData.callerNumber;
                document.getElementById('caller-name').textContent = callData.callerName || 'Абонент';
            }
            
            function answerCall() {
                alert('Отвечаем на звонок...');
                window.close();
            }
            
            function declineCall() {
                alert('Звонок отклонен');
                window.close();
            }
            
            function createAppeal() {
                alert('Создание обращения...');
                window.close();
            }
            
            // Слушаем данные от основного процесса
            require('electron').ipcRenderer.on('call-data', (event, callData) => {
                updateCallData(callData);
            });
        </script>
    </body>
    </html>
  `;

  // Загружаем HTML напрямую
  callPopupWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(callPopupHTML)}`);

  callPopupWindow.once('ready-to-show', () => {
    callPopupWindow.show();
    callPopupWindow.webContents.send('call-data', callData);
  });

  callPopupWindow.on('closed', () => {
    callPopupWindow = null;
  });

  // Автоматическое закрытие через 30 секунд
  setTimeout(() => {
    if (callPopupWindow && !callPopupWindow.isDestroyed()) {
      callPopupWindow.close();
    }
  }, 30000);

  return callPopupWindow;
}

// ==================== IPC ОБРАБОТЧИКИ ====================

ipcMain.handle('app:get-version', () => {
  return app.getVersion();
});

ipcMain.handle('app:get-platform', () => {
  return process.platform;
});

ipcMain.handle('window:create-call-popup', (event, callData) => {
  return createCallPopup(callData);
});

ipcMain.handle('window:close-call-popup', () => {
  if (callPopupWindow && !callPopupWindow.isDestroyed()) {
    callPopupWindow.close();
    callPopupWindow = null;
  }
});

ipcMain.handle('store:get', (event, key) => {
  return store.get(key);
});

ipcMain.handle('store:set', (event, key, value) => {
  store.set(key, value);
  return true;
});

ipcMain.handle('dialog:show-message-box', (event, options) => {
  return dialog.showMessageBox(mainWindow, options);
});

// Симуляция входящего звонка для тестирования
ipcMain.handle('test:incoming-call', () => {
  const testCallData = {
    id: Math.floor(Math.random() * 1000),
    callerNumber: '+7916' + Math.floor(Math.random() * 1000000).toString().padStart(7, '0'),
    callerName: 'Тестовый абонент',
    timestamp: new Date().toISOString()
  };
  createCallPopup(testCallData);
  return testCallData;
});

// ==================== ЖИЗНЕННЫЙ ЦИКЛ ПРИЛОЖЕНИЯ ====================

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Предотвращение multiple instances
app.requestSingleInstanceLock();

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

console.log('Main process started');