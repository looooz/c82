<template>
  <div class="werewolf-game">
    <div class="game-header">
      <el-button @click="goBack" plain>
        <el-icon><ArrowLeft /></el-icon>
        返回大厅
      </el-button>
      <div class="game-title">
        <el-icon color="#9b59b6"><Moon /></el-icon>
        <span>狼人杀 · 6人局</span>
      </div>
      <div class="game-status">
        <el-tag :type="difficultyTagType" size="small">
          {{ difficultyText }}
        </el-tag>
      </div>
    </div>

    <div class="game-main">
      <div class="players-section">
        <h3 class="section-title">
          <el-icon><User /></el-icon>
          玩家列表
          <span class="day-badge">第 {{ game?.day || 0 }} 天</span>
          <el-tag size="small" :type="phaseTagType">{{ phaseText }}</el-tag>
        </h3>
        
        <div class="player-list">
          <div 
            v-for="player in game?.players || []" 
            :key="player.id"
            class="player-card"
            :class="{ 
              'dead': !player.isAlive,
              'player-self': player.id === 0,
              'werewolf': showRoles && player.isWerewolf,
              'selected': selectedTarget === player.id
            }"
            @click="selectPlayer(player)"
          >
            <div class="player-avatar">
              <span class="avatar-icon">{{ getRoleIcon(player) }}</span>
              <div v-if="!player.isAlive" class="death-overlay">
                <el-icon><Close /></el-icon>
              </div>
            </div>
            <div class="player-info">
              <div class="player-name">
                {{ player.name }}
                <el-tag v-if="player.id === 0" size="small" type="primary">你</el-tag>
              </div>
              <div class="player-role" v-if="showRoles || player.id === 0">
                {{ getRoleName(player.role) }}
              </div>
              <div class="player-status">
                {{ player.isAlive ? '存活' : '出局' }}
                <span v-if="player.voteCount > 0" class="vote-count">
                  ({{ player.voteCount }}票)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="game-area">
        <div v-if="gameState === 'waiting'" class="waiting-panel">
          <div class="panel-content">
            <h2>狼人杀</h2>
            <p>6人局 · 2狼 · 1预言家 · 1女巫 · 2平民</p>
            <el-button type="primary" size="large" @click="startGame">
              <el-icon><VideoPlay /></el-icon>
              开始游戏
            </el-button>
          </div>
        </div>

        <div v-else-if="gameState === 'game_over'" class="game-over-panel">
          <div class="panel-content">
            <h2 :class="isPlayerWin ? 'win' : 'lose'">
              {{ isPlayerWin ? '🎉 你赢了！' : '😔 你输了' }}
            </h2>
            <p class="result-text">{{ winnerText }}</p>
            
            <div class="role-reveal">
              <h4>身份揭晓</h4>
              <div class="reveal-list">
                <div v-for="player in game.players" :key="player.id" class="reveal-item">
                  <span class="reveal-name">{{ player.name }}</span>
                  <span class="reveal-role" :class="player.isWerewolf ? 'wolf' : 'good'">
                    {{ getRoleIcon(player) }} {{ getRoleName(player.role) }}
                  </span>
                </div>
              </div>
            </div>
            
            <div class="result-actions">
              <el-button type="primary" size="large" @click="startGame">
                <el-icon><Refresh /></el-icon>
                再来一局
              </el-button>
              <el-button size="large" @click="goBack">
                返回大厅
              </el-button>
            </div>
          </div>
        </div>

        <div v-else class="game-content">
          <div v-if="phase === 'night' || phase === 'werewolf_action' || phase === 'seer_action' || phase === 'witch_action'" 
               class="night-panel">
            <div class="night-content">
              <el-icon :size="48" color="#f1c40f"><Moon /></el-icon>
              <h3>夜晚阶段</h3>
              <p>{{ nightActionText }}</p>
              
              <div v-if="canPlayerAct" class="action-area">
                <p class="action-tip">{{ actionTip }}</p>
                <el-button 
                  v-if="showConfirmBtn" 
                  type="primary" 
                  size="large" 
                  :disabled="!selectedTarget"
                  @click="confirmAction"
                >
                  确认选择
                </el-button>
                <div v-if="phase === 'witch_action'" class="witch-actions">
                  <el-button 
                    v-if="!hasUsedSave"
                    :type="witchSave ? 'success' : ''"
                    @click="toggleWitchSave"
                  >
                    {{ witchSave ? '取消使用' : '使用解药' }}
                  </el-button>
                  <el-button 
                    v-if="!hasUsedPoison"
                    type="danger" 
                    :disabled="!selectedTarget"
                    @click="toggleWitchPoison"
                  >
                    使用毒药
                  </el-button>
                </div>
              </div>
              
              <el-button v-else type="primary" @click="skipPhase">
                继续
              </el-button>
            </div>
          </div>

          <div v-if="phase === 'day' || phase === 'discussion'" class="day-panel">
            <div class="day-content">
              <el-icon :size="48" color="#f39c12"><Sunny /></el-icon>
              <h3>白天阶段</h3>
              
              <div v-if="nightDeaths.length > 0" class="death-notice">
                <h4>昨晚死亡：</h4>
                <div class="death-list">
                  <span v-for="death in nightDeaths" :key="death.id" class="death-name">
                    {{ death.name }}
                  </span>
                </div>
              </div>
              
              <div v-if="phase === 'discussion'" class="discussion-section">
                <h4>发言阶段</h4>
                <div class="message-list">
                  <div 
                    v-for="(msg, index) in discussionMessages" 
                    :key="index"
                    class="message-item"
                    :class="{ 'self': !msg.isAI }"
                  >
                    <span class="msg-name">{{ msg.player }}：</span>
                    <span class="msg-text">{{ msg.message }}</span>
                  </div>
                </div>
              </div>
              
              <el-button type="primary" @click="nextPhase">
                {{ phase === 'day' ? '进入发言' : '开始投票' }}
              </el-button>
            </div>
          </div>

          <div v-if="phase === 'voting'" class="voting-panel">
            <div class="voting-content">
              <h3>投票阶段</h3>
              <p>请选择你要投票出局的玩家</p>
              
              <div class="vote-buttons">
                <div 
                  v-for="player in alivePlayers" 
                  :key="player.id"
                  class="vote-player"
                  :class="{ 'selected': selectedTarget === player.id }"
                  @click="selectVoteTarget(player.id)"
                >
                  {{ player.name }}
                </div>
              </div>
              
              <el-button 
                type="primary" 
                size="large" 
                :disabled="selectedTarget === null"
                @click="confirmVote"
              >
                确认投票
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <div class="log-section">
        <h3 class="section-title">
          <el-icon><Document /></el-icon>
          游戏日志
        </h3>
        <div class="log-list" ref="logListRef">
          <div 
            v-for="(log, index) in gameLogs" 
            :key="index"
            class="log-item"
          >
            <span class="log-text">{{ log.message }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="game-footer">
      <div class="tip-text">
        <el-icon><InfoFilled /></el-icon>
        <span>{{ tipText }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { statsApi } from '@/api'
import { ElMessage } from 'element-plus'
import { WerewolfGame } from '@/games/werewolf/gameEngine.js'
import { GAME_PHASE, ROLES } from '@/games/werewolf/roles.js'

const router = useRouter()
const settingsStore = useSettingsStore()

const game = ref(null)
const gameState = ref('waiting')
const phase = ref('waiting')
const selectedTarget = ref(null)
const witchSave = ref(false)
const witchPoisonTarget = ref(null)
const nightDeaths = ref([])
const discussionMessages = ref([])
const gameLogs = ref([])
const showRoles = ref(false)
const logListRef = ref(null)

const difficultyText = computed(() => {
  const map = { easy: '简单', medium: '中等', hard: '困难' }
  return map[settingsStore.aiDifficulty] || '中等'
})

const difficultyTagType = computed(() => {
  const map = { easy: 'success', medium: 'warning', hard: 'danger' }
  return map[settingsStore.aiDifficulty] || 'warning'
})

const phaseText = computed(() => {
  const texts = {
    waiting: '等待开始',
    night: '夜晚',
    werewolf_action: '狼人行动',
    seer_action: '预言家行动',
    witch_action: '女巫行动',
    day: '白天',
    discussion: '发言阶段',
    voting: '投票阶段',
    game_over: '游戏结束'
  }
  return texts[phase.value] || phase.value
})

const phaseTagType = computed(() => {
  if (phase.value === 'waiting') return 'info'
  if (phase.value === 'night' || phase.value.includes('action')) return 'info'
  if (phase.value === 'day' || phase.value === 'discussion') return 'warning'
  if (phase.value === 'voting') return 'danger'
  if (phase.value === 'game_over') return 'success'
  return 'info'
})

const isPlayerWin = computed(() => {
  if (!game.value || !game.value.winner) return false
  const player = game.value.players[0]
  if (game.value.winner === 'werewolf') {
    return player.isWerewolf
  } else {
    return !player.isWerewolf
  }
})

const winnerText = computed(() => {
  if (!game.value || !game.value.winner) return ''
  return game.value.winner === 'werewolf' ? '狼人获胜' : '好人阵营获胜'
})

const canPlayerAct = computed(() => {
  if (!game.value) return false
  const player = game.value.players[0]
  if (!player.isAlive) return false
  
  switch (phase.value) {
    case 'werewolf_action':
      return player.isWerewolf
    case 'seer_action':
      return player.role === 'seer'
    case 'witch_action':
      return player.role === 'witch'
    default:
      return false
  }
})

const nightActionText = computed(() => {
  if (!game.value) return ''
  
  switch (phase.value) {
    case 'werewolf_action':
      return '狼人正在选择猎杀目标...'
    case 'seer_action':
      return '预言家正在查验身份...'
    case 'witch_action':
      return '女巫正在使用能力...'
    default:
      return '夜幕降临，所有玩家请闭眼'
  }
})

const actionTip = computed(() => {
  if (!game.value) return ''
  const player = game.value.players[0]
  
  switch (phase.value) {
    case 'werewolf_action':
      return '请选择你要猎杀的目标'
    case 'seer_action':
      return '请选择你要查验的玩家'
    case 'witch_action':
      const saved = player.savedByWitch
      const poisoned = player.poisonedByWitch
      return `解药：${saved ? '已用' : '可用'}，毒药：${poisoned ? '已用' : '可用'}`
    default:
      return ''
  }
})

const showConfirmBtn = computed(() => {
  return phase.value === 'werewolf_action' || phase.value === 'seer_action'
})

const hasUsedSave = computed(() => {
  if (!game.value) return false
  return game.value.players[0].savedByWitch
})

const hasUsedPoison = computed(() => {
  if (!game.value) return false
  return game.value.players[0].poisonedByWitch
})

const alivePlayers = computed(() => {
  if (!game.value) return []
  return game.value.players.filter(p => p.isAlive && p.id !== 0)
})

const tipText = computed(() => {
  if (gameState.value === 'waiting') return '点击开始游戏按钮开始对局'
  if (gameState.value === 'game_over') return '游戏结束'
  if (phase.value === 'voting') return '请投票选出你认为的狼人'
  if (canPlayerAct.value) return '轮到你行动了，请选择目标'
  return '请等待其他玩家行动...'
})

const startGame = () => {
  game.value = new WerewolfGame(settingsStore.aiDifficulty)
  showRoles.value = false
  selectedTarget.value = null
  witchSave.value = false
  witchPoisonTarget.value = null
  nightDeaths.value = []
  discussionMessages.value = []
  gameLogs.value = []
  
  game.value.startGame()
  phase.value = game.value.phase
  gameState.value = 'playing'
  
  updateLogs()
  processAI()
}

const selectPlayer = (player) => {
  if (!canPlayerAct.value) return
  if (!player.isAlive) return
  if (phase.value === 'werewolf_action' && player.isWerewolf) return
  if (phase.value === 'seer_action' && player.id === 0) return
  
  selectedTarget.value = player.id
}

const selectVoteTarget = (playerId) => {
  selectedTarget.value = playerId
}

const confirmAction = () => {
  if (!canPlayerAct.value || selectedTarget.value === null) return
  
  switch (phase.value) {
    case 'werewolf_action':
      game.value.playerWerewolfAction(selectedTarget.value)
      ElMessage.success('已选择猎杀目标')
      break
    case 'seer_action':
      game.value.playerSeerAction(selectedTarget.value)
      const target = game.value.players.find(p => p.id === selectedTarget.value)
      if (target) {
        ElMessage.info(`${target.name} 的身份是：${target.isWerewolf ? '狼人' : '好人'}`)
      }
      break
  }
  
  selectedTarget.value = null
  nextPhase()
}

const toggleWitchSave = () => {
  witchSave.value = !witchSave.value
}

const toggleWitchPoison = () => {
  if (selectedTarget.value === null) {
    ElMessage.warning('请先选择目标')
    return
  }
  witchPoisonTarget.value = selectedTarget.value
  ElMessage.success('已选择毒药目标')
}

const skipPhase = () => {
  nextPhase()
}

const nextPhase = () => {
  if (!game.value) return
  
  if (phase.value === 'witch_action') {
    if (game.value.players[0].role === 'witch' && game.value.players[0].isAlive) {
      game.value.playerWitchAction(witchSave.value, witchPoisonTarget.value)
      witchSave.value = false
      witchPoisonTarget.value = null
    }
  }
  
  const result = game.value.nextPhase()
  phase.value = result.phase
  
  if (phase.value === 'day') {
    nightDeaths.value = game.value.deathAnnounced || []
  }
  
  if (phase.value === 'discussion') {
    discussionMessages.value = game.value.discussionMessages || []
  }
  
  if (phase.value === 'game_over') {
    gameState.value = 'game_over'
    showRoles.value = true
    recordResult()
  }
  
  selectedTarget.value = null
  updateLogs()
  
  if (phase.value !== 'game_over') {
    processAI()
  }
  
  nextTick(() => {
    if (logListRef.value) {
      logListRef.value.scrollTop = logListRef.value.scrollHeight
    }
  })
}

const processAI = () => {
  if (!game.value || gameState.value === 'game_over') return
  
  const player = game.value.players[0]
  
  if (canPlayerAct.value) {
    return
  }
  
  setTimeout(() => {
    if (phase.value === 'werewolf_action' || 
        phase.value === 'seer_action' || 
        phase.value === 'witch_action') {
      nextPhase()
    }
  }, 1500 / settingsStore.gameSpeed)
}

const confirmVote = () => {
  if (selectedTarget.value === null) return
  if (!game.value || phase.value !== 'voting') return
  
  const result = game.value.playerVote(selectedTarget.value)
  
  if (result) {
    phase.value = game.value.phase
    nightDeaths.value = game.value.deathAnnounced || []
    
    if (phase.value === 'game_over') {
      gameState.value = 'game_over'
      showRoles.value = true
      recordResult()
    }
    
    selectedTarget.value = null
    updateLogs()
  }
}

const updateLogs = () => {
  if (game.value) {
    gameLogs.value = [...game.value.actionLog]
  }
}

const getRoleIcon = (player) => {
  if (showRoles.value || player.id === 0) {
    const icons = {
      werewolf: '🐺',
      seer: '🔮',
      witch: '🧙',
      villager: '👤'
    }
    return icons[player.role] || '👤'
  }
  return '❓'
}

const getRoleName = (roleId) => {
  const names = {
    werewolf: '狼人',
    seer: '预言家',
    witch: '女巫',
    villager: '平民'
  }
  return names[roleId] || roleId
}

const recordResult = async () => {
  try {
    const result = isPlayerWin.value ? 'win' : 'lose'
    const score = isPlayerWin.value ? 30 : -15
    
    await statsApi.recordGame({
      game_type: 'werewolf',
      result,
      score,
      duration: 0
    })
  } catch (error) {
    console.error('记录战绩失败:', error)
  }
}

const goBack = () => {
  router.push('/')
}

onMounted(() => {
  settingsStore.fetchSettings()
})
</script>

<style scoped>
.werewolf-game {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 120px);
  min-height: 600px;
}

.game-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 12px;
  margin-bottom: 16px;
}

.game-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 20px;
  font-weight: bold;
  color: #fff;
}

.game-main {
  flex: 1;
  display: grid;
  grid-template-columns: 240px 1fr 280px;
  gap: 16px;
  min-height: 0;
}

.section-title {
  font-size: 16px;
  color: #fff;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.day-badge {
  margin-left: auto;
  font-size: 13px;
  background: rgba(255, 255, 255, 0.2);
  padding: 2px 10px;
  border-radius: 10px;
}

.players-section,
.log-section {
  background: rgba(0, 0, 0, 0.3);
  border-radius: 12px;
  padding: 16px;
  overflow-y: auto;
}

.player-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.player-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
}

.player-card:hover {
  background: rgba(255, 255, 255, 0.15);
}

.player-card.selected {
  border-color: #409eff;
  background: rgba(64, 158, 255, 0.2);
}

.player-card.dead {
  opacity: 0.5;
}

.player-card.dead .player-name {
  text-decoration: line-through;
}

.player-card.player-self {
  background: rgba(64, 158, 255, 0.15);
}

.player-card.werewolf .player-avatar {
  border-color: #e74c3c;
}

.player-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  position: relative;
  border: 2px solid transparent;
}

.death-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #f56c6c;
}

.player-info {
  flex: 1;
  min-width: 0;
}

.player-name {
  font-size: 14px;
  color: #fff;
  font-weight: 500;
  margin-bottom: 4px;
}

.player-role {
  font-size: 12px;
  color: #e6a23c;
  margin-bottom: 2px;
}

.player-status {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.vote-count {
  color: #f56c6c;
}

.game-area {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  min-height: 0;
  overflow: auto;
}

.waiting-panel,
.game-over-panel {
  text-align: center;
  color: #fff;
}

.panel-content h2 {
  font-size: 32px;
  margin-bottom: 12px;
}

.panel-content h2.win {
  color: #67c23a;
}

.panel-content h2.lose {
  color: #f56c6c;
}

.panel-content p {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 24px;
}

.result-text {
  font-size: 18px !important;
  color: #ffd700 !important;
}

.role-reveal {
  margin: 20px 0;
  text-align: left;
  background: rgba(0, 0, 0, 0.3);
  padding: 16px;
  border-radius: 8px;
}

.role-reveal h4 {
  margin-bottom: 12px;
  color: #fff;
}

.reveal-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.reveal-item {
  display: flex;
  justify-content: space-between;
  padding: 6px 10px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
}

.reveal-name {
  color: #fff;
}

.reveal-role.wolf {
  color: #e74c3c;
}

.reveal-role.good {
  color: #67c23a;
}

.result-actions {
  display: flex;
  gap: 16px;
  justify-content: center;
}

.game-content {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.night-content,
.day-content,
.voting-content {
  text-align: center;
  color: #fff;
  max-width: 400px;
}

.night-content h3,
.day-content h3,
.voting-content h3 {
  font-size: 24px;
  margin: 16px 0;
}

.night-content p,
.day-content p,
.voting-content p {
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 20px;
}

.action-area {
  margin-top: 20px;
}

.action-tip {
  margin-bottom: 16px;
  color: #ffd700 !important;
}

.witch-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-top: 16px;
}

.death-notice {
  background: rgba(231, 76, 60, 0.2);
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 20px;
}

.death-notice h4 {
  color: #e74c3c;
  margin-bottom: 8px;
}

.death-list {
  display: flex;
  gap: 16px;
  justify-content: center;
}

.death-name {
  padding: 4px 12px;
  background: rgba(231, 76, 60, 0.3);
  border-radius: 4px;
  color: #fff;
}

.discussion-section {
  margin: 20px 0;
  text-align: left;
}

.discussion-section h4 {
  color: #fff;
  margin-bottom: 12px;
  text-align: center;
}

.message-list {
  background: rgba(0, 0, 0, 0.3);
  padding: 12px;
  border-radius: 8px;
  max-height: 200px;
  overflow-y: auto;
}

.message-item {
  padding: 8px 10px;
  margin-bottom: 8px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
}

.message-item.self {
  background: rgba(64, 158, 255, 0.1);
}

.msg-name {
  color: #ffd700;
  font-weight: 500;
}

.msg-text {
  color: rgba(255, 255, 255, 0.8);
}

.vote-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
  margin: 20px 0;
}

.vote-player {
  padding: 10px 20px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
}

.vote-player:hover {
  background: rgba(255, 255, 255, 0.2);
}

.vote-player.selected {
  border-color: #f56c6c;
  background: rgba(245, 108, 108, 0.2);
}

.log-list {
  max-height: 100%;
  overflow-y: auto;
}

.log-item {
  padding: 8px 10px;
  margin-bottom: 6px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

.game-footer {
  padding: 12px 20px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 12px;
  margin-top: 16px;
}

.tip-text {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

@media (max-width: 1024px) {
  .game-main {
    grid-template-columns: 200px 1fr 240px;
  }
}

@media (max-width: 768px) {
  .game-main {
    grid-template-columns: 1fr;
    grid-template-rows: auto 1fr auto;
  }
  
  .players-section,
  .log-section {
    max-height: 200px;
  }
  
  .player-list {
    flex-direction: row;
    flex-wrap: wrap;
  }
  
  .player-card {
    flex: 1 1 calc(50% - 5px);
    min-width: 0;
  }
}
</style>
