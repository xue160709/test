import { app, BrowserWindow, ipcMain, desktopCapturer, dialog } from 'electron'
import { join } from 'path'
import log from 'electron-log'
import dotenv from 'dotenv'

// 加载 .env.local
dotenv.config({ path: join(__dirname, '../../.env.local') })
console.log('[Main] Loaded MINIMAX_API_KEY:', process.env.MINIMAX_API_KEY ? 'exists' : 'NOT found')

log.initialize()

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: '#0D0D0D',
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (process.env.NODE_ENV === 'development') {
    const devServerUrl = process.env.ELECTRON_RENDERER_URL || 'http://localhost:5173'
    console.log('[Main] Loading renderer dev server:', devServerUrl)
    mainWindow.loadURL(devServerUrl)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// API Key 读取
ipcMain.handle('get-api-key', () => {
  const apiKey = process.env.MINIMAX_API_KEY || ''
  return apiKey
})

// 截图功能
ipcMain.handle('capture-screen', async () => {
  if (!mainWindow) return null

  try {
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 1920, height: 1080 }
    })

    if (sources.length > 0) {
      const screenshot = sources[0].thumbnail.toDataURL()
      return screenshot
    }
    return null
  } catch (error) {
    log.error('Screenshot failed:', error)
    return null
  }
})

// 保存截图到文件
ipcMain.handle('save-screenshot', async (_, dataUrl: string) => {
  if (!mainWindow) return null

  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: '保存截图',
      defaultPath: `bazi-${Date.now()}.png`,
      filters: [{ name: 'Images', extensions: ['png', 'jpg'] }]
    })

    if (!result.canceled && result.filePath) {
      const fs = require('fs')
      const base64Data = dataUrl.replace(/^data:image\/\w+;base64,/, '')
      fs.writeFileSync(result.filePath, Buffer.from(base64Data, 'base64'))
      return result.filePath
    }
    return null
  } catch (error) {
    log.error('Save screenshot failed:', error)
    return null
  }
})

// MiniMax LLM API 调用
ipcMain.handle('call-minimax-llm', async (_, { prompt, systemPrompt }) => {
  const apiKey = process.env.MINIMAX_API_KEY

  console.log('[Main] call-minimax-llm called')
  console.log('[Main] API Key exists:', !!apiKey, 'length:', apiKey?.length)

  if (!apiKey) {
    console.log('[Main] API Key not configured')
    return { error: 'API Key not configured' }
  }

  try {
    console.log('[Main] Sending request to MiniMax API...')
    const response = await fetch('https://api.minimaxi.com/anthropic/v1/messages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'x-api-key': apiKey
      },
      body: JSON.stringify({
        model: 'MiniMax-M2.7',
        max_tokens: 1024,
        system: systemPrompt || '你是一位专业的命理师，用通俗易懂的语言解释八字命盘。',
        messages: [{ role: 'user', content: prompt }]
      })
    })

    console.log('[Main] Response status:', response.status)

    if (!response.ok) {
      const errorText = await response.text()
      log.error('MiniMax API error:', response.status, errorText)
      console.log('[Main] API error:', errorText)
      return { error: `API error: ${response.status}` }
    }

    const data = await response.json()
    console.log('[Main] Full response data:', JSON.stringify(data))
    console.log('[Main] data.content:', JSON.stringify(data.content))
    console.log('[Main] data.content?.[0]:', JSON.stringify(data.content?.[0]))
    console.log('[Main] data.content?.[0]?.type:', data.content?.[0]?.type)
    console.log('[Main] data.content?.[0]?.text:', data.content?.[0]?.text)
    console.log('[Main] data.result:', JSON.stringify(data.result))
    // Anthropic API format: data.content is an array of content blocks
    // 修复运算符优先级：先判断 type === 'text'，再取 text
    let content = ''
    // 遍历 content 数组，找到 type === 'text' 的元素（跳过 thinking 类型）
    for (const item of data.content || []) {
      if (item?.type === 'text') {
        content = item.text || ''
        break
      }
    }
    // 降级：如果没找到，尝试 result.text
    if (!content && data.result?.text) {
      content = data.result.text
    }
    console.log('[Main] Extracted content:', content.substring(0, 100))
    return { content }
    console.log('[Main] Extracted content:', content.substring(0, 100))
    return { content }
  } catch (error) {
    console.log('[Main] Exception:', error)
    log.error('MiniMax API call failed:', error)
    return { error: String(error) }
  }
})
