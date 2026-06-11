import { getCardValueCounts, getCardValueList, CARD_TYPE_NAMES } from './cards.js'

export { CARD_TYPE_NAMES }

export const CARD_TYPES = {
  SINGLE: 'single',
  PAIR: 'pair',
  TRIPLE: 'triple',
  TRIPLE_WITH_ONE: 'tripleWithOne',
  TRIPLE_WITH_TWO: 'tripleWithTwo',
  STRAIGHT: 'straight',
  STRAIGHT_PAIRS: 'straightPairs',
  AIRPLANE: 'airplane',
  AIRPLANE_WITH_WINGS: 'airplaneWithWings',
  BOMB: 'bomb',
  ROCKET: 'rocket',
  FOUR_WITH_TWO: 'fourWithTwo',
  FOUR_WITH_TWO_PAIRS: 'fourWithTwoPairs',
  INVALID: 'invalid'
}

export function getCardType(cards) {
  if (!cards || cards.length === 0) {
    return { type: CARD_TYPES.INVALID, mainValue: 0, length: 0 }
  }
  
  const len = cards.length
  const counts = getCardValueCounts(cards)
  const values = getCardValueList(cards)
  const countValues = Object.values(counts)
  
  if (len === 1) {
    return { type: CARD_TYPES.SINGLE, mainValue: cards[0].rank, length: 1 }
  }
  
  if (len === 2) {
    if (cards[0].rank === 16 && cards[1].rank === 17) {
      return { type: CARD_TYPES.ROCKET, mainValue: 17, length: 2 }
    }
    if (counts[values[0]] === 2 && values[0] < 16) {
      return { type: CARD_TYPES.PAIR, mainValue: values[0], length: 1 }
    }
    return { type: CARD_TYPES.INVALID, mainValue: 0, length: 0 }
  }
  
  if (len === 3) {
    if (countValues.includes(3) && values[0] < 16) {
      return { type: CARD_TYPES.TRIPLE, mainValue: values.find(v => counts[v] === 3), length: 1 }
    }
    return { type: CARD_TYPES.INVALID, mainValue: 0, length: 0 }
  }
  
  if (len === 4) {
    if (countValues.includes(4)) {
      return { type: CARD_TYPES.BOMB, mainValue: values.find(v => counts[v] === 4), length: 1 }
    }
    
    if (countValues.filter(c => c === 3).length === 1 && countValues.filter(c => c === 1).length === 1) {
      const tripleValue = values.find(v => counts[v] === 3)
      if (tripleValue < 16) {
        return { type: CARD_TYPES.TRIPLE_WITH_ONE, mainValue: tripleValue, length: 1 }
      }
    }
    
    return { type: CARD_TYPES.INVALID, mainValue: 0, length: 0 }
  }
  
  if (len === 5) {
    if (countValues.filter(c => c === 3).length === 1 && countValues.filter(c => c === 2).length === 1) {
      const tripleValue = values.find(v => counts[v] === 3)
      if (tripleValue < 16) {
        return { type: CARD_TYPES.TRIPLE_WITH_TWO, mainValue: tripleValue, length: 1 }
      }
    }
    
    const sortedValues = values.sort((a, b) => a - b)
    if (sortedValues.length === 5 && isStraight(sortedValues) && sortedValues[4] < 15) {
      return { type: CARD_TYPES.STRAIGHT, mainValue: sortedValues[4], length: 5 }
    }
    
    return { type: CARD_TYPES.INVALID, mainValue: 0, length: 0 }
  }
  
  if (countValues.includes(4)) {
    const fourValue = values.find(v => counts[v] === 4)
    
    if (len === 6 && countValues.filter(c => c === 1).length === 2) {
      return { type: CARD_TYPES.FOUR_WITH_TWO, mainValue: fourValue, length: 1 }
    }
    
    if (len === 8 && countValues.filter(c => c === 2).length === 2) {
      return { type: CARD_TYPES.FOUR_WITH_TWO_PAIRS, mainValue: fourValue, length: 1 }
    }
  }
  
  const sortedValues = values.sort((a, b) => a - b)
  if (isStraight(sortedValues) && sortedValues[sortedValues.length - 1] < 15 && len >= 5) {
    const allSingle = countValues.every(c => c === 1)
    if (allSingle) {
      return { type: CARD_TYPES.STRAIGHT, mainValue: sortedValues[sortedValues.length - 1], length: len }
    }
  }
  
  const pairValues = values.filter(v => counts[v] === 2).sort((a, b) => a - b)
  if (pairValues.length >= 3 && isStraight(pairValues) && pairValues[pairValues.length - 1] < 15) {
    if (len === pairValues.length * 2) {
      return { type: CARD_TYPES.STRAIGHT_PAIRS, mainValue: pairValues[pairValues.length - 1], length: pairValues.length }
    }
  }
  
  const tripleValues = values.filter(v => counts[v] === 3).sort((a, b) => a - b)
  if (tripleValues.length >= 2 && isStraight(tripleValues) && tripleValues[tripleValues.length - 1] < 15) {
    const tripleCount = tripleValues.length
    
    if (len === tripleCount * 3) {
      return { type: CARD_TYPES.AIRPLANE, mainValue: tripleValues[tripleCount - 1], length: tripleCount }
    }
    
    const singleCount = countValues.filter(c => c === 1).length
    const pairCount = countValues.filter(c => c === 2).length
    
    if (singleCount === tripleCount && len === tripleCount * 4) {
      return { type: CARD_TYPES.AIRPLANE_WITH_WINGS, mainValue: tripleValues[tripleCount - 1], length: tripleCount }
    }
    
    if (pairCount === tripleCount && len === tripleCount * 5) {
      return { type: CARD_TYPES.AIRPLANE_WITH_WINGS, mainValue: tripleValues[tripleCount - 1], length: tripleCount }
    }
  }
  
  return { type: CARD_TYPES.INVALID, mainValue: 0, length: 0 }
}

function isStraight(values) {
  if (values.length < 2) return false
  for (let i = 1; i < values.length; i++) {
    if (values[i] - values[i - 1] !== 1) return false
  }
  return true
}

export function canBeat(cards, lastCards) {
  if (!lastCards || lastCards.length === 0) {
    return getCardType(cards).type !== CARD_TYPES.INVALID
  }
  
  const currentType = getCardType(cards)
  const lastType = getCardType(lastCards)
  
  if (currentType.type === CARD_TYPES.INVALID) return false
  
  if (currentType.type === CARD_TYPES.ROCKET) return true
  
  if (currentType.type === CARD_TYPES.BOMB && lastType.type !== CARD_TYPES.BOMB && lastType.type !== CARD_TYPES.ROCKET) {
    return true
  }
  
  if (currentType.type === CARD_TYPES.BOMB && lastType.type === CARD_TYPES.BOMB) {
    return currentType.mainValue > lastType.mainValue
  }
  
  if (currentType.type === lastType.type && currentType.length === lastType.length) {
    return currentType.mainValue > lastType.mainValue
  }
  
  return false
}
