import { createAllTiles, shuffleTiles, sortTiles, getTileKey } from './tiles.js'
import { canHu, calculateFan, getFanNames } from './winChecker.js'
import { aiDiscard, aiDecidePeng, aiDecideGang, aiDecideHu } from './ai.js'

export const GAME_STATE = {
  WAITING: 'waiting',
  PLAYING: 'playing',
  DRAWING: 'drawing',
  DISCARDING: 'discarding',
  PENDING_ACTION: 'pending_action',
  GAME_OVER: 'game_over'
}

export const PLAYER_POSITIONS = {
  BOTTOM: 0,
  RIGHT: 1,
  TOP: 2
}

export class MahjongGame {
  constructor(difficulty = 'medium') {
    this.difficulty = difficulty
    this.reset()
  }

  reset() {
    const allTiles = createAllTiles()
    this.tiles = shuffleTiles(allTiles)
    this.tileIndex = 0
    
    this.players = [
      { id: 0, name: '玩家', hand: [], revealed: [], isAI: false, position: 'bottom' },
      { id: 1, name: 'AI右', hand: [], revealed: [], isAI: true, position: 'right' },
      { id: 2, name: 'AI上', hand: [], revealed: [], isAI: true, position: 'top' }
    ]
    
    this.currentPlayer = 0
    this.lastDiscard = null
    this.lastDiscarder = null
    this.discardedTiles = [[], [], []]
    this.pendingAction = null
    this.gameState = GAME_STATE.WAITING
    this.winner = null
    this.winInfo = null
    this.turnCount = 0
  }

  startGame() {
    this.reset()
    
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 13; j++) {
        this.players[i].hand.push(this.tiles[this.tileIndex++])
      }
      this.players[i].hand = sortTiles(this.players[i].hand)
    }
    
    this.currentPlayer = Math.floor(Math.random() * 3)
    this.gameState = GAME_STATE.DRAWING
    return this.drawTile()
  }

  drawTile() {
    if (this.tileIndex >= this.tiles.length) {
      this.gameState = GAME_STATE.GAME_OVER
      this.winner = null
      return { gameOver: true, reason: 'draw' }
    }
    
    const player = this.players[this.currentPlayer]
    const tile = this.tiles[this.tileIndex++]
    player.hand.push(tile)
    player.hand = sortTiles(player.hand)
    
    const huResult = canHu(player.hand)
    if (huResult.canHu && !player.isAI) {
      this.pendingAction = { type: 'hu', tile, from: 'draw' }
      this.gameState = GAME_STATE.PENDING_ACTION
      return { draw: tile, canHu: true, huResult, player: this.currentPlayer }
    }
    
    if (huResult.canHu && player.isAI && aiDecideHu(player.hand, null, this.difficulty)) {
      this.tryWin(this.currentPlayer, tile, 'draw')
      return { draw: tile, hu: true, player: this.currentPlayer }
    }
    
    this.gameState = GAME_STATE.DISCARDING
    return { draw: tile, player: this.currentPlayer, canDiscard: player.isAI ? false : true }
  }

  discardTile(playerId, tile) {
    const player = this.players[playerId]
    const tileIndex = player.hand.findIndex(t => t.id === tile.id)
    
    if (tileIndex === -1) return false
    
    player.hand.splice(tileIndex, 1)
    this.lastDiscard = tile
    this.lastDiscarder = playerId
    this.discardedTiles[playerId].push(tile)
    
    let hasAction = false
    for (let i = 0; i < 3; i++) {
      if (i === playerId) continue
      
      const otherPlayer = this.players[i]
      
      const huResult = canHu(otherPlayer.hand, tile)
      if (huResult.canHu) {
        if (otherPlayer.isAI) {
          if (aiDecideHu(otherPlayer.hand, tile, this.difficulty)) {
            this.tryWin(i, tile, 'discard')
            return { discarded: true, hu: true, winner: i }
          }
        } else {
          this.pendingAction = { type: 'hu', tile, from: 'discard', discarder: playerId }
          this.gameState = GAME_STATE.PENDING_ACTION
          hasAction = true
        }
      }
      
      if (otherPlayer.isAI && aiDecideGang(otherPlayer.hand, tile, this.difficulty)) {
        this.doGang(i, tile, playerId)
        return { discarded: true, gang: true, player: i }
      }
      
      if (otherPlayer.isAI && aiDecidePeng(otherPlayer.hand, tile, this.difficulty)) {
        this.doPeng(i, tile, playerId)
        return { discarded: true, peng: true, player: i }
      }
    }
    
    if (hasAction) {
      return { discarded: true, pendingAction: this.pendingAction }
    }
    
    this.nextPlayer()
    return { discarded: true, nextPlayer: this.currentPlayer }
  }

  doPeng(playerId, tile, fromPlayer) {
    const player = this.players[playerId]
    
    for (let i = 0; i < 2; i++) {
      const idx = player.hand.findIndex(t => getTileKey(t) === getTileKey(tile))
      if (idx !== -1) {
        player.hand.splice(idx, 1)
      }
    }
    
    player.revealed.push({
      type: 'peng',
      tiles: [tile, tile, tile],
      from: fromPlayer
    })
    
    this.currentPlayer = playerId
    this.gameState = GAME_STATE.DISCARDING
  }

  doGang(playerId, tile, fromPlayer) {
    const player = this.players[playerId]
    
    for (let i = 0; i < 3; i++) {
      const idx = player.hand.findIndex(t => getTileKey(t) === getTileKey(tile))
      if (idx !== -1) {
        player.hand.splice(idx, 1)
      }
    }
    
    player.revealed.push({
      type: 'gang',
      tiles: [tile, tile, tile, tile],
      from: fromPlayer
    })
    
    const gangTile = this.tiles[this.tileIndex++]
    player.hand.push(gangTile)
    player.hand = sortTiles(player.hand)
    
    this.currentPlayer = playerId
    
    const huResult = canHu(player.hand)
    if (huResult.canHu && player.isAI) {
      this.tryWin(playerId, gangTile, 'gang')
      return { gang: true, hu: true }
    }
    
    this.gameState = GAME_STATE.DISCARDING
    return { gang: true, tile: gangTile }
  }

  tryWin(playerId, tile, from) {
    const player = this.players[playerId]
    const allTiles = from === 'draw' ? player.hand : [...player.hand, tile]
    const huResult = canHu(player.hand, from === 'discard' ? tile : null)
    
    if (huResult.canHu) {
      this.gameState = GAME_STATE.GAME_OVER
      this.winner = playerId
      this.winInfo = {
        fan: calculateFan(huResult.fanTypes),
        fanNames: getFanNames(huResult.fanTypes),
        tile,
        from,
        hand: allTiles
      }
      return true
    }
    return false
  }

  playerHu(playerId) {
    if (this.gameState !== GAME_STATE.PENDING_ACTION) return false
    
    const player = this.players[playerId]
    let tile = this.pendingAction.tile
    
    if (this.pendingAction.from === 'draw') {
      return this.tryWin(playerId, tile, 'draw')
    } else {
      const idx = player.hand.findIndex(t => t.id === tile.id)
      if (idx === -1) {
        return this.tryWin(playerId, tile, 'discard')
      }
    }
    return false
  }

  playerPeng(playerId) {
    if (this.gameState !== GAME_STATE.PENDING_ACTION) return false
    if (!this.lastDiscard) return false
    
    const player = this.players[playerId]
    const counts = {}
    for (const t of player.hand) {
      const key = getTileKey(t)
      counts[key] = (counts[key] || 0) + 1
    }
    
    const key = getTileKey(this.lastDiscard)
    if ((counts[key] || 0) < 2) return false
    
    this.doPeng(playerId, this.lastDiscard, this.lastDiscarder)
    this.pendingAction = null
    return true
  }

  playerGang(playerId) {
    if (!this.lastDiscard && this.gameState !== GAME_STATE.DISCARDING) return false
    
    const player = this.players[playerId]
    const counts = {}
    for (const t of player.hand) {
      const key = getTileKey(t)
      counts[key] = (counts[key] || 0) + 1
    }
    
    const tile = this.lastDiscard || player.hand[0]
    const key = getTileKey(tile)
    
    if ((counts[key] || 0) < 3) return false
    
    if (this.lastDiscard) {
      this.doGang(playerId, this.lastDiscard, this.lastDiscarder)
    } else {
      this.doGang(playerId, tile, playerId)
    }
    
    this.pendingAction = null
    return true
  }

  skipAction() {
    this.pendingAction = null
    this.nextPlayer()
    this.gameState = GAME_STATE.DRAWING
  }

  nextPlayer() {
    this.currentPlayer = (this.currentPlayer + 1) % 3
    this.turnCount++
  }

  async aiTurn(delay = 1000) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const player = this.players[this.currentPlayer]
        if (!player.isAI) {
          resolve(null)
          return
        }
        
        if (this.gameState !== GAME_STATE.DISCARDING) {
          resolve(null)
          return
        }
        
        const allDiscarded = [...this.discardedTiles[0], ...this.discardedTiles[1], ...this.discardedTiles[2]]
        const allRevealed = []
        for (const p of this.players) {
          for (const r of p.revealed) {
            allRevealed.push(...r.tiles)
          }
        }
        
        const discardTile = aiDiscard(player.hand, this.difficulty, allDiscarded, allRevealed)
        const result = this.discardTile(this.currentPlayer, discardTile)
        resolve({ ...result, discardedTile: discardTile })
      }, delay)
    })
  }

  getPlayer(playerId) {
    return this.players[playerId]
  }

  getPlayerHand(playerId) {
    return this.players[playerId].hand
  }

  getRemainingTilesCount() {
    return Math.max(0, this.tiles.length - this.tileIndex)
  }
}
