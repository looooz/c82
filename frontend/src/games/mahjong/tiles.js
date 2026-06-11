export const TILE_TYPES = {
  WAN: 'wan',
  TIAO: 'tiao',
  TONG: 'tong'
}

export const TILE_NAMES = {
  wan: '万',
  tiao: '条',
  tong: '筒'
}

export const TILE_COLORS = {
  wan: '#e74c3c',
  tiao: '#27ae60',
  tong: '#3498db'
}

export function createTile(type, value) {
  return {
    id: `${type}_${value}_${Math.random().toString(36).substr(2, 9)}`,
    type,
    value,
    name: `${value}${TILE_NAMES[type]}`
  }
}

export function createAllTiles() {
  const tiles = []
  const types = [TILE_TYPES.WAN, TILE_TYPES.TIAO, TILE_TYPES.TONG]
  
  for (const type of types) {
    for (let value = 1; value <= 9; value++) {
      for (let i = 0; i < 4; i++) {
        tiles.push(createTile(type, value))
      }
    }
  }
  
  return tiles
}

export function shuffleTiles(tiles) {
  const shuffled = [...tiles]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

export function sortTiles(tiles) {
  const typeOrder = { wan: 0, tiao: 1, tong: 2 }
  return [...tiles].sort((a, b) => {
    if (typeOrder[a.type] !== typeOrder[b.type]) {
      return typeOrder[a.type] - typeOrder[b.type]
    }
    return a.value - b.value
  })
}

export function getTileKey(tile) {
  return `${tile.type}_${tile.value}`
}

export function countTiles(tiles) {
  const count = {}
  for (const tile of tiles) {
    const key = getTileKey(tile)
    count[key] = (count[key] || 0) + 1
  }
  return count
}

export function getTileTypes(tiles) {
  const types = new Set()
  for (const tile of tiles) {
    types.add(tile.type)
  }
  return types
}
