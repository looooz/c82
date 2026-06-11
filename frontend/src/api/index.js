import axios from 'axios'
import { ElMessage } from 'element-plus'

const request = axios.create({
  baseURL: '/api',
  timeout: 10000
})

request.interceptors.response.use(
  response => response.data,
  error => {
    console.error('请求错误:', error)
    ElMessage.error(error.message || '网络请求失败')
    return Promise.reject(error)
  }
)

export const gameApi = {
  getGames: () => request.get('/games'),
  getGame: (gameId) => request.get(`/games/${gameId}`)
}

export const statsApi = {
  getStats: () => request.get('/stats'),
  getStat: (gameType) => request.get(`/stats/${gameType}`),
  recordGame: (data) => request.post('/stats/record', data),
  getHistory: (gameType, params) => request.get(`/stats/history/${gameType}`, { params })
}

export const settingsApi = {
  getSettings: () => request.get('/settings'),
  updateSettings: (data) => request.put('/settings', data)
}

export default request
