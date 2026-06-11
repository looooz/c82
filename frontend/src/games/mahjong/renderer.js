import { TILE_NAMES, TILE_COLORS } from './tiles.js'

const TILE_WIDTH = 50
const TILE_HEIGHT = 70
const TILE_GAP = 4

export class MahjongRenderer {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.width = canvas.width
    this.height = canvas.height
    this.selectedTile = null
    this.hoverTile = null
    this.animationFrame = null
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
    gradient.addColorStop(0, '#2d5a3d')
    gradient.addColorStop(1, '#1a3d28')
    this.ctx.fillStyle = gradient
    this.ctx.fillRect(0, 0, this.width, this.height)
    
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)'
    this.ctx.lineWidth = 2
    for (let i = 0; i < this.width; i += 40) {
      this.ctx.beginPath()
      this.ctx.moveTo(i, 0)
      this.ctx.lineTo(i, this.height)
      this.ctx.stroke()
    }
    for (let i = 0; i < this.height; i += 40) {
      this.ctx.beginPath()
      this.ctx.moveTo(0, i)
      this.ctx.lineTo(this.width, i)
      this.ctx.stroke()
    }
  }

  drawTile(x, y, tile, options = {}) {
    const { 
      isBack = false, 
      isSelected = false, 
      isHover = false,
      scale = 1,
      opacity = 1
    } = options
    
    const w = TILE_WIDTH * scale
    const h = TILE_HEIGHT * scale
    
    this.ctx.save()
    this.ctx.globalAlpha = opacity
    
    if (isSelected) {
      y -= 15
    }
    
    if (isHover && !isSelected) {
      y -= 8
    }
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'
    this.ctx.beginPath()
    this.ctx.roundRect(x + 3, y + 3, w, h, 6)
    this.ctx.fill()
    
    const tileGradient = this.ctx.createLinearGradient(x, y, x, y + h)
    if (isBack) {
      tileGradient.addColorStop(0, '#2d7d46')
      tileGradient.addColorStop(1, '#1e5631')
    } else {
      tileGradient.addColorStop(0, '#fffef5')
      tileGradient.addColorStop(1, '#f0e6d3')
    }
    
    this.ctx.fillStyle = tileGradient
    this.ctx.beginPath()
    this.ctx.roundRect(x, y, w, h, 6)
    this.ctx.fill()
    
    this.ctx.strokeStyle = isBack ? '#1a4226' : '#c9b896'
    this.ctx.lineWidth = 2
    this.ctx.stroke()
    
    if (!isBack) {
      const color = TILE_COLORS[tile.type]
      this.ctx.fillStyle = color
      this.ctx.font = `bold ${20 * scale}px Arial`
      this.ctx.textAlign = 'center'
      this.ctx.textBaseline = 'middle'
      
      this.ctx.fillText(tile.value.toString(), x + w / 2, y + h / 2 - 8 * scale)
      
      this.ctx.font = `${12 * scale}px Arial`
      this.ctx.fillText(TILE_NAMES[tile.type], x + w / 2, y + h / 2 + 14 * scale)
    } else {
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
      this.ctx.lineWidth = 2
      this.ctx.beginPath()
      this.ctx.roundRect(x + 6 * scale, y + 6 * scale, w - 12 * scale, h - 12 * scale, 4)
      this.ctx.stroke()
      
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
      this.ctx.font = `bold ${16 * scale}px Arial`
      this.ctx.textAlign = 'center'
      this.ctx.textBaseline = 'middle'
      this.ctx.fillText('麻', x + w / 2, y + h / 2)
    }
    
    this.ctx.restore()
  }

  drawPlayerHand(tiles, position, options = {}) {
    const { isBack = false, selectedIndex = -1, hoverIndex = -1, scale = 1 } = options
    
    const totalWidth = tiles.length * (TILE_WIDTH * scale + TILE_GAP) - TILE_GAP
    
    let startX, startY
    let direction = 1
    
    switch (position) {
      case 'bottom':
        startX = (this.width - totalWidth) / 2
        startY = this.height - TILE_HEIGHT * scale - 20
        break
      case 'top':
        startX = (this.width - totalWidth) / 2
        startY = 20
        break
      case 'right':
        startX = this.width - TILE_HEIGHT * scale - 20
        startY = (this.height - totalWidth) / 2
        direction = -1
        break
      case 'left':
        startX = 20
        startY = (this.height - totalWidth) / 2
        break
      default:
        startX = (this.width - totalWidth) / 2
        startY = this.height - TILE_HEIGHT * scale - 20
    }
    
    if (position === 'right' || position === 'left') {
      for (let i = 0; i < tiles.length; i++) {
        const x = startX
        const y = startY + i * (TILE_WIDTH * scale + TILE_GAP)
        
        this.ctx.save()
        this.ctx.translate(x + TILE_HEIGHT * scale / 2, y + TILE_WIDTH * scale / 2)
        this.ctx.rotate(position === 'right' ? Math.PI / 2 : -Math.PI / 2)
        this.ctx.translate(-TILE_WIDTH * scale / 2, -TILE_HEIGHT * scale / 2)
        
        this.drawTile(0, 0, tiles[i], {
          isBack,
          isSelected: i === selectedIndex,
          isHover: i === hoverIndex,
          scale
        })
        
        this.ctx.restore()
      }
    } else {
      for (let i = 0; i < tiles.length; i++) {
        const x = startX + i * (TILE_WIDTH * scale + TILE_GAP) * direction
        const y = startY
        
        this.drawTile(x, y, tiles[i], {
          isBack,
          isSelected: i === selectedIndex,
          isHover: i === hoverIndex,
          scale
        })
      }
    }
    
    return { startX, startY, totalWidth }
  }

  drawDiscardArea(discardedTiles, position) {
    let startX, startY
    let cols = 10
    
    switch (position) {
      case 'bottom':
        startX = (this.width - cols * 32) / 2
        startY = this.height - TILE_HEIGHT - 100
        break
      case 'top':
        startX = (this.width - cols * 32) / 2
        startY = TILE_HEIGHT + 40
        break
      default:
        startX = (this.width - cols * 32) / 2
        startY = this.height / 2 - 50
    }
    
    const smallW = 30
    const smallH = 42
    const gap = 2
    
    for (let i = 0; i < discardedTiles.length; i++) {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = startX + col * (smallW + gap)
      const y = startY + row * (smallH + gap)
      
      this.drawTile(x, y, discardedTiles[i], { scale: 0.6 })
    }
  }

  drawRevealedTiles(revealed, position) {
    if (revealed.length === 0) return
    
    let startX, startY
    const scale = 0.7
    const tileW = TILE_WIDTH * scale
    const tileH = TILE_HEIGHT * scale
    
    switch (position) {
      case 'bottom':
        startX = 50
        startY = this.height - tileH - 100
        break
      case 'top':
        startX = 50
        startY = tileH + 10
        break
      case 'right':
        startX = this.width - tileW * 4 - 10
        startY = this.height / 2 - tileH / 2
        break
    }
    
    let x = startX
    for (const meld of revealed) {
      for (let i = 0; i < meld.tiles.length; i++) {
        this.drawTile(x, startY, meld.tiles[i], { scale })
        x += tileW + 2
      }
      x += 10
    }
  }

  drawPlayerInfo(player, position) {
    let x, y, align = 'center'
    
    switch (position) {
      case 'bottom':
        x = this.width / 2
        y = this.height - 10
        break
      case 'top':
        x = this.width / 2
        y = TILE_HEIGHT + 10
        break
      case 'right':
        x = this.width - 10
        y = this.height / 2
        align = 'right'
        break
    }
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    this.ctx.fillRect(x - 60, y - 18, 120, 28)
    
    this.ctx.fillStyle = '#fff'
    this.ctx.font = '14px Arial'
    this.ctx.textAlign = align
    this.ctx.textBaseline = 'middle'
    this.ctx.fillText(player.name, x, y - 4)
  }

  drawCenterInfo(game) {
    const centerX = this.width / 2
    const centerY = this.height / 2
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
    this.ctx.beginPath()
    this.ctx.arc(centerX, centerY, 40, 0, Math.PI * 2)
    this.ctx.fill()
    
    this.ctx.fillStyle = '#fff'
    this.ctx.font = 'bold 16px Arial'
    this.ctx.textAlign = 'center'
    this.ctx.textBaseline = 'middle'
    this.ctx.fillText(`剩${game.getRemainingTilesCount()}张`, centerX, centerY - 10)
    
    this.ctx.font = '12px Arial'
    this.ctx.fillText(`${game.turnCount}巡`, centerX, centerY + 12)
  }

  drawLastDiscard(tile) {
    if (!tile) return
    
    const centerX = this.width / 2
    const centerY = this.height / 2 + 60
    
    this.ctx.save()
    this.ctx.globalAlpha = 0.8
    this.drawTile(centerX - TILE_WIDTH / 2, centerY - TILE_HEIGHT / 2, tile, { scale: 0.8 })
    this.ctx.restore()
  }

  render(game) {
    this.clear()
    
    this.drawRevealedTiles(game.players[1].revealed, 'top')
    this.drawRevealedTiles(game.players[2].revealed, 'right')
    this.drawRevealedTiles(game.players[0].revealed, 'bottom')
    
    this.drawDiscardArea(game.discardedTiles[1], 'top')
    this.drawDiscardArea(game.discardedTiles[0], 'bottom')
    
    this.drawCenterInfo(game)
    this.drawLastDiscard(game.lastDiscard)
    
    this.drawPlayerHand(game.players[1].hand, 'top', { isBack: true, scale: 0.9 })
    
    this.drawPlayerHand(game.players[2].hand, 'right', { isBack: true, scale: 0.9 })
    
    const selectedIndex = this.selectedTile !== null ? 
      game.players[0].hand.findIndex(t => t.id === this.selectedTile) : -1
    const hoverIndex = this.hoverTile !== null ? 
      game.players[0].hand.findIndex(t => t.id === this.hoverTile) : -1
    
    this.drawPlayerHand(game.players[0].hand, 'bottom', {
      selectedIndex,
      hoverIndex
    })
    
    this.drawPlayerInfo(game.players[0], 'bottom')
    this.drawPlayerInfo(game.players[1], 'top')
    this.drawPlayerInfo(game.players[2], 'right')
  }

  getTileAtPosition(x, y, tiles, position) {
    const scale = position === 'bottom' ? 1 : 0.9
    const w = TILE_WIDTH * scale
    const h = TILE_HEIGHT * scale
    const gap = TILE_GAP
    
    const totalWidth = tiles.length * (w + gap) - gap
    let startX, startY
    
    switch (position) {
      case 'bottom':
        startX = (this.width - totalWidth) / 2
        startY = this.height - h - 20
        break
      case 'top':
        startX = (this.width - totalWidth) / 2
        startY = 20
        break
      default:
        return -1
    }
    
    if (y < startY - 20 || y > startY + h + 20) return -1
    
    for (let i = tiles.length - 1; i >= 0; i--) {
      const tileX = startX + i * (w + gap)
      if (x >= tileX && x <= tileX + w) {
        return i
      }
    }
    
    return -1
  }
}
