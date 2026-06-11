<template>
  <div class="home-page">
    <div class="welcome-section">
      <h1 class="welcome-title">欢迎来到棋牌AI对战平台</h1>
      <p class="welcome-desc">选择你喜欢的游戏，与AI展开智慧对决</p>
    </div>

    <div class="stats-section">
      <el-row :gutter="20">
        <el-col :span="8" v-for="stat in statsData" :key="stat.game_type">
          <el-card class="stat-card" shadow="hover">
            <div class="stat-header">
              <el-icon :size="24" :color="stat.color">
                <component :is="stat.icon" />
              </el-icon>
              <span class="stat-title">{{ stat.name }}</span>
            </div>
            <div class="stat-body">
              <div class="stat-item">
                <span class="stat-label">胜场</span>
                <span class="stat-value win">{{ stat.wins }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">负场</span>
                <span class="stat-value lose">{{ stat.losses }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">胜率</span>
                <span class="stat-value rate">{{ stat.winRate }}%</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">连胜</span>
                <span class="stat-value streak">{{ stat.win_streak }}</span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <div class="games-section">
      <h2 class="section-title">
        <el-icon><Grid /></el-icon>
        游戏大厅
      </h2>
      <div class="game-cards">
        <el-row :gutter="24">
          <el-col :span="8" v-for="game in games" :key="game.id">
            <el-card 
              class="game-card" 
              shadow="hover"
              @click="enterGame(game)"
            >
              <div class="game-cover" :style="{ background: game.gradient }">
                <el-icon :size="64" color="#fff">
                  <component :is="game.icon" />
                </el-icon>
              </div>
              <div class="game-info">
                <h3 class="game-name">{{ game.name }}</h3>
                <p class="game-desc">{{ game.description }}</p>
                <div class="game-rules">
                  <div v-for="(rule, index) in game.rules.slice(0, 2)" :key="index" class="rule-item">
                    <el-icon size="12" color="#67c23a"><Check /></el-icon>
                    <span>{{ rule }}</span>
                  </div>
                </div>
                <el-button type="primary" class="play-btn" size="large">
                  <el-icon><VideoPlay /></el-icon>
                  开始游戏
                </el-button>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { gameApi, statsApi } from '@/api'

const router = useRouter()
const games = ref([])
const stats = ref([])

const gameInfo = {
  mahjong: { name: '四川麻将', icon: 'Trophy', color: '#e6a23c', gradient: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)' },
  landlord: { name: '斗地主', icon: 'Suit', color: '#67c23a', gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' },
  werewolf: { name: '狼人杀', icon: 'Moon', color: '#909399', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }
}

const statsData = computed(() => {
  return stats.value.map(s => {
    const info = gameInfo[s.game_type] || {}
    const total = s.wins + s.losses
    const winRate = total > 0 ? Math.round((s.wins / total) * 100) : 0
    return {
      ...s,
      ...info,
      winRate
    }
  })
})

const fetchGames = async () => {
  try {
    const data = await gameApi.getGames()
    games.value = data.map(g => ({
      ...g,
      ...gameInfo[g.id]
    }))
  } catch (error) {
    console.error('获取游戏列表失败:', error)
  }
}

const fetchStats = async () => {
  try {
    stats.value = await statsApi.getStats()
  } catch (error) {
    console.error('获取战绩失败:', error)
  }
}

const enterGame = (game) => {
  router.push(`/game/${game.id}`)
}

onMounted(() => {
  fetchGames()
  fetchStats()
})
</script>

<style scoped>
.home-page {
  padding: 20px 0;
}

.welcome-section {
  text-align: center;
  margin-bottom: 40px;
}

.welcome-title {
  font-size: 36px;
  color: #fff;
  margin-bottom: 12px;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
}

.welcome-desc {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.7);
}

.stats-section {
  margin-bottom: 40px;
}

.stat-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  border: none;
}

.stat-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.stat-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.stat-body {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-label {
  font-size: 13px;
  color: #909399;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
}

.stat-value.win { color: #67c23a; }
.stat-value.lose { color: #f56c6c; }
.stat-value.rate { color: #409eff; }
.stat-value.streak { color: #e6a23c; }

.section-title {
  font-size: 24px;
  color: #fff;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.game-cards {
  margin-top: 20px;
}

.game-card {
  cursor: pointer;
  border-radius: 16px;
  overflow: hidden;
  border: none;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.game-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
}

.game-cover {
  height: 160px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.game-info {
  padding: 20px;
}

.game-name {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.game-desc {
  font-size: 14px;
  color: #606266;
  margin-bottom: 16px;
  line-height: 1.5;
}

.game-rules {
  margin-bottom: 20px;
}

.rule-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #606266;
  margin-bottom: 6px;
}

.play-btn {
  width: 100%;
  border-radius: 8px;
}
</style>
