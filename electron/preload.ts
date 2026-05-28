import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  getApiKey: () => ipcRenderer.invoke('get-api-key'),
  captureScreen: () => ipcRenderer.invoke('capture-screen'),
  saveScreenshot: (dataUrl: string) => ipcRenderer.invoke('save-screenshot', dataUrl),
  callMiniMaxLLM: (params: { prompt: string; systemPrompt?: string }) =>
    ipcRenderer.invoke('call-minimax-llm', params)
})