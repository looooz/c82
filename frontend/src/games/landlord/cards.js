export const CARD_SUITS = {
  SPADE: 'spade',
  HEART: 'heart',
  CLUB: 'club',
  DIAMOND: 'diamond',
  JOKER: 'joker'
}

export const CARD_NAMES = {
  spade: '♠',
  heart: '♥',
  club: '♣',
  diamond: '♦',
  joker: ''
}

export const CARD_COLORS = {
  spade: '#1a1a1a',
  heart: '#e74c3c',
  club: '#1a1a1a',
  diamond: '#e74c3c',
  joker: ['#e74c3c', '#f1c40f']
}

export const CARD_VALUES = [
  { value: 3, name: '3', rank: 3 },
  { value: 4, name: '4', rank: 4 },
  { value: 5, name: '5', rank: 5 },
  { value: 6, name: '6', rank: 6 },
  { value: 7, name: '7', rank: 7 },
  { value: 8, name: '8', rank: 8 },
  { value: 9, name: '9', rank: 9 },
  { value: 10, name: '10', rank: 10 },
  { value: 11, name: 'J', rank: 11 },
  { value: 12, name: 'Q', rank: 12 },
  { value: 13, name: 'K', rank: 13 },
  { value: 14, name: 'A', rank: 14 },
  { value: 15, name: '2', rank: 15 }
]

export const CARD_TYPE_NAMES = {
  single: '单张',
  pair: '对子',
  triple: '三张',
  tripleWithOne: '三带一',
  tripleWithTwo: '三带二',
  straight: '顺子',
  straightPairs: '连对',
  airplane: '飞机',
  airplaneWithWings: '飞机带翅膀',
  bomb: '炸弹',
  rocket: '王炸',
  fourWithTwo: '四带二',
  fourWithTwoPairs: '四带两对',
  invalid: '无效牌型'
}

export function createCard(suit, value, name, rank) {
  return {
    id: `${suit}_${value}_${Math.random().toString(36).substr(2, 9)}`,
    suit,
    value,
    name: name || value.toString(),
    rank: rank || value
  }
}

export function createAllCards() {
  const cards = []
  const suits = [CARD_SUITS.SPADE, CARD_SUITS.HEART, CARD_SUITS.CLUB, CARD_SUITS.DIAMOND]
  
  for (const suit of suits) {
    for (const val of CARD_VALUES) {
      cards.push(createCard(suit, val.value, val.name, val.rank))
    }
  }
  
  cards.push(createCard(CARD_SUITS.JOKER, 16, '小王', 16))
  cards.push(createCard(CARD_SUITS.JOKER, 17, '大王', 17))
  
  return cards
}

export function shuffleCards(cards) {
  const shuffled = [...cards]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

export function sortCards(cards, descending = true) {
  return [...cards].sort((a, b) => {
    if (descending) {
      if (a.rank !== b.rank) return b.rank - a.rank
      return a.suit.localeCompare(b.suit)
    } else {
      if (a.rank !== b.rank) return a.rank - b.rank
      return a.suit.localeCompare(b.suit)
    }
  })
}

export function getCardValueCounts(cards) {
  const counts = {}
  for (const card of cards) {
    counts[card.rank] = (counts[card.rank] || 0) + 1
  }
  return counts
}

export function getCardValueList(cards) {
  const values = [...new Set(cards.map(c => c.rank))]
  return values.sort((a, b) => a - b)
}
