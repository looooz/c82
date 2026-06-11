<template>
  <div class="mahjong-game">
    <div class="game-header">
      <el-button @click="goBack" plain>
        <el-icon><ArrowLeft /></el-icon>
        返回大厅
      </el-button>
      <div class="game-title">
        <el-icon color="#ffd700"><Trophy /></el-icon>
        <span>四川麻将 · 血战到底</span>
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
          <h2>四川麻将</h2>
          <p>三人对战 · 缺一门 · 血战到底</p>
          <el-button type="primary" size="large" @click="startGame">
            <el-icon><VideoPlay /></el-icon>
            开始游戏
          </el-button>
        </div>
      </div>

      <div v-if="gameState === 'game_over'" class="game-overlay">
        <div class="overlay-content result-content">
          <h2 :class="winner === 0 ? 'win' : 'lose'">
            {{ winner === 0 ? '🎉 你赢了！' : '😔 你输了' }}
          </h2>
          <div v-if="winInfo" class="win-info">
            <p class="fan-count">{{ winInfo.fan }} 番</p>
            <div class="fan-types">
              <el-tag v-for="name in winInfo.fanNames" :key="name" size="small" type="warning">
                {{ name }}
              </el-tag>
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
    </div>

    <div class="game-controls">
      <div class="action-buttons">
        <el-button 
          type="success" 
          size="large" 
          :disabled="!canHu"
          @click="doHu"
          class="action-btn hu-btn"
        >
          <el-icon><Medal /></el-icon>
          胡牌
        </el-button>
        
        <el-button 
          type="warning" 
          size="large" 
          :disabled="!canGang"
          @click="doGang"
          class="action-btn"
        >
          <el-icon><Grid /></el-icon>
          杠
        </el-button>
        
        <el-button 
          type="primary" 
          size="large" 
          :disabled="!canPeng"
          @click="doPeng"
          class="action-btn"
        >
          <el-icon><CopyDocument /></el-icon>
          碰
        </el-button>
        
        <el-button 
          type="info" 
          size="large" 
          :disabled="!canSkip"
          @click="doSkip"
          class="action-btn"
        >
          <el-icon><Close /></el-icon>
          跳过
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
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { statsApi } from '@/api'
import { ElMessage } from 'element-plus'
import { MahjongGame, GAME_STATE } from '@/games/mahjong/gameEngine.js'
import { MahjongRenderer } from '@/games/mahjong/renderer.js'

const router = useRouter()
const settingsStore = useSettingsStore()

const canvasRef = ref(null)
let game = null
let renderer = null
let animationId = null

const gameState = ref('waiting')
const winner = ref(null)
const winInfo = ref(null)
const canHu = ref(false)
const canPeng = ref(false)
const canGang = ref(false)
const canSkip = ref(false)
const tipText = ref('点击开始游戏按钮开始对局')
const selectedTileId = ref(null)

const difficultyText = computed(() => {
  const map = { easy: '简单', medium: '中等', hard: '困难' }
  return map[settingsStore.aiDifficulty] || '中等'
})

const difficultyTagType = computed(() => {
  const map = { easy: 'success', medium: 'warning', hard: 'danger' }
  return map[settingsStore.aiDifficulty] || 'warning'
})

const initGame = () => {
  if (!canvasRef.value) return
  
  const canvas = canvasRef.value
  const wrapper = canvas.parentElement
  
  canvas.width = wrapper.clientWidth
  canvas.height = 500
  
  game = new MahjongGame(settingsStore.aiDifficulty)
  renderer = new MahjongRenderer(canvas)
  
  gameState.value = 'waiting'
  updateUI()
}

const startGame = () => {
  game = new MahjongGame(settingsStore.aiDifficulty)
  winner.value = null
  winInfo.value = null
  selectedTileId.value = null
  
  const result = game.startGame()
  gameState.value = game.gameState
  
  updateUI()
  
  if (game.players[game.currentPlayer].isAI) {
    runAITurn()
  }
}

const updateUI = () => {
  if (!game || !renderer) return
  
  renderer.render(game)
  
  const isPlayerTurn = game.currentPlayer === 0
  
  canHu.value = game.pendingAction?.type === 'hu' && game.gameState === GAME_STATE.PENDING_ACTION
  canPeng.value = game.pendingAction?.type === 'peng' || 
    (game.lastDiscard && game.lastDiscarder !== 0 && canPengCheck())
  canGang.value = canGangCheck()
  canSkip.value = game.gameState === GAME_STATE.PENDING_ACTION
  
  if (game.gameState === GAME_STATE.GAME_OVER) {
    gameState.value = 'game_over'
    winner.value = game.winner
    winInfo.value = game.winInfo
    recordResult()
  } else if (game.gameState === GAME_STATE.WAITING) {
    gameState.value = 'waiting'
  } else {
    gameState.value = 'playing'
  }
  
  updateTipText()
}

const canPengCheck = () => {
  if (!game.lastDiscard || game.lastDiscarder === 0) return false
  const playerHand = game.players[0].hand
  let count = 0
  for (const t of playerHand) {
    if (t.type === game.lastDiscard.type && t.value === game.lastDiscard.value) {
      count++
    }
  }
  return count >= 2
}

const canGangCheck = () => {
  const playerHand = game.players[0].hand
  const counts = {}
  
  for (const t of playerHand) {
    const key = `${t.type}_${t.value}`
    counts[key] = (counts[key] || 0) + 1
  }
  
  if (game.lastDiscard && game.lastDiscarder !== 0) {
    const key = `${game.lastDiscard.type}_${game.lastDiscard.value}`
    if ((counts[key] || 0) >= 3) return true
  }
  
  for (const key in counts) {
    if (counts[key] >= 4) return true
  }
  
  return false
}

const updateTipText = () => {
  if (game.gameState === GAME_STATE.WAITING) {
    tipText.value = '点击开始游戏按钮开始对局'
  } else if (game.gameState === GAME_STATE.GAME_OVER) {
    tipText.value = '游戏结束'
  } else if (game.gameState === GAME_STATE.PENDING_ACTION) {
    tipText.value = '请选择操作：胡、碰、杠或跳过'
  } else if (game.currentPlayer === 0) {
    if (game.gameState === GAME_STATE.DISCARDING) {
      tipText.value = '你的回合：点击手牌选择要打出的牌'
    } else {
      tipText.value = '你的回合'
    }
  } else {
    const player = game.players[game.currentPlayer]
    tipText.value = `${player.name}思考中...`
  }
}

const handleCanvasClick = (e) => {
  if (!game || !renderer) return
  if (game.currentPlayer !== 0) return
  if (game.gameState !== GAME_STATE.DISCARDING) return
  
  const rect = canvasRef.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  
  const tileIndex = renderer.getTileAtPosition(x, y, game.players[0].hand, 'bottom')
  
  if (tileIndex >= 0) {
    const tile = game.players[0].hand[tileIndex]
    discardTile(tile)
  }
}

const handleCanvasMouseMove = (e) => {
  if (!game || !renderer) return
  
  const rect = canvasRef.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  
  const tileIndex = renderer.getTileAtPosition(x, y, game.players[0].hand, 'bottom')
  
  if (tileIndex >= 0) {
    const tile = game.players[0].hand[tileIndex]
    renderer.hoverTile = tile.id
    canvasRef.value.style.cursor = 'pointer'
  } else {
    renderer.hoverTile = null
    canvasRef.value.style.cursor = 'default'
  }
  
  if (gameState.value === 'playing') {
    renderer.render(game)
  }
}

const handleCanvasMouseLeave = () => {
  if (renderer) {
    renderer.hoverTile = null
    if (gameState.value === 'playing') {
      renderer.render(game)
    }
  }
}

const discardTile = (tile) => {
  if (game.currentPlayer !== 0) return
  if (game.gameState !== GAME_STATE.DISCARDING) return
  
  const result = game.discardTile(0, tile)
  selectedTileId.value = null
  renderer.selectedTile = null
  
  updateUI()
  
  if (result.hu) {
    return
  }
  
  if (result.nextPlayer !== undefined && game.currentPlayer !== 0) {
    setTimeout(() => {
      game.gameState = GAME_STATE.DRAWING
      runAITurn()
    }, 500)
  }
}

const doHu = () => {
  if (!canHu.value) return
  
  const success = game.playerHu(0)
  if (success) {
    updateUI()
  }
}

const doPeng = () => {
  if (!canPeng.value) return
  
  const success = game.playerPeng(0)
  if (success) {
    canPeng.value = false
    game.pendingAction = null
    game.gameState = GAME_STATE.DISCARDING
    updateUI()
    ElMessage.success('碰！')
  }
}

const doGang = () => {
  if (!canGang.value) return
  
  const success = game.playerGang(0)
  if (success) {
    canGang.value = false
    game.pendingAction = null
    updateUI()
    ElMessage.success('杠！')
    
    if (game.gameState !== GAME_STATE.GAME_OVER) {
      setTimeout(() => {
        if (game.currentPlayer === 0 && game.gameState === GAME_STATE.DISCARDING) {
          updateUI()
        }
      }, 500)
    }
  }
}

const doSkip = () => {
  if (!canSkip.value) return
  
  game.skipAction()
  canSkip.value = false
  canHu.value = false
  canPeng.value = false
  canGang.value = false
  updateUI()
  
  if (game.currentPlayer !== 0) {
    setTimeout(() => {
      game.gameState = GAME_STATE.DRAWING
      runAITurn()
    }, 300)
  } else {
    setTimeout(() => {
      game.gameState = GAME_STATE.DRAWING
      const drawResult = game.drawTile()
      updateUI()
    }, 300)
  }
}

const runAITurn = async () => {
  if (!game || game.gameState === GAME_STATE.GAME_OVER) return
  
  const player = game.players[game.currentPlayer]
  if (!player.isAI) return
  
  const delay = 800 / settingsStore.gameSpeed
  
  if (game.gameState === GAME_STATE.DRAWING) {
    const drawResult = game.drawTile()
    updateUI()
    
    if (drawResult.gameOver || drawResult.hu) {
      return
    }
    
    await new Promise(resolve => setTimeout(resolve, delay))
  }
  
  if (game.gameState === GAME_STATE.DISCARDING) {
    const result = await game.aiTurn(delay)
    
    if (result) {
      updateUI()
      
      if (result.hu) {
        return
      }
      
      if (result.pendingAction) {
        return
      }
      
      if (result.nextPlayer !== undefined) {
        if (game.currentPlayer !== 0) {
          setTimeout(() => {
            game.gameState = GAME_STATE.DRAWING
            runAITurn()
          }, 300)
        } else {
          setTimeout(() => {
            game.gameState = GAME_STATE.DRAWING
            const drawResult = game.drawTile()
            updateUI()
            if (drawResult.gameOver || drawResult.hu) {
              return
            }
          }, 300)
        }
      }
    }
  }
}

const recordResult = async () => {
  try {
    const result = winner.value === 0 ? 'win' : 'lose'
    const score = winner.value === 0 ? (winInfo.value?.fan || 1) * 10 : -10
    
    await statsApi.recordGame({
      game_type: 'mahjong',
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
  canvasRef.value.height = 500
  renderer.width = wrapper.clientWidth
  renderer.height = 500
  if (game) {
    renderer.render(game)
  }
}

onMounted(() => {
  settingsStore.fetchSettings()
  initGame()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.mahjong-game {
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
  background: #1a3d28;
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

.result-content .win-info {
  margin-bottom: 24px;
}

.fan-count {
  font-size: 28px;
  font-weight: bold;
  color: #e6a23c;
  margin-bottom: 12px;
}

.fan-types {
  display: flex;
  gap: 8px;
  justify-content: center;
  flex-wrap: wrap;
}

.result-actions {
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
}

.action-btn {
  min-width: 100px;
  border-radius: 8px;
}

.hu-btn {
  background: linear-gradient(135deg, #ff6b6b, #ee5a24);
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
    min-width: 70px;
    font-size: 12px;
  }
}
</style>
