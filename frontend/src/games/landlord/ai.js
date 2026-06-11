import { sortCards, getCardValueCounts } from './cards.js'
import { getCardType, canBeat, CARD_TYPES } from './cardTypes.js'

export function findAllCombinations(hand) {
  const combinations = []
  const counts = getCardValueCounts(hand)
  const values = Object.keys(counts).map(Number).sort((a, b) => a - b)
  
  for (const card of hand) {
    combinations.push([card])
  }
  
  for (const val of values) {
    if (counts[val] >= 2 && val < 16) {
      const cards = hand.filter(c => c.rank === val).slice(0, 2)
      combinations.push(cards)
    }
  }
  
  for (const val of values) {
    if (counts[val] >= 3 && val < 16) {
      const cards = hand.filter(c => c.rank === val).slice(0, 3)
      combinations.push(cards)
    }
  }
  
  for (const val of values) {
    if (counts[val] >= 4) {
      const cards = hand.filter(c => c.rank === val)
      combinations.push(cards)
    }
  }
  
  const smallJoker = hand.find(c => c.rank === 16)
  const bigJoker = hand.find(c => c.rank === 17)
  if (smallJoker && bigJoker) {
    combinations.push([smallJoker, bigJoker])
  }
  
  for (let len = 5; len <= 12; len++) {
    for (let start = 3; start <= 15 - len; start++) {
      let valid = true
      const straightCards = []
      for (let i = 0; i < len; i++) {
        const v = start + i
        if (!counts[v]) {
          valid = false
          break
        }
        const card = hand.find(c => c.rank === v)
        if (card) straightCards.push(card)
      }
      if (valid && straightCards.length === len) {
        combinations.push(straightCards)
      }
    }
  }
  
  return combinations
}

export function findBeats(hand, lastCards) {
  if (!lastCards || lastCards.length === 0) {
    const all = findAllCombinations(hand)
    return all.filter(c => getCardType(c).type !== CARD_TYPES.INVALID)
  }
  
  const beats = []
  const all = findAllCombinations(hand)
  
  for (const combo of all) {
    if (canBeat(combo, lastCards)) {
      beats.push(combo)
    }
  }
  
  beats.sort((a, b) => {
    const typeA = getCardType(a)
    const typeB = getCardType(b)
    if (typeA.type !== typeB.type) {
      if (typeA.type === CARD_TYPES.ROCKET) return 1
      if (typeB.type === CARD_TYPES.ROCKET) return -1
      if (typeA.type === CARD_TYPES.BOMB) return 1
      if (typeB.type === CARD_TYPES.BOMB) return -1
    }
    return typeA.mainValue - typeB.mainValue
  })
  
  return beats
}

export function aiPlay(hand, lastCards, difficulty = 'medium', isLandlord = false, turnCount = 0) {
  const sortedHand = sortCards(hand, false)
  
  if (difficulty === 'easy') {
    if (!lastCards || lastCards.length === 0) {
      return findSmallestPlay(sortedHand)
    }
    
    const beats = findBeats(sortedHand, lastCards)
    if (beats.length === 0) return null
    
    if (Math.random() < 0.3) return null
    
    return beats[0]
  }
  
  if (difficulty === 'medium') {
    if (!lastCards || lastCards.length === 0) {
      return findSmallestPlay(sortedHand)
    }
    
    const beats = findBeats(sortedHand, lastCards)
    if (beats.length === 0) return null
    
    const lastType = getCardType(lastCards)
    
    if (hand.length <= 5) {
      return beats[0]
    }
    
    const nonBombs = beats.filter(b => {
      const t = getCardType(b)
      return t.type !== CARD_TYPES.BOMB && t.type !== CARD_TYPES.ROCKET
    })
    
    if (nonBombs.length > 0) {
      return nonBombs[0]
    }
    
    if (hand.length <= 8) {
      return beats[0]
    }
    
    return null
  }
  
  if (difficulty === 'hard') {
    if (!lastCards || lastCards.length === 0) {
      return findBestStartingPlay(sortedHand, isLandlord)
    }
    
    const beats = findBeats(sortedHand, lastCards)
    if (beats.length === 0) return null
    
    if (hand.length <= 4) {
      return beats[beats.length - 1]
    }
    
    const lastType = getCardType(lastCards)
    
    if (isLandlord && hand.length <= 10) {
      const nonBombs = beats.filter(b => {
        const t = getCardType(b)
        return t.type !== CARD_TYPES.BOMB && t.type !== CARD_TYPES.ROCKET
      })
      if (nonBombs.length > 0) {
        return nonBombs[Math.floor(nonBombs.length / 2)]
      }
    }
    
    const nonBombs = beats.filter(b => {
      const t = getCardType(b)
      return t.type !== CARD_TYPES.BOMB && t.type !== CARD_TYPES.ROCKET
    })
    
    if (nonBombs.length > 0) {
      if (turnCount < 3) {
        return nonBombs[0]
      }
      return nonBombs[Math.min(1, nonBombs.length - 1)]
    }
    
    if (hand.length <= 6) {
      return beats[0]
    }
    
    return null
  }
  
  return null
}

function findSmallestPlay(hand) {
  const sorted = sortCards(hand, false)
  const counts = getCardValueCounts(sorted)
  const values = Object.keys(counts).map(Number).sort((a, b) => a - b)
  
  for (const val of values) {
    if (val >= 16) continue
    
    if (counts[val] >= 2 && counts[val] < 3) {
      const cards = sorted.filter(c => c.rank === val).slice(0, 2)
      return cards
    }
  }
  
  for (const val of values) {
    if (val >= 16) continue
    if (counts[val] === 1) {
      const card = sorted.find(c => c.rank === val)
      return [card]
    }
  }
  
  for (const val of values) {
    if (val >= 16) continue
    if (counts[val] === 3) {
      const cards = sorted.filter(c => c.rank === val).slice(0, 3)
      return cards
    }
  }
  
  if (sorted.length > 0) {
    return [sorted[0]]
  }
  
  return null
}

function findBestStartingPlay(hand, isLandlord) {
  const sorted = sortCards(hand, false)
  const counts = getCardValueCounts(sorted)
  const values = Object.keys(counts).map(Number).sort((a, b) => a - b)
  
  const straights = findLongestStraights(sorted)
  if (straights.length > 0 && straights[0].length >= 5) {
    return straights[0]
  }
  
  const pairs = []
  for (const val of values) {
    if (val < 15 && counts[val] === 2) {
      pairs.push(val)
    }
  }
  pairs.sort((a, b) => a - b)
  
  if (pairs.length >= 2) {
    const cards = sorted.filter(c => c.rank === pairs[0]).slice(0, 2)
    return cards
  }
  
  for (const val of values) {
    if (val < 15 && counts[val] === 1) {
      const card = sorted.find(c => c.rank === val)
      return [card]
    }
  }
  
  if (sorted.length > 0) {
    return [sorted[0]]
  }
  
  return null
}

function findLongestStraights(hand) {
  const counts = getCardValueCounts(hand)
  const values = Object.keys(counts).map(Number).sort((a, b) => a - b)
  const straights = []
  
  for (let start = 0; start < values.length; start++) {
    if (values[start] >= 15) break
    
    let end = start
    while (end < values.length - 1 && values[end + 1] - values[end] === 1 && values[end + 1] < 15) {
      end++
    }
    
    if (end - start + 1 >= 5) {
      const straightCards = []
      for (let i = start; i <= end; i++) {
        const card = hand.find(c => c.rank === values[i])
        if (card) straightCards.push(card)
      }
      straights.push(straightCards)
    }
  }
  
  straights.sort((a, b) => b.length - a.length)
  return straights
}

export function aiCallLandlord(hand, difficulty = 'medium') {
  const counts = getCardValueCounts(hand)
  
  let score = 0
  
  if (counts[17]) score += 4
  if (counts[16]) score += 2
  
  score += (counts[15] || 0) * 2
  
  score += (counts[14] || 0) * 1
  
  let bombCount = 0
  for (const val in counts) {
    if (counts[val] >= 4 && val < 16) {
      bombCount++
    }
  }
  score += bombCount * 3
  
  if (difficulty === 'easy') {
    return score >= 5 && Math.random() < 0.4
  }
  
  if (difficulty === 'medium') {
    return score >= 6
  }
  
  if (difficulty === 'hard') {
    return score >= 5
  }
  
  return false
}
