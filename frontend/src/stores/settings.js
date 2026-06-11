import { defineStore } from 'pinia'
import { settingsApi } from '@/api'

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    aiDifficulty: 'medium',
    soundEnabled: true,
    gameSpeed: 1,
    playerName: '玩家'
  }),
  
  getters: {
    getAIDelay: (state) => {
      const baseDelay = 1000
      return baseDelay / state.gameSpeed
    }
  },
  
  actions: {
    async fetchSettings() {
      try {
        const data = await settingsApi.getSettings()
        this.aiDifficulty = data.ai_difficulty
        this.soundEnabled = data.sound_enabled === 1
        this.gameSpeed = data.game_speed
        this.playerName = data.player_name
      } catch (error) {
        console.error('获取设置失败:', error)
      }
    },
    
    async updateSettings(settings) {
      try {
        const data = await settingsApi.updateSettings(settings)
        this.aiDifficulty = data.ai_difficulty
        this.soundEnabled = data.sound_enabled === 1
        this.gameSpeed = data.game_speed
        this.playerName = data.player_name
      } catch (error) {
        console.error('更新设置失败:', error)
      }
    }
  }
})
