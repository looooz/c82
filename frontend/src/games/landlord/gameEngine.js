import { createAllCards, shuffleCards, sortCards } from './cards.js'
import { getCardType, canBeat, CARD_TYPES } from './cardTypes.js'
import { aiPlay, aiCallLandlord } from './ai.js'

export const GAME_STATE = {
  WAITING: 'waiting',
  CALLING: 'calling',
  PLAYING: 'playing',
  GAME_OVER: 'game_over'
}

export const PLAYER_POSITIONS = {
  BOTTOM: 0,
  LEFT: 1,
  RIGHT: 2
}

export class LandlordGame {
  constructor(difficulty = 'medium') {
    this.difficulty = difficulty
    this.reset()
  }

  reset() {
    const allCards = createAllCards()
    this.cards = shuffleCards(allCards)
    
    this.players = [
      { id: 0, name: '玩家', hand: [], isAI: false, isLandlord: false, position: 'bottom' },
      { id: 1, name: 'AI左', hand: [], isAI: true, isLandlord: false, position: 'left' },
      { id: 2, name: 'AI右', hand: [], isAI: true, isLandlord: false, position: 'right' }
    ]
    
    this.bottomCards = []
    this.currentPlayer = 0
    this.lastPlayedCards = []
    this.lastPlayer = -1
    this.passCount = 0
    this.landlord = -1
    this.gameState = GAME_STATE.WAITING
    this.winner = null
    this.turnCount = 0
    this.callCount = 0
  }

  startGame() {
    this.reset()
    
    for (let i = 0; i < 17; i++) {
      this.players[0].hand.push(this.cards[i])
      this.players[1].hand.push(this.cards[i + 17])
      this.players[2].hand.push(this.cards[i + 34])
    }
    
    this.bottomCards = this.cards.slice(51, 54)
    
    for (let i = 0; i < 3; i++) {
      this.players[i].hand = sortCards(this.players[i].hand)
    }
    
    this.currentPlayer = Math.floor(Math.random() * 3)
    this.gameState = GAME_STATE.CALLING
    this.callCount = 0
    
    return { 
      currentPlayer: this.currentPlayer,
      bottomCards: this.bottomCards
    }
  }

  callLandlord(playerId, call) {
    if (this.gameState !== GAME_STATE.CALLING) return false
    
    this.callCount++
    
    if (call) {
      this.landlord = playerId
      this.players[playerId].isLandlord = true
      
      this.players[playerId].hand.push(...this.bottomCards)
      this.players[playerId].hand = sortCards(this.players[playerId].hand)
      
      this.currentPlayer = playerId
      this.lastPlayer = -1
      this.lastPlayedCards = []
      this.gameState = GAME_STATE.PLAYING
      this.turnCount = 0
      
      return { success: true, landlord: playerId, gameStarted: true }
    }
    
    if (this.callCount >= 3) {
      if (this.landlord === -1) {
        return { success: true, restart: true }
      }
    }
    
    this.currentPlayer = (this.currentPlayer + 1) % 3
    return { success: true, nextPlayer: this.currentPlayer }
  }

  aiCallLandlord(playerId) {
    const player = this.players[playerId]
    if (!player.isAI) return false
    
    return aiCallLandlord(player.hand, this.difficulty)
  }

  playCards(playerId, cards) {
    if (this.gameState !== GAME_STATE.PLAYING) return { success: false }
    if (playerId !== this.currentPlayer) return { success: false }
    
    const player = this.players[playerId]
    
    if (cards === null || cards === undefined || (Array.isArray(cards) && cards.length === 0)) {
      if (this.lastPlayer === playerId || this.lastPlayer === -1) {
        return { success: false, reason: '必须出牌' }
      }
      
      this.passCount++
      this.currentPlayer = (this.currentPlayer + 1) % 3
      this.turnCount++
      
      if (this.passCount >= 2) {
        this.lastPlayedCards = []
        this.lastPlayer = -1
        this.passCount = 0
      }
      
      return { success: true, passed: true, nextPlayer: this.currentPlayer }
    }
    
    if (!Array.isArray(cards) || cards.length === 0) {
      return { success: false, reason: '无效牌' }
    }
    
    const cardType = getCardType(cards)
    if (cardType.type === CARD_TYPES.INVALID) {
      return { success: false, reason: '无效牌型' }
    }
    
    if (this.lastPlayedCards.length > 0 && this.lastPlayer !== playerId) {
      if (!canBeat(cards, this.lastPlayedCards)) {
        return { success: false, reason: '打不过上家的牌' }
      }
    }
    
    for (const card of cards) {
      const idx = player.hand.findIndex(c => c.id === card.id)
      if (idx === -1) {
        return { success: false, reason: '手牌中没有这些牌' }
      }
    }
    
    for (const card of cards) {
      const idx = player.hand.findIndex(c => c.id === card.id)
      if (idx !== -1) {
        player.hand.splice(idx, 1)
      }
    }
    
    this.lastPlayedCards = [...cards]
    this.lastPlayer = playerId
    this.passCount = 0
    
    if (player.hand.length === 0) {
      this.gameState = GAME_STATE.GAME_OVER
      this.winner = player.isLandlord ? playerId : (playerId === 0 ? 0 : (playerId === 1 ? 2 : 2))
      
      if (player.isLandlord) {
        this.winner = { type: 'landlord', playerId }
      } else {
        this.winner = { type: 'farmer', playerId }
      }
      
      return { success: true, gameOver: true, winner: this.winner }
    }
    
    this.currentPlayer = (this.currentPlayer + 1) % 3
    this.turnCount++
    
    return { 
      success: true, 
      cards, 
      cardType,
      nextPlayer: this.currentPlayer,
      handLeft: player.hand.length
    }
  }

  aiPlayTurn(playerId) {
    const player = this.players[playerId]
    if (!player.isAI) return null
    
    const isLandlord = player.isLandlord
    
    const cards = aiPlay(
      player.hand, 
      this.lastPlayer === playerId ? [] : this.lastPlayedCards,
      this.difficulty,
      isLandlord,
      this.turnCount
    )
    
    if (cards && cards.length > 0) {
      const result = this.playCards(playerId, cards)
      return result
    } else {
      return this.playCards(playerId, [])
    }
  }

  getPlayer(playerId) {
    return this.players[playerId]
  }

  getPlayerHand(playerId) {
    return this.players[playerId].hand
  }

  isPlayerTurn(playerId) {
    return this.currentPlayer === playerId && this.gameState === GAME_STATE.PLAYING
  }
}
