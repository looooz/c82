import { CARD_COLORS, CARD_NAMES } from './cards.js'

const CARD_WIDTH = 60
const CARD_HEIGHT = 84
const CARD_GAP = 6
const OVERLAP = 25

export class LandlordRenderer {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.width = canvas.width
    this.height = canvas.height
    this.selectedCards = new Set()
    this.hoverCardIndex = -1
  }

  resize(width, height) {
    this.width = width
    this.height = height
    this.canvas.width = width
    this.canvas.height = height
  }

  clear() {
    const gradient = this.ctx.createRadialGradient(
      this.width / 2, this.height / 2, 0,
      this.width / 2, this.height / 2, this.width / 2
    )
    gradient.addColorStop(0, '#3d7a4f')
    gradient.addColorStop(1, '#245435')
    this.ctx.fillStyle = gradient
    this.ctx.fillRect(0, 0, this.width, this.height)
    
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)'
    this.ctx.lineWidth = 1
    for (let i = 0; i < this.width; i += 30) {
      this.ctx.beginPath()
      this.ctx.moveTo(i, 0)
      this.ctx.lineTo(i, this.height)
      this.ctx.stroke()
    }
    for (let i = 0; i < this.height; i += 30) {
      this.ctx.beginPath()
      this.ctx.moveTo(0, i)
      this.ctx.lineTo(this.width, i)
      this.ctx.stroke()
    }
  }

  drawCard(x, y, card, options = {}) {
    const { 
      isBack = false, 
      isSelected = false, 
      isHover = false,
      scale = 1,
      opacity = 1,
      highlight = false
    } = options
    
    const w = CARD_WIDTH * scale
    const h = CARD_HEIGHT * scale
    
    this.ctx.save()
    this.ctx.globalAlpha = opacity
    
    let drawY = y
    if (isSelected) {
      drawY -= 20
    }
    if (isHover && !isSelected) {
      drawY -= 10
    }
    
    if (highlight) {
      this.ctx.shadowColor = '#ffd700'
      this.ctx.shadowBlur = 15
    }
    
    const drawRoundRect = (x, y, w, h, r) => {
      this.ctx.beginPath()
      this.ctx.moveTo(x + r, y)
      this.ctx.lineTo(x + w - r, y)
      this.ctx.quadraticCurveTo(x + w, y, x + w, y + r)
      this.ctx.lineTo(x + w, y + h - r)
      this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
      this.ctx.lineTo(x + r, y + h)
      this.ctx.quadraticCurveTo(x, y + h, x, y + h - r)
      this.ctx.lineTo(x, y + r)
      this.ctx.quadraticCurveTo(x, y, x + r, y)
      this.ctx.closePath()
    }
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.25)'
    drawRoundRect(x + 2, y + 3, w, h, 6)
    this.ctx.fill()
    
    const cardGradient = this.ctx.createLinearGradient(x, drawY, x, drawY + h)
    if (isBack) {
      cardGradient.addColorStop(0, '#c0392b')
      cardGradient.addColorStop(1, '#922b21')
    } else {
      cardGradient.addColorStop(0, '#ffffff')
      cardGradient.addColorStop(1, '#f5f0e8')
    }
    
    this.ctx.fillStyle = cardGradient
    drawRoundRect(x, drawY, w, h, 6)
    this.ctx.fill()
    
    this.ctx.strokeStyle = isBack ? '#7b241c' : '#c9b896'
    this.ctx.lineWidth = 1.5
    drawRoundRect(x, drawY, w, h, 6)
    this.ctx.stroke()
    
    if (isBack) {
      this.ctx.strokeStyle = 'rgba(255, 215, 0, 0.3)'
      this.ctx.lineWidth = 2
      drawRoundRect(x + 6, drawY + 6, w - 12, h - 12, 4)
      this.ctx.stroke()
      
      this.ctx.fillStyle = 'rgba(255, 215, 0, 0.4)'
      this.ctx.font = `bold ${18 * scale}px Arial`
      this.ctx.textAlign = 'center'
      this.ctx.textBaseline = 'middle'
      this.ctx.fillText('♠', x + w / 2, drawY + h / 2)
    } else {
      let color = CARD_COLORS[card.suit]
      if (Array.isArray(color)) {
        color = card.value === 17 ? color[1] : color[0]
      }
      const suitSymbol = CARD_NAMES[card.suit] || ''
      
      this.ctx.fillStyle = color
      
      if (card.suit === 'joker') {
        this.ctx.font = `bold ${14 * scale}px Arial`
        this.ctx.textAlign = 'center'
        this.ctx.textBaseline = 'top'
        this.ctx.fillText(card.name, x + w / 2, drawY + 8)
        
        this.ctx.font = `bold ${22 * scale}px Arial`
        this.ctx.textBaseline = 'middle'
        this.ctx.fillText(card.name, x + w / 2, drawY + h / 2 + 5)
        
        this.ctx.save()
        this.ctx.translate(x + w / 2, drawY + h - 8)
        this.ctx.rotate(Math.PI)
        this.ctx.font = `bold ${14 * scale}px Arial`
        this.ctx.textBaseline = 'top'
        this.ctx.fillText(card.name, 0, 0)
        this.ctx.restore()
      } else {
        this.ctx.font = `bold ${16 * scale}px Arial`
        this.ctx.textAlign = 'left'
        this.ctx.textBaseline = 'top'
        this.ctx.fillText(card.name, x + 6, drawY + 6)
        
        this.ctx.font = `${14 * scale}px Arial`
        this.ctx.fillText(suitSymbol, x + 6, drawY + 22)
        
        this.ctx.font = `${28 * scale}px Arial`
        this.ctx.textAlign = 'center'
        this.ctx.textBaseline = 'middle'
        this.ctx.fillText(suitSymbol, x + w / 2, drawY + h / 2 + 5)
        
        this.ctx.font = `bold ${16 * scale}px Arial`
        this.ctx.textAlign = 'right'
        this.ctx.textBaseline = 'bottom'
        this.ctx.fillText(card.name, x + w - 6, drawY + h - 6)
        
        this.ctx.save()
        this.ctx.translate(x + w - 6, drawY + h - 22)
        this.ctx.rotate(Math.PI)
        this.ctx.font = `${14 * scale}px Arial`
        this.ctx.textAlign = 'right'
        this.ctx.textBaseline = 'bottom'
        this.ctx.fillText(suitSymbol, 0, 0)
        this.ctx.restore()
      }
    }
    
    this.ctx.restore()
  }

  drawPlayerHand(cards, position, options = {}) {
    const { 
      isBack = false, 
      selectedIds = new Set(), 
      hoverIndex = -1,
      scale = 1
    } = options
    
    const w = CARD_WIDTH * scale
    const overlap = OVERLAP * scale
    const totalWidth = w + (cards.length - 1) * overlap
    
    let startX, startY
    
    switch (position) {
      case 'bottom':
        startX = (this.width - totalWidth) / 2
        startY = this.height - CARD_HEIGHT * scale - 15
        break
      case 'top':
        startX = (this.width - totalWidth) / 2
        startY = 15
        break
      case 'left':
        return this.drawVerticalHand(cards, 'left', options)
      case 'right':
        return this.drawVerticalHand(cards, 'right', options)
      default:
        startX = (this.width - totalWidth) / 2
        startY = this.height - CARD_HEIGHT * scale - 15
    }
    
    for (let i = 0; i < cards.length; i++) {
      const x = startX + i * overlap
      const y = startY
      
      const isSelected = selectedIds.has(cards[i].id)
      const isHover = i === hoverIndex
      
      this.drawCard(x, y, cards[i], {
        isBack,
        isSelected,
        isHover,
        scale
      })
    }
    
    return { startX, startY, totalWidth, overlap }
  }

  drawVerticalHand(cards, position, options = {}) {
    const { isBack = false, scale = 0.7 } = options
    
    const w = CARD_WIDTH * scale
    const h = CARD_HEIGHT * scale
    const overlap = 20 * scale
    const totalHeight = h + (cards.length - 1) * overlap
    
    let startX, startY
    
    if (position === 'left') {
      startX = 15
      startY = (this.height - totalHeight) / 2
    } else {
      startX = this.width - w - 15
      startY = (this.height - totalHeight) / 2
    }
    
    for (let i = 0; i < cards.length; i++) {
      const x = startX
      const y = startY + i * overlap
      
      this.drawCard(x, y, cards[i], {
        isBack,
        scale
      })
    }
    
    return { startX, startY, totalHeight }
  }

  drawPlayedCards(cards, position) {
    if (!cards || cards.length === 0) return
    
    const scale = 0.8
    const w = CARD_WIDTH * scale
    const h = CARD_HEIGHT * scale
    const overlap = 30 * scale
    const totalWidth = w + (cards.length - 1) * overlap
    
    let startX, startY
    
    switch (position) {
      case 'bottom':
        startX = (this.width - totalWidth) / 2
        startY = this.height - CARD_HEIGHT - 130
        break
      case 'top':
        startX = (this.width - totalWidth) / 2
        startY = CARD_HEIGHT * 0.7 + 30
        break
      case 'left':
        startX = 100
        startY = this.height / 2 - h / 2
        break
      case 'right':
        startX = this.width - 100 - totalWidth
        startY = this.height / 2 - h / 2
        break
    }
    
    for (let i = 0; i < cards.length; i++) {
      const x = startX + i * overlap
      const y = startY
      
      this.drawCard(x, y, cards[i], { scale })
    }
  }

  drawPlayerInfo(player, position, isCurrentPlayer) {
    let x, y
    
    switch (position) {
      case 'bottom':
        x = this.width / 2
        y = this.height - 10
        break
      case 'top':
        x = this.width / 2
        y = CARD_HEIGHT * 0.7 + 15
        break
      case 'left':
        x = 80
        y = this.height / 2 - 50
        break
      case 'right':
        x = this.width - 80
        y = this.height / 2 - 50
        break
    }
    
    if (isCurrentPlayer) {
      this.ctx.fillStyle = 'rgba(255, 215, 0, 0.3)'
      this.ctx.beginPath()
      this.ctx.arc(x, y - 10, 25, 0, Math.PI * 2)
      this.ctx.fill()
    }
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    this.ctx.fillRect(x - 55, y - 18, 110, 28)
    
    this.ctx.fillStyle = '#fff'
    this.ctx.font = '13px Arial'
    this.ctx.textAlign = 'center'
    this.ctx.textBaseline = 'middle'
    
    let text = player.name
    if (player.isLandlord) {
      text = '👑 ' + text
    }
    
    this.ctx.fillText(text, x, y - 4)
    
    this.ctx.fillStyle = '#ffd700'
    this.ctx.font = '12px Arial'
    this.ctx.fillText(`${player.hand.length}张`, x, y + 10)
  }

  drawBottomCards(cards) {
    if (!cards || cards.length === 0) return
    
    const scale = 0.7
    const w = CARD_WIDTH * scale
    const gap = 8
    const totalWidth = cards.length * w + (cards.length - 1) * gap
    
    const startX = (this.width - totalWidth) / 2
    const startY = 10
    
    for (let i = 0; i < cards.length; i++) {
      const x = startX + i * (w + gap)
      const y = startY
      
      this.drawCard(x, y, cards[i], { scale })
    }
  }

  drawCenterInfo(text) {
    const centerX = this.width / 2
    const centerY = this.height / 2
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
    this.ctx.fillRect(centerX - 80, centerY - 25, 160, 50)
    
    this.ctx.fillStyle = '#fff'
    this.ctx.font = 'bold 18px Arial'
    this.ctx.textAlign = 'center'
    this.ctx.textBaseline = 'middle'
    this.ctx.fillText(text, centerX, centerY)
  }

  render(game, options = {}) {
    const { showBottomCards = false } = options
    
    this.clear()
    
    if (showBottomCards && game.bottomCards) {
      this.drawBottomCards(game.bottomCards)
    }
    
    this.drawPlayedCards(game.lastPlayedCards, game.lastPlayer >= 0 ? ['bottom', 'top', 'left', 'right'][game.lastPlayer] : 'center')
    
    this.drawPlayerHand(game.players[1].hand, 'left', { isBack: true, scale: 0.7 })
    this.drawPlayerHand(game.players[2].hand, 'right', { isBack: true, scale: 0.7 })
    
    this.drawPlayerHand(game.players[0].hand, 'bottom', {
      selectedIds: this.selectedCards,
      hoverIndex: this.hoverCardIndex
    })
    
    for (let i = 0; i < 3; i++) {
      const positions = ['bottom', 'left', 'right']
      this.drawPlayerInfo(
        game.players[i], 
        positions[i], 
        game.currentPlayer === i && game.gameState === 'playing'
      )
    }
  }

  getCardAtPosition(x, y, cards, position) {
    if (position !== 'bottom') return -1
    
    const scale = 1
    const w = CARD_WIDTH * scale
    const overlap = OVERLAP * scale
    const totalWidth = w + (cards.length - 1) * overlap
    
    const startX = (this.width - totalWidth) / 2
    const startY = this.height - CARD_HEIGHT * scale - 15
    
    if (y < startY - 25 || y > startY + CARD_HEIGHT + 10) return -1
    
    for (let i = cards.length - 1; i >= 0; i--) {
      const cardX = startX + i * overlap
      const cardRight = cardX + w
      
      if (x >= cardX && x <= cardRight) {
        return i
      }
    }
    
    if (x >= startX - 10 && x <= startX + totalWidth + 10) {
      if (x < startX + w / 2) return 0
      if (x > startX + totalWidth - w / 2) return cards.length - 1
    }
    
    return -1
  }

  toggleCardSelection(cardId) {
    if (this.selectedCards.has(cardId)) {
      this.selectedCards.delete(cardId)
    } else {
      this.selectedCards.add(cardId)
    }
  }

  clearSelection() {
    this.selectedCards.clear()
  }

  getSelectedCards(hand) {
    return hand.filter(card => this.selectedCards.has(card.id))
  }
}
