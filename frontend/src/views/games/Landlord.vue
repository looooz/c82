<template>
  <div class="landlord-game">
    <div class="game-header">
      <el-button @click="goBack" plain>
        <el-icon><ArrowLeft /></el-icon>
        返回大厅
      </el-button>
      <div class="game-title">
        <el-icon color="#ffd700"><Trophy /></el-icon>
        <span>斗地主</span>
      </div>
      <div class="game-status">
        <el-tag :type="difficultyTagType" size="small">
          {{ difficultyText }}
        </el-tag>
      </div>
    </div>

    <div class="game-canvas-wrapper">
      <canvas 
        ref="canvasRef" 
        class="game-canvas"
        @click="handleCanvasClick"
        @mousemove="handleCanvasMouseMove"
        @mouseleave="handleCanvasMouseLeave"
      ></canvas>

      <div v-if="gameState === 'waiting'" class="game-overlay">
        <div class="overlay-content">
          <h2>斗地主</h2>
          <p>三人对战 · 叫地主 · 抢地主</p>
          <el-button type="primary" size="large" @click="startGame">
            <el-icon><VideoPlay /></el-icon>
            开始游戏
          </el-button>
        </div>
      </div>

      <div v-if="gameState === 'calling' && !isAI(currentPlayer)" class="call-panel">
        <div class="call-content">
          <h3>是否叫地主？</h3>
          <div class="call-buttons">
            <el-button type="primary" size="large" @click="doCall(true)">
              叫地主
            </el-button>
            <el-button size="large" @click="doCall(false)">
              不叫
            </el-button>
          </div>
        </div>
      </div>

      <div v-if="gameState === 'game_over'" class="game-overlay">
        <div class="overlay-content result-content">
          <h2 :class="isPlayerWin ? 'win' : 'lose'">
            {{ isPlayerWin ? '🎉 你赢了！' : '😔 你输了' }}
          </h2>
          <p v-if="winner" class="result-desc">
            {{ winner.type === 'landlord' ? '地主获胜' : '农民获胜' }}
          </p>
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
    </div>

    <div class="game-controls">
      <div class="action-buttons">
        <el-button 
          type="success" 
          size="large" 
          :disabled="!canPlay"
          @click="doPlay"
          class="action-btn play-btn"
        >
          <el-icon><Promotion /></el-icon>
          出牌
        </el-button>
        
        <el-button 
          type="info" 
          size="large" 
          :disabled="!canPass"
          @click="doPass"
          class="action-btn"
        >
          <el-icon><Close /></el-icon>
          不出
        </el-button>
        
        <el-button 
          type="warning" 
          size="large" 
          @click="doHint"
          class="action-btn"
        >
          <el-icon><QuestionFilled /></el-icon>
          提示
        </el-button>
        
        <el-button 
          size="large" 
          @click="clearSelection"
          class="action-btn"
        >
          <el-icon><RefreshLeft /></el-icon>
          重选
        </el-button>
      </div>
      
      <div class="tip-text">
        <el-icon><InfoFilled /></el-icon>
        <span>{{ tipText }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { statsApi } from '@/api'
import { ElMessage } from 'element-plus'
import { LandlordGame, GAME_STATE } from '@/games/landlord/gameEngine.js'
import { LandlordRenderer } from '@/games/landlord/renderer.js'
import { getCardType } from '@/games/landlord/cardTypes.js'
import { CARD_TYPE_NAMES } from '@/games/landlord/cards.js'
import { findBeats } from '@/games/landlord/ai.js'

const router = useRouter()
const settingsStore = useSettingsStore()

const canvasRef = ref(null)
let game = null
let renderer = null

const gameState = ref('waiting')
const currentPlayer = ref(0)
const winner = ref(null)
const tipText = ref('点击开始游戏按钮开始对局')
const showBottomCards = ref(false)
const selectedCount = ref(0)
const internalGameState = ref('waiting')
const internalCurrentPlayer = ref(0)

const difficultyText = computed(() => {
  const map = { easy: '简单', medium: '中等', hard: '困难' }
  return map[settingsStore.aiDifficulty] || '中等'
})

const difficultyTagType = computed(() => {
  const map = { easy: 'success', medium: 'warning', hard: 'danger' }
  return map[settingsStore.aiDifficulty] || 'warning'
})

const canPlay = computed(() => {
  const gameStateVal = internalGameState.value
  const currentPlayerVal = internalCurrentPlayer.value
  const selectedCountVal = selectedCount.value
  
  if (!game || !renderer) return false
  if (gameStateVal !== 'playing') return false
  if (currentPlayerVal !== 0) return false
  if (selectedCountVal === 0) return false
  
  const selected = renderer.getSelectedCards(game.players[0].hand)
  const cardType = getCardType(selected)
  return cardType.type !== 'invalid'
})

const canPass = computed(() => {
  const gameStateVal = internalGameState.value
  const currentPlayerVal = internalCurrentPlayer.value
  
  if (!game) return false
  if (gameStateVal !== 'playing') return false
  if (currentPlayerVal !== 0) return false
  if (game.lastPlayer === 0 || game.lastPlayer === -1) return false
  return true
})

const isPlayerWin = computed(() => {
  if (!winner.value) return false
  if (winner.value.type === 'landlord') {
    return game?.players[0]?.isLandlord && winner.value.playerId === 0
  } else {
    return !game?.players[0]?.isLandlord
  }
})

const isAI = (playerId) => {
  return game?.players[playerId]?.isAI
}

const initGame = () => {
  if (!canvasRef.value) return
  
  const canvas = canvasRef.value
  const wrapper = canvas.parentElement
  
  canvas.width = wrapper.clientWidth
  canvas.height = 480
  
  game = new LandlordGame(settingsStore.aiDifficulty)
  renderer = new LandlordRenderer(canvas)
  
  window.landlordDebug = {
    game,
    renderer,
    getCardType,
    selectedCount,
    internalGameState,
    internalCurrentPlayer,
    updateUI: () => updateUI(),
    canPlay: () => canPlay.value
  }
  
  gameState.value = 'waiting'
  updateUI()
}

const startGame = () => {
  game = new LandlordGame(settingsStore.aiDifficulty)
  winner.value = null
  showBottomCards.value = false
  
  if (renderer) {
    renderer.clearSelection()
  }
  
  if (window.landlordDebug) {
    window.landlordDebug.game = game
  }
  
  const result = game.startGame()
  currentPlayer.value = result.currentPlayer
  gameState.value = 'calling'
  
  updateUI()
  
  if (game.players[game.currentPlayer].isAI) {
    runAICall()
  }
}

const doCall = (call) => {
  if (gameState.value !== 'calling') return
  if (game.currentPlayer !== 0) return
  
  const result = game.callLandlord(0, call)
  
  if (result.gameStarted) {
    gameState.value = 'playing'
    showBottomCards.value = true
    currentPlayer.value = game.currentPlayer
    updateUI()
    
    if (game.players[game.currentPlayer].isAI) {
      setTimeout(() => runAIPlay(), 800)
    }
  } else if (result.restart) {
    ElMessage.info('无人叫地主，重新发牌')
    setTimeout(() => startGame(), 1000)
  } else {
    currentPlayer.value = result.nextPlayer
    updateUI()
    
    if (game.players[result.nextPlayer].isAI) {
      setTimeout(() => runAICall(), 800)
    }
  }
}

const runAICall = async () => {
  if (gameState.value !== 'calling') return
  
  const playerId = game.currentPlayer
  if (!game.players[playerId].isAI) return
  
  await new Promise(resolve => setTimeout(resolve, 800 / settingsStore.gameSpeed))
  
  const call = game.aiCallLandlord(playerId)
  const playerName = game.players[playerId].name
  ElMessage.info(`${playerName}：${call ? '叫地主！' : '不叫'}`)
  
  const result = game.callLandlord(playerId, call)
  
  if (result.gameStarted) {
    gameState.value = 'playing'
    showBottomCards.value = true
    currentPlayer.value = game.currentPlayer
    updateUI()
    
    if (game.players[game.currentPlayer].isAI) {
      setTimeout(() => runAIPlay(), 800)
    }
  } else if (result.restart) {
    ElMessage.info('无人叫地主，重新发牌')
    setTimeout(() => startGame(), 1000)
  } else {
    currentPlayer.value = result.nextPlayer
    updateUI()
    
    if (game.players[result.nextPlayer].isAI) {
      setTimeout(() => runAICall(), 800)
    }
  }
}

const doPlay = () => {
  if (!canPlay.value) return
  
  const selected = renderer.getSelectedCards(game.players[0].hand)
  
  if (game.lastPlayedCards.length > 0 && game.lastPlayer !== 0) {
    const cardType = getCardType(selected)
    const lastType = getCardType(game.lastPlayedCards)
    
    if (cardType.type === 'invalid') {
      ElMessage.warning('无效的牌型')
      return
    }
  }
  
  const result = game.playCards(0, selected)
  
  if (!result.success) {
    ElMessage.warning(result.reason || '出牌失败')
    return
  }
  
  renderer.clearSelection()
  updateUI()
  
  if (result.gameOver) {
    winner.value = result.winner
    gameState.value = 'game_over'
    recordResult()
    return
  }
  
  currentPlayer.value = result.nextPlayer
  
  if (game.players[result.nextPlayer].isAI) {
    setTimeout(() => runAIPlay(), 800)
  }
}

const doPass = () => {
  if (!canPass.value) return
  
  const result = game.playCards(0, [])
  
  if (result.success) {
    ElMessage.info('不出')
    currentPlayer.value = result.nextPlayer
    updateUI()
    
    if (game.players[result.nextPlayer].isAI) {
      setTimeout(() => runAIPlay(), 600)
    }
  }
}

const doHint = () => {
  if (!game || !renderer) return
  if (game.currentPlayer !== 0) return
  
  const hand = game.players[0].hand
  const lastCards = game.lastPlayer === 0 || game.lastPlayer === -1 ? [] : game.lastPlayedCards
  
  const beats = findBeats(hand, lastCards)
  
  if (beats.length === 0) {
    ElMessage.info('没有可以出的牌')
    return
  }
  
  const hintCards = beats[0]
  
  renderer.clearSelection()
  for (const card of hintCards) {
    renderer.selectedCards.add(card.id)
  }
  
  const cardType = getCardType(hintCards)
  ElMessage.info(`提示：${CARD_TYPE_NAMES[cardType.type] || '牌型'}`)
  
  updateUI()
}

const clearSelection = () => {
  if (renderer) {
    renderer.clearSelection()
    updateUI()
  }
}

const runAIPlay = async () => {
  if (gameState.value !== 'playing') return
  if (!game) return
  
  const playerId = game.currentPlayer
  if (!game.players[playerId].isAI) return
  
  await new Promise(resolve => setTimeout(resolve, 600 / settingsStore.gameSpeed))
  
  const result = game.aiPlayTurn(playerId)
  
  if (result && result.success) {
    updateUI()
    
    if (result.gameOver) {
      winner.value = result.winner
      gameState.value = 'game_over'
      recordResult()
      return
    }
    
    if (result.passed) {
      ElMessage.info(`${game.players[playerId].name}：不出`)
    }
    
    currentPlayer.value = result.nextPlayer
    
    if (game.players[result.nextPlayer].isAI) {
      setTimeout(() => runAIPlay(), 700)
    }
  }
}

const handleCanvasClick = (e) => {
  if (!game || !renderer) return
  if (gameState.value !== 'playing') return
  if (game.currentPlayer !== 0) return
  
  const rect = canvasRef.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  
  const cardIndex = renderer.getCardAtPosition(x, y, game.players[0].hand, 'bottom')
  
  if (cardIndex >= 0) {
    const card = game.players[0].hand[cardIndex]
    renderer.toggleCardSelection(card.id)
    updateUI()
  }
}

const handleCanvasMouseMove = (e) => {
  if (!game || !renderer) return
  
  const rect = canvasRef.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  
  const cardIndex = renderer.getCardAtPosition(x, y, game.players[0].hand, 'bottom')
  
  if (cardIndex >= 0) {
    renderer.hoverCardIndex = cardIndex
    canvasRef.value.style.cursor = 'pointer'
  } else {
    renderer.hoverCardIndex = -1
    canvasRef.value.style.cursor = 'default'
  }
  
  if (gameState.value === 'playing') {
    updateUI()
  }
}

const handleCanvasMouseLeave = () => {
  if (renderer) {
    renderer.hoverCardIndex = -1
    if (gameState.value === 'playing') {
      updateUI()
    }
  }
}

const updateUI = () => {
  if (!game || !renderer) return
  
  internalGameState.value = game.gameState
  internalCurrentPlayer.value = game.currentPlayer
  selectedCount.value = renderer.selectedCards.size
  
  gameState.value = game.gameState
  currentPlayer.value = game.currentPlayer
  
  renderer.render(game, { showBottomCards: showBottomCards.value })
  
  updateTipText()
}

const updateTipText = () => {
  if (internalGameState.value === 'waiting') {
    tipText.value = '点击开始游戏按钮开始对局'
  } else if (internalGameState.value === 'calling') {
    if (internalCurrentPlayer.value === 0) {
      tipText.value = '轮到你叫地主，请选择'
    } else {
      tipText.value = `${game.players[internalCurrentPlayer.value].name}正在决定是否叫地主...`
    }
  } else if (internalGameState.value === 'game_over') {
    tipText.value = '游戏结束'
  } else if (internalCurrentPlayer.value === 0) {
    const selected = renderer.getSelectedCards(game.players[0].hand)
    if (selected.length > 0) {
      const cardType = getCardType(selected)
      if (cardType.type === 'invalid') {
        tipText.value = '无效牌型，请重新选择'
      } else {
        tipText.value = `已选择 ${selected.length} 张牌 - ${CARD_TYPE_NAMES[cardType.type] || '牌型'}`
      }
    } else {
      tipText.value = '你的回合：点击选择要出的牌'
    }
  } else {
    tipText.value = `${game.players[internalCurrentPlayer.value].name}思考中...`
  }
}

const recordResult = async () => {
  try {
    const result = isPlayerWin.value ? 'win' : 'lose'
    const score = isPlayerWin.value ? 20 : -10
    
    await statsApi.recordGame({
      game_type: 'landlord',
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

const handleResize = () => {
  if (!canvasRef.value || !renderer) return
  const wrapper = canvasRef.value.parentElement
  canvasRef.value.width = wrapper.clientWidth
  canvasRef.value.height = 480
  renderer.width = wrapper.clientWidth
  renderer.height = 480
  if (game) {
    renderer.render(game, { showBottomCards: showBottomCards.value })
  }
}

onMounted(() => {
  settingsStore.fetchSettings()
  initGame()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.landlord-game {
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

.game-status {
  display: flex;
  gap: 10px;
}

.game-canvas-wrapper {
  flex: 1;
  position: relative;
  background: #245435;
  border-radius: 16px;
  overflow: hidden;
  min-height: 400px;
}

.game-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

.game-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(5px);
}

.overlay-content {
  text-align: center;
  color: #fff;
}

.overlay-content h2 {
  font-size: 32px;
  margin-bottom: 12px;
}

.overlay-content h2.win {
  color: #67c23a;
  text-shadow: 0 0 20px rgba(103, 194, 58, 0.5);
}

.overlay-content h2.lose {
  color: #f56c6c;
}

.overlay-content p {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 24px;
}

.result-desc {
  font-size: 18px !important;
  margin-bottom: 20px !important;
}

.result-actions {
  display: flex;
  gap: 16px;
  justify-content: center;
}

.call-panel {
  position: absolute;
  bottom: 120px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.8);
  border-radius: 12px;
  padding: 20px 30px;
}

.call-content {
  text-align: center;
  color: #fff;
}

.call-content h3 {
  margin-bottom: 16px;
  font-size: 18px;
}

.call-buttons {
  display: flex;
  gap: 16px;
  justify-content: center;
}

.game-controls {
  padding: 16px 20px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 12px;
  margin-top: 16px;
}

.action-buttons {
  display: flex;
  gap: 16px;
  justify-content: center;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.action-btn {
  min-width: 90px;
  border-radius: 8px;
}

.play-btn {
  background: linear-gradient(135deg, #27ae60, #2ecc71);
  border: none;
}

.tip-text {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

@media (max-width: 768px) {
  .game-title {
    font-size: 16px;
  }
  
  .action-btn {
    min-width: 65px;
    font-size: 12px;
  }
}
</style>
