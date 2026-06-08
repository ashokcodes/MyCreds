const { app, BrowserWindow, ipcMain, globalShortcut, Menu, Tray } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const initSqlJs = require('sql.js')

let db
let mainWindow
let tray

async function initDb() {
  const SQL = await initSqlJs()
  const dbPath = path.join(app.getPath('userData'), 'credentials.db')

  try {
    const buffer = fs.readFileSync(dbPath)
    db = new SQL.Database(buffer)
  } catch {
    db = new SQL.Database()
  }

  db.run(`CREATE TABLE IF NOT EXISTS credentials (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    fields TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`)

  saveDb()
}

function saveDb() {
  const dbPath = path.join(app.getPath('userData'), 'credentials.db')
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(dbPath, buffer)
}

function showWindow() {
  if (mainWindow) {
    mainWindow.show()
    mainWindow.focus()
  }
}

function createTray() {
  tray = new Tray(path.join(__dirname, 'logo.png'))
  tray.setToolTip('MyCreds')
  tray.setContextMenu(Menu.buildFromTemplate([
    {
      label: 'Show MyCreds',
      click: showWindow
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        globalShortcut.unregisterAll()
        app.quit()
      }
    }
  ]))
  tray.on('double-click', showWindow)
}

function createWindow() {
  Menu.setApplicationMenu(null)

  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    title: 'MyCreds',
    icon: path.join(__dirname, 'logo.png'),
    frame: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js')
    }
  })

  mainWindow.loadFile('index.html')

  mainWindow.on('close', (e) => {
    if (!app.isQuitting) {
      e.preventDefault()
      mainWindow.hide()
    }
  })
}

ipcMain.handle('window-minimize', () => mainWindow?.hide())
ipcMain.handle('window-maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize()
  else mainWindow?.maximize()
})
ipcMain.handle('window-close', () => mainWindow?.hide())

ipcMain.handle('get-credentials', () => {
  const results = db.exec('SELECT id, title, created_at FROM credentials ORDER BY created_at DESC')
  if (!results.length) return []
  return results[0].values.map(row => ({
    id: row[0], title: row[1], createdAt: row[2]
  }))
})

ipcMain.handle('save-credential', (_event, credential) => {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  const createdAt = new Date().toISOString()
  db.run(
    'INSERT INTO credentials (id, title, fields, created_at) VALUES (?, ?, ?, ?)',
    [id, credential.title, JSON.stringify(credential.fields), createdAt]
  )
  saveDb()
  return { id, title: credential.title, fields: credential.fields, createdAt }
})

ipcMain.handle('get-credential', (_event, id) => {
  const results = db.exec('SELECT * FROM credentials WHERE id = ?', [id])
  if (!results.length || !results[0].values.length) return null
  const row = results[0].values[0]
  return { id: row[0], title: row[1], fields: JSON.parse(row[2]), createdAt: row[3] }
})

app.whenReady().then(async () => {
  await initDb()
  createTray()
  createWindow()

  globalShortcut.register('Alt+1', showWindow)

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
    showWindow()
  })
})

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit()
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  if (db) saveDb()
})
