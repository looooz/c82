import { getTileKey, countTiles, sortTiles } from './tiles.js'
import { canHu } from './winChecker.js'

function getTileValue(tile) {
  return tile ? tile.value : 0
}

export function getLonelyTiles(hand) {
  const counts = countTiles(hand)
  const lonely = []
  
  for (const tile of hand) {
    const key = getTileKey(tile)
    const [type, valueStr] = key.split('_')
    const value = parseInt(valueStr)
    
    const prevKey = `${type}_${value - 1}`
    const nextKey = `${type}_${value + 1}`
    
    if (counts[key] === 1 && !counts[prevKey] && !counts[nextKey]) {
      lonely.push(tile)
    }
  }
  
  return lonely
}

function getTileUsefulness(tile, hand) {
  const counts = countTiles(hand)
  const key = getTileKey(tile)
  const [type, valueStr] = key.split('_')
  const value = parseInt(valueStr)
  
  let usefulness = 0
  
  if (counts[key] >= 2) {
    usefulness += 10
  }
  
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue
    const neighborKey = `${type}_${value + i}`
    if (counts[neighborKey]) {
      usefulness += counts[neighborKey] * (3 - Math.abs(i))
    }
  }
  
  return usefulness
}

function canPeng(hand, tile) {
  const key = getTileKey(tile)
  const counts = countTiles(hand)
  return (counts[key] || 0) >= 2
}

function canGang(hand, tile) {
  const key = getTileKey(tile)
  const counts = countTiles(hand)
  return (counts[key] || 0) >= 3
}

export function aiDiscard(hand, difficulty = 'medium', discardedTiles = [], revealedTiles = []) {
  const sortedHand = sortTiles(hand)
  
  if (difficulty === 'easy') {
    return sortedHand[Math.floor(Math.random() * sortedHand.length)]
  }
  
  if (difficulty === 'medium') {
    const lonely = getLonelyTiles(sortedHand)
    if (lonely.length > 0) {
      return lonely[Math.floor(Math.random() * lonely.length)]
    }
    
    let minUsefulness = Infinity
    let minTile = sortedHand[0]
    
    for (const tile of sortedHand) {
      const usefulness = getTileUsefulness(tile, sortedHand)
      if (usefulness < minUsefulness) {
        minUsefulness = usefulness
        minTile = tile
      }
    }
    
    return minTile
  }
  
  if (difficulty === 'hard') {
    let bestTile = sortedHand[0]
    let bestScore = -Infinity
    
    for (let i = 0; i < sortedHand.length; i++) {
      const testHand = sortedHand.filter((_, idx) => idx !== i)
      const huResult = canHu(testHand)
      if (huResult.canHu) {
        return sortedHand[i]
      }
      
      let score = evaluateHand(testHand)
      
      const tile = sortedHand[i]
      const discardRisk = calculateDiscardRisk(tile, discardedTiles, revealedTiles)
      score -= discardRisk * 2
      
      if (score > bestScore) {
        bestScore = score
        bestTile = sortedHand[i]
      }
    }
    
    return bestTile
  }
  
  return sortedHand[0]
}

function evaluateHand(hand) {
  const counts = countTiles(hand)
  let score = 0
  
  for (const key in counts) {
    const count = counts[key]
    if (count === 4) score += 8
    else if (count === 3) score += 5
    else if (count === 2) score += 2
  }
  
  const keys = Object.keys(counts).sort()
  for (let i = 0; i < keys.length - 1; i++) {
    const [type1, val1] = keys[i].split('_')
    const [type2, val2] = keys[i + 1].split('_')
    if (type1 === type2 && parseInt(val2) - parseInt(val1) === 1) {
      score += 1.5
    }
  }
  
  return score
}

function calculateDiscardRisk(tile, discardedTiles, revealedTiles) {
  const key = getTileKey(tile)
  let risk = 0
  
  const sameTypeDiscarded = discardedTiles.filter(t => t.type === tile.type).length
  risk += sameTypeDiscarded * 0.5
  
  const allRevealed = revealedTiles.filter(t => getTileKey(t) === key).length
  if (allRevealed >= 2) {
    risk -= 3
  }
  
  return Math.max(0, risk)
}

export function aiDecidePeng(hand, tile, difficulty = 'medium') {
  if (!canPeng(hand, tile)) return false
  
  if (difficulty === 'easy') {
    return Math.random() > 0.5
  }
  
  if (difficulty === 'medium') {
    const testHand = hand.filter(t => getTileKey(t) !== getTileKey(tile))
    const lonely = getLonelyTiles(testHand)
    return lonely.length <= 3
  }
  
  if (difficulty === 'hard') {
    const testHand = hand.filter(t => getTileKey(t) !== getTileKey(tile))
    const scoreBefore = evaluateHand(hand)
    const scoreAfter = evaluateHand(testHand) + 5
    return scoreAfter > scoreBefore
  }
  
  return false
}

export function aiDecideGang(hand, tile, difficulty = 'medium') {
  if (!canGang(hand, tile)) return false
  
  if (difficulty === 'easy') {
    return Math.random() > 0.3
  }
  
  return true
}

export function aiDecideHu(hand, tile, difficulty = 'medium') {
  const result = canHu(hand, tile)
  if (!result.canHu) return false
  
  if (difficulty === 'easy') {
    return true
  }
  
  if (difficulty === 'medium') {
    return result.fanTypes.length >= 1
  }
  
  if (difficulty === 'hard') {
    return true
  }
  
  return true
}
