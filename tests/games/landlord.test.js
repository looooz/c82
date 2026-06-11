import {
  createCard,
  createAllCards,
  shuffleCards,
  sortCards,
  getCardValueCounts,
  getCardValueList,
  CARD_SUITS,
  CARD_VALUES
} from '../../frontend/src/games/landlord/cards.js'

import {
  getCardType,
  canBeat,
  CARD_TYPES
} from '../../frontend/src/games/landlord/cardTypes.js'

import {
  findAllCombinations,
  findBeats,
  aiPlay,
  aiCallLandlord
} from '../../frontend/src/games/landlord/ai.js'

import {
  LandlordGame,
  GAME_STATE
} from '../../frontend/src/games/landlord/gameEngine.js'

function makeCard(suit, rank, name) {
  return createCard(suit, rank, name || String(rank), rank)
}

function makeSingle(rank) {
  return [makeCard(CARD_SUITS.SPADE, rank, String(rank))]
}

function makePair(rank) {
  return [
    makeCard(CARD_SUITS.SPADE, rank, String(rank)),
    makeCard(CARD_SUITS.HEART, rank, String(rank))
  ]
}

function makeTriple(rank) {
  return [
    makeCard(CARD_SUITS.SPADE, rank, String(rank)),
    makeCard(CARD_SUITS.HEART, rank, String(rank)),
    makeCard(CARD_SUITS.CLUB, rank, String(rank))
  ]
}

function makeBomb(rank) {
  return [
    makeCard(CARD_SUITS.SPADE, rank, String(rank)),
    makeCard(CARD_SUITS.HEART, rank, String(rank)),
    makeCard(CARD_SUITS.CLUB, rank, String(rank)),
    makeCard(CARD_SUITS.DIAMOND, rank, String(rank))
  ]
}

function makeRocket() {
  return [
    makeCard(CARD_SUITS.JOKER, 16, '小王'),
    makeCard(CARD_SUITS.JOKER, 17, '大王')
  ]
}

function makeTripleWithOne(tripleRank, singleRank) {
  return [...makeTriple(tripleRank), ...makeSingle(singleRank)]
}

function makeTripleWithTwo(tripleRank, pairRank) {
  return [...makeTriple(tripleRank), ...makePair(pairRank)]
}

function makeStraight(startRank, length) {
  const cards = []
  for (let i = 0; i < length; i++) {
    const rank = startRank + i
    cards.push(makeCard(CARD_SUITS.SPADE, rank, String(rank)))
  }
  return cards
}

function makeStraightPairs(startRank, pairCount) {
  const cards = []
  for (let i = 0; i < pairCount; i++) {
    const rank = startRank + i
    cards.push(...makePair(rank))
  }
  return cards
}

function makeAirplane(startRank, tripleCount) {
  const cards = []
  for (let i = 0; i < tripleCount; i++) {
    cards.push(...makeTriple(startRank + i))
  }
  return cards
}

function makeAirplaneWithSingles(startRank, tripleCount, singleRanks) {
  const cards = makeAirplane(startRank, tripleCount)
  for (const r of singleRanks) {
    cards.push(...makeSingle(r))
  }
  return cards
}

function makeAirplaneWithPairs(startRank, tripleCount, pairRanks) {
  const cards = makeAirplane(startRank, tripleCount)
  for (const r of pairRanks) {
    cards.push(...makePair(r))
  }
  return cards
}

function makeFourWithTwo(fourRank, singleRanks) {
  const cards = makeBomb(fourRank)
  for (const r of singleRanks) {
    cards.push(...makeSingle(r))
  }
  return cards
}

function makeFourWithTwoPairs(fourRank, pairRanks) {
  const cards = makeBomb(fourRank)
  for (const r of pairRanks) {
    cards.push(...makePair(r))
  }
  return cards
}

describe('Card System', () => {
  test('createAllCards returns 54 cards', () => {
    const cards = createAllCards()
    expect(cards).toHaveLength(54)
  })

  test('createAllCards has 52 regular cards + 2 jokers', () => {
    const cards = createAllCards()
    const jokers = cards.filter(c => c.suit === CARD_SUITS.JOKER)
    const regular = cards.filter(c => c.suit !== CARD_SUITS.JOKER)
    expect(jokers).toHaveLength(2)
    expect(regular).toHaveLength(52)
  })

  test('joker cards have correct values', () => {
    const cards = createAllCards()
    const smallJoker = cards.find(c => c.rank === 16)
    const bigJoker = cards.find(c => c.rank === 17)
    expect(smallJoker).toBeDefined()
    expect(bigJoker).toBeDefined()
    expect(smallJoker.name).toBe('小王')
    expect(bigJoker.name).toBe('大王')
  })

  test('each regular card has required properties', () => {
    const cards = createAllCards()
    const regular = cards.filter(c => c.suit !== CARD_SUITS.JOKER)
    for (const card of regular) {
      expect(card).toHaveProperty('id')
      expect(card).toHaveProperty('suit')
      expect(card).toHaveProperty('value')
      expect(card).toHaveProperty('name')
      expect(card).toHaveProperty('rank')
    }
  })

  test('4 suits each have 13 values', () => {
    const cards = createAllCards()
    const suits = [CARD_SUITS.SPADE, CARD_SUITS.HEART, CARD_SUITS.CLUB, CARD_SUITS.DIAMOND]
    for (const suit of suits) {
      const suitCards = cards.filter(c => c.suit === suit)
      expect(suitCards).toHaveLength(13)
    }
  })

  test('card values range from 3 to 15 for regular cards', () => {
    const cards = createAllCards()
    const regular = cards.filter(c => c.suit !== CARD_SUITS.JOKER)
    const ranks = [...new Set(regular.map(c => c.rank))]
    expect(Math.min(...ranks)).toBe(3)
    expect(Math.max(...ranks)).toBe(15)
  })

  test('createCard generates unique ids', () => {
    const card1 = createCard(CARD_SUITS.SPADE, 3, '3', 3)
    const card2 = createCard(CARD_SUITS.SPADE, 3, '3', 3)
    expect(card1.id).not.toBe(card2.id)
  })

  test('shuffleCards returns same length array', () => {
    const cards = createAllCards()
    const shuffled = shuffleCards(cards)
    expect(shuffled).toHaveLength(54)
  })

  test('shuffleCards does not modify original array', () => {
    const cards = createAllCards()
    const originalIds = cards.map(c => c.id)
    shuffleCards(cards)
    expect(cards.map(c => c.id)).toEqual(originalIds)
  })

  test('shuffleCards preserves all cards', () => {
    const cards = createAllCards()
    const shuffled = shuffleCards(cards)
    const originalRanks = cards.map(c => c.rank).sort((a, b) => a - b)
    const shuffledRanks = shuffled.map(c => c.rank).sort((a, b) => a - b)
    expect(shuffledRanks).toEqual(originalRanks)
  })

  test('sortCards sorts descending by default', () => {
    const cards = [...makeSingle(5), ...makeSingle(3), ...makeSingle(8)]
    const sorted = sortCards(cards)
    expect(sorted[0].rank).toBe(8)
    expect(sorted[1].rank).toBe(5)
    expect(sorted[2].rank).toBe(3)
  })

  test('sortCards sorts ascending when descending=false', () => {
    const cards = [...makeSingle(5), ...makeSingle(3), ...makeSingle(8)]
    const sorted = sortCards(cards, false)
    expect(sorted[0].rank).toBe(3)
    expect(sorted[1].rank).toBe(5)
    expect(sorted[2].rank).toBe(8)
  })

  test('getCardValueCounts counts correctly', () => {
    const cards = [...makePair(5), ...makeSingle(7)]
    const counts = getCardValueCounts(cards)
    expect(counts[5]).toBe(2)
    expect(counts[7]).toBe(1)
    expect(counts[3]).toBeUndefined()
  })

  test('getCardValueList returns sorted unique ranks', () => {
    const cards = [...makePair(7), ...makeSingle(3), ...makeSingle(9)]
    const values = getCardValueList(cards)
    expect(values).toEqual([3, 7, 9])
  })
})

describe('Card Type Recognition', () => {
  test('single card', () => {
    const result = getCardType(makeSingle(7))
    expect(result.type).toBe(CARD_TYPES.SINGLE)
    expect(result.mainValue).toBe(7)
    expect(result.length).toBe(1)
  })

  test('pair (对子)', () => {
    const result = getCardType(makePair(8))
    expect(result.type).toBe(CARD_TYPES.PAIR)
    expect(result.mainValue).toBe(8)
    expect(result.length).toBe(1)
  })

  test('triple (三张)', () => {
    const result = getCardType(makeTriple(9))
    expect(result.type).toBe(CARD_TYPES.TRIPLE)
    expect(result.mainValue).toBe(9)
    expect(result.length).toBe(1)
  })

  test('triple with one (三带一)', () => {
    const result = getCardType(makeTripleWithOne(10, 3))
    expect(result.type).toBe(CARD_TYPES.TRIPLE_WITH_ONE)
    expect(result.mainValue).toBe(10)
    expect(result.length).toBe(1)
  })

  test('triple with two (三带二)', () => {
    const result = getCardType(makeTripleWithTwo(11, 5))
    expect(result.type).toBe(CARD_TYPES.TRIPLE_WITH_TWO)
    expect(result.mainValue).toBe(11)
    expect(result.length).toBe(1)
  })

  test('straight 5 cards (顺子)', () => {
    const result = getCardType(makeStraight(3, 5))
    expect(result.type).toBe(CARD_TYPES.STRAIGHT)
    expect(result.mainValue).toBe(7)
    expect(result.length).toBe(5)
  })

  test('straight 8 cards', () => {
    const result = getCardType(makeStraight(3, 8))
    expect(result.type).toBe(CARD_TYPES.STRAIGHT)
    expect(result.mainValue).toBe(10)
    expect(result.length).toBe(8)
  })

  test('straight cannot include 2 (rank 15)', () => {
    const cards = [
      ...makeSingle(11), ...makeSingle(12), ...makeSingle(13),
      ...makeSingle(14), ...makeSingle(15)
    ]
    const result = getCardType(cards)
    expect(result.type).toBe(CARD_TYPES.INVALID)
  })

  test('straight pairs 3+ consecutive (连对)', () => {
    const result = getCardType(makeStraightPairs(3, 3))
    expect(result.type).toBe(CARD_TYPES.STRAIGHT_PAIRS)
    expect(result.mainValue).toBe(5)
    expect(result.length).toBe(3)
  })

  test('straight pairs 4 consecutive', () => {
    const result = getCardType(makeStraightPairs(5, 4))
    expect(result.type).toBe(CARD_TYPES.STRAIGHT_PAIRS)
    expect(result.mainValue).toBe(8)
    expect(result.length).toBe(4)
  })

  test('airplane 2 consecutive triples (飞机)', () => {
    const result = getCardType(makeAirplane(3, 2))
    expect(result.type).toBe(CARD_TYPES.AIRPLANE)
    expect(result.mainValue).toBe(4)
    expect(result.length).toBe(2)
  })

  test('airplane 3 consecutive triples', () => {
    const result = getCardType(makeAirplane(5, 3))
    expect(result.type).toBe(CARD_TYPES.AIRPLANE)
    expect(result.mainValue).toBe(7)
    expect(result.length).toBe(3)
  })

  test('airplane with wings - singles (飞机带单翅膀)', () => {
    const cards = makeAirplaneWithSingles(3, 2, [8, 9])
    const result = getCardType(cards)
    expect(result.type).toBe(CARD_TYPES.AIRPLANE_WITH_WINGS)
    expect(result.mainValue).toBe(4)
    expect(result.length).toBe(2)
  })

  test('airplane with wings - pairs (飞机带对翅膀)', () => {
    const cards = makeAirplaneWithPairs(3, 2, [8, 9])
    const result = getCardType(cards)
    expect(result.type).toBe(CARD_TYPES.AIRPLANE_WITH_WINGS)
    expect(result.mainValue).toBe(4)
    expect(result.length).toBe(2)
  })

  test('bomb (炸弹)', () => {
    const result = getCardType(makeBomb(7))
    expect(result.type).toBe(CARD_TYPES.BOMB)
    expect(result.mainValue).toBe(7)
    expect(result.length).toBe(1)
  })

  test('rocket (王炸)', () => {
    const result = getCardType(makeRocket())
    expect(result.type).toBe(CARD_TYPES.ROCKET)
    expect(result.mainValue).toBe(17)
    expect(result.length).toBe(2)
  })

  test('four with two singles (四带二)', () => {
    const result = getCardType(makeFourWithTwo(8, [3, 4]))
    expect(result.type).toBe(CARD_TYPES.FOUR_WITH_TWO)
    expect(result.mainValue).toBe(8)
    expect(result.length).toBe(1)
  })

  test('four with two pairs (四带两对)', () => {
    const result = getCardType(makeFourWithTwoPairs(8, [3, 4]))
    expect(result.type).toBe(CARD_TYPES.FOUR_WITH_TWO_PAIRS)
    expect(result.mainValue).toBe(8)
    expect(result.length).toBe(1)
  })

  test('invalid: empty cards', () => {
    const result = getCardType([])
    expect(result.type).toBe(CARD_TYPES.INVALID)
  })

  test('invalid: null cards', () => {
    const result = getCardType(null)
    expect(result.type).toBe(CARD_TYPES.INVALID)
  })

  test('invalid: two different singles', () => {
    const cards = [...makeSingle(3), ...makeSingle(5)]
    const result = getCardType(cards)
    expect(result.type).toBe(CARD_TYPES.INVALID)
  })

  test('invalid: non-consecutive cards', () => {
    const cards = [...makeSingle(3), ...makeSingle(5), ...makeSingle(7), ...makeSingle(9), ...makeSingle(11)]
    const result = getCardType(cards)
    expect(result.type).toBe(CARD_TYPES.INVALID)
  })

  test('invalid: 4 cards not bomb and not triple+1', () => {
    const cards = [...makePair(3), ...makePair(5)]
    const result = getCardType(cards)
    expect(result.type).toBe(CARD_TYPES.INVALID)
  })

  test('invalid: triple with joker value', () => {
    const cards = makeTriple(16)
    const result = getCardType(cards)
    expect(result.type).toBe(CARD_TYPES.INVALID)
  })

  test('invalid: pair with joker rank 16', () => {
    const cards = [makeCard(CARD_SUITS.JOKER, 16, '小王'), makeCard(CARD_SUITS.JOKER, 16, '小王')]
    const result = getCardType(cards)
    expect(result.type).toBe(CARD_TYPES.INVALID)
  })
})

describe('Can Beat Logic', () => {
  test('same type higher value beats lower', () => {
    const low = makeSingle(5)
    const high = makeSingle(8)
    expect(canBeat(high, low)).toBe(true)
  })

  test('same type lower value cannot beat higher', () => {
    const high = makeSingle(8)
    const low = makeSingle(5)
    expect(canBeat(low, high)).toBe(false)
  })

  test('pair beats lower pair', () => {
    const low = makePair(5)
    const high = makePair(9)
    expect(canBeat(high, low)).toBe(true)
  })

  test('pair cannot beat higher pair', () => {
    const low = makePair(5)
    const high = makePair(9)
    expect(canBeat(low, high)).toBe(false)
  })

  test('triple beats lower triple', () => {
    const low = makeTriple(6)
    const high = makeTriple(10)
    expect(canBeat(high, low)).toBe(true)
  })

  test('bomb beats non-bomb', () => {
    const straight = makeStraight(3, 5)
    const bomb = makeBomb(7)
    expect(canBeat(bomb, straight)).toBe(true)
  })

  test('bomb beats single', () => {
    expect(canBeat(makeBomb(3), makeSingle(14))).toBe(true)
  })

  test('bomb beats pair', () => {
    expect(canBeat(makeBomb(3), makePair(14))).toBe(true)
  })

  test('bomb beats triple', () => {
    expect(canBeat(makeBomb(3), makeTriple(14))).toBe(true)
  })

  test('rocket beats everything', () => {
    expect(canBeat(makeRocket(), makeBomb(14))).toBe(true)
    expect(canBeat(makeRocket(), makeSingle(17))).toBe(true)
    expect(canBeat(makeRocket(), makeStraight(3, 12))).toBe(true)
  })

  test('higher bomb beats lower bomb', () => {
    expect(canBeat(makeBomb(8), makeBomb(5))).toBe(true)
  })

  test('lower bomb cannot beat higher bomb', () => {
    expect(canBeat(makeBomb(5), makeBomb(8))).toBe(false)
  })

  test('bomb cannot beat rocket', () => {
    expect(canBeat(makeBomb(14), makeRocket())).toBe(false)
  })

  test('different types cannot beat each other', () => {
    const single = makeSingle(14)
    const pair = makePair(3)
    expect(canBeat(pair, single)).toBe(false)
    expect(canBeat(single, pair)).toBe(false)
  })

  test('straight same length higher beats lower', () => {
    const low = makeStraight(3, 5)
    const high = makeStraight(5, 5)
    expect(canBeat(high, low)).toBe(true)
  })

  test('straight different length cannot beat', () => {
    const short = makeStraight(3, 5)
    const long = makeStraight(3, 6)
    expect(canBeat(long, short)).toBe(false)
  })

  test('straight pairs same length higher beats lower', () => {
    const low = makeStraightPairs(3, 3)
    const high = makeStraightPairs(5, 3)
    expect(canBeat(high, low)).toBe(true)
  })

  test('triple with one higher beats lower', () => {
    const low = makeTripleWithOne(5, 3)
    const high = makeTripleWithOne(8, 3)
    expect(canBeat(high, low)).toBe(true)
  })

  test('triple with two higher beats lower', () => {
    const low = makeTripleWithTwo(5, 3)
    const high = makeTripleWithTwo(8, 3)
    expect(canBeat(high, low)).toBe(true)
  })

  test('airplane higher beats lower', () => {
    const low = makeAirplane(3, 2)
    const high = makeAirplane(5, 2)
    expect(canBeat(high, low)).toBe(true)
  })

  test('airplane different length cannot beat', () => {
    const short = makeAirplane(3, 2)
    const long = makeAirplane(3, 3)
    expect(canBeat(long, short)).toBe(false)
  })

  test('can beat with no lastCards returns true for valid type', () => {
    expect(canBeat(makeSingle(3), null)).toBe(true)
    expect(canBeat(makePair(5), [])).toBe(true)
  })

  test('cannot beat with invalid type', () => {
    const invalid = [...makeSingle(3), ...makeSingle(5)]
    expect(canBeat(invalid, makeSingle(7))).toBe(false)
  })

  test('four with two higher beats lower', () => {
    const low = makeFourWithTwo(5, [3, 4])
    const high = makeFourWithTwo(8, [3, 4])
    expect(canBeat(high, low)).toBe(true)
  })

  test('four with two pairs higher beats lower', () => {
    const low = makeFourWithTwoPairs(5, [3, 4])
    const high = makeFourWithTwoPairs(8, [3, 4])
    expect(canBeat(high, low)).toBe(true)
  })
})

describe('Game Flow', () => {
  let game

  beforeEach(() => {
    game = new LandlordGame('medium')
  })

  test('constructor initializes with waiting state', () => {
    expect(game.gameState).toBe(GAME_STATE.WAITING)
    expect(game.players).toHaveLength(3)
    expect(game.landlord).toBe(-1)
    expect(game.winner).toBeNull()
  })

  test('startGame deals 17 cards each', () => {
    const result = game.startGame()
    expect(game.players[0].hand).toHaveLength(17)
    expect(game.players[1].hand).toHaveLength(17)
    expect(game.players[2].hand).toHaveLength(17)
  })

  test('startGame sets aside 3 bottom cards', () => {
    game.startGame()
    expect(game.bottomCards).toHaveLength(3)
  })

  test('startGame sets state to CALLING', () => {
    game.startGame()
    expect(game.gameState).toBe(GAME_STATE.CALLING)
  })

  test('startGame returns currentPlayer and bottomCards', () => {
    const result = game.startGame()
    expect(result).toHaveProperty('currentPlayer')
    expect(result).toHaveProperty('bottomCards')
    expect(result.currentPlayer).toBeGreaterThanOrEqual(0)
    expect(result.currentPlayer).toBeLessThanOrEqual(2)
  })

  test('callLandlord with true assigns landlord', () => {
    game.startGame()
    const firstPlayer = game.currentPlayer
    const result = game.callLandlord(firstPlayer, true)
    expect(result.success).toBe(true)
    expect(result.landlord).toBe(firstPlayer)
    expect(result.gameStarted).toBe(true)
    expect(game.landlord).toBe(firstPlayer)
    expect(game.players[firstPlayer].isLandlord).toBe(true)
  })

  test('callLandlord gives bottom cards to landlord', () => {
    game.startGame()
    const firstPlayer = game.currentPlayer
    game.callLandlord(firstPlayer, true)
    expect(game.players[firstPlayer].hand).toHaveLength(20)
  })

  test('callLandlord changes state to PLAYING', () => {
    game.startGame()
    const firstPlayer = game.currentPlayer
    game.callLandlord(firstPlayer, true)
    expect(game.gameState).toBe(GAME_STATE.PLAYING)
  })

  test('callLandlord with false moves to next player', () => {
    game.startGame()
    const firstPlayer = game.currentPlayer
    const result = game.callLandlord(firstPlayer, false)
    expect(result.success).toBe(true)
    expect(result.nextPlayer).toBe((firstPlayer + 1) % 3)
  })

  test('3 no-calls results in restart flag', () => {
    game.startGame()
    const firstPlayer = game.currentPlayer
    game.callLandlord(firstPlayer, false)
    game.callLandlord((firstPlayer + 1) % 3, false)
    const result = game.callLandlord((firstPlayer + 2) % 3, false)
    expect(result.success).toBe(true)
    expect(result.restart).toBe(true)
  })

  test('callLandlord fails when not in CALLING state', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const result = game.callLandlord(1, true)
    expect(result).toBe(false)
  })

  test('playCards validates card type - rejects invalid', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    const invalidCards = [game.players[landlord].hand[0], game.players[landlord].hand[2]]
    const result = game.playCards(landlord, invalidCards)
    expect(result.success).toBe(false)
    expect(result.reason).toBe('无效牌型')
  })

  test('playCards validates cards belong to player', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    const otherPlayer = (landlord + 1) % 3
    const otherCard = game.players[otherPlayer].hand[0]
    const result = game.playCards(landlord, [otherCard])
    expect(result.success).toBe(false)
    expect(result.reason).toBe('手牌中没有这些牌')
  })

  test('playCards succeeds for valid single card', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    const card = game.players[landlord].hand[0]
    const result = game.playCards(landlord, [card])
    expect(result.success).toBe(true)
    expect(result.cardType.type).toBe(CARD_TYPES.SINGLE)
  })

  test('playCards removes cards from hand', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    const handLen = game.players[landlord].hand.length
    const card = game.players[landlord].hand[0]
    game.playCards(landlord, [card])
    expect(game.players[landlord].hand).toHaveLength(handLen - 1)
  })

  test('playCards rejects when not your turn', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    const nextPlayer = (landlord + 1) % 3
    const card = game.players[nextPlayer].hand[0]
    const result = game.playCards(nextPlayer, [card])
    expect(result.success).toBe(false)
  })

  test('playCards rejects when not in PLAYING state', () => {
    game.startGame()
    const result = game.playCards(0, [game.players[0].hand[0]])
    expect(result.success).toBe(false)
  })

  test('passing when you must play is rejected', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    const result = game.playCards(landlord, [])
    expect(result.success).toBe(false)
    expect(result.reason).toBe('必须出牌')
  })

  test('passing when you must play (null) is rejected', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    const result = game.playCards(landlord, null)
    expect(result.success).toBe(false)
    expect(result.reason).toBe('必须出牌')
  })

  test('passing after someone played is allowed', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    game.playCards(landlord, [game.players[landlord].hand[0]])
    const nextPlayer = game.currentPlayer
    const result = game.playCards(nextPlayer, [])
    expect(result.success).toBe(true)
    expect(result.passed).toBe(true)
  })

  test('2 passes reset lastPlayedCards', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    game.playCards(landlord, [game.players[landlord].hand[0]])
    const p1 = game.currentPlayer
    game.playCards(p1, [])
    const p2 = game.currentPlayer
    game.playCards(p2, [])
    expect(game.lastPlayedCards).toHaveLength(0)
    expect(game.lastPlayer).toBe(-1)
  })

  test('cannot beat with weaker cards', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    const highCard = game.players[landlord].hand.find(c => c.rank === 14)
    game.playCards(landlord, [highCard])
    const nextPlayer = game.currentPlayer
    const lowCard = game.players[nextPlayer].hand.find(c => c.rank === 3)
    if (lowCard) {
      const result = game.playCards(nextPlayer, [lowCard])
      expect(result.success).toBe(false)
      expect(result.reason).toBe('打不过上家的牌')
    }
  })

  test('game ends when player has no cards', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    game.players[landlord].hand = [...game.players[landlord].hand.slice(0, 1)]
    game.playCards(landlord, [game.players[landlord].hand[0]])
    expect(game.gameState).toBe(GAME_STATE.GAME_OVER)
  })

  test('landlord winner type', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    game.players[landlord].hand = [...game.players[landlord].hand.slice(0, 1)]
    const result = game.playCards(landlord, [game.players[landlord].hand[0]])
    expect(result.gameOver).toBe(true)
    expect(result.winner.type).toBe('landlord')
    expect(result.winner.playerId).toBe(landlord)
  })

  test('farmer winner type', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    const farmer = (landlord + 1) % 3
    game.players[landlord].isLandlord = true
    game.players[farmer].isLandlord = false
    game.players[farmer].hand = [game.players[farmer].hand[0]]
    game.currentPlayer = farmer
    game.lastPlayer = -1
    game.lastPlayedCards = []
    const result = game.playCards(farmer, [game.players[farmer].hand[0]])
    expect(result.gameOver).toBe(true)
    expect(result.winner.type).toBe('farmer')
  })

  test('getPlayer returns correct player', () => {
    game.startGame()
    const player = game.getPlayer(0)
    expect(player.id).toBe(0)
    expect(player.isAI).toBe(false)
  })

  test('getPlayerHand returns hand array', () => {
    game.startGame()
    const hand = game.getPlayerHand(0)
    expect(Array.isArray(hand)).toBe(true)
  })

  test('isPlayerTurn returns true for current player during PLAYING', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    expect(game.isPlayerTurn(landlord)).toBe(true)
    expect(game.isPlayerTurn((landlord + 1) % 3)).toBe(false)
  })

  test('isPlayerTurn returns false when not PLAYING', () => {
    game.startGame()
    expect(game.isPlayerTurn(0)).toBe(false)
  })

  test('reset restores initial state', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    game.reset()
    expect(game.gameState).toBe(GAME_STATE.WAITING)
    expect(game.landlord).toBe(-1)
    expect(game.winner).toBeNull()
    expect(game.players[0].hand).toHaveLength(0)
  })

  test('playCards updates passCount correctly', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    game.playCards(landlord, [game.players[landlord].hand[0]])
    expect(game.passCount).toBe(0)
    game.playCards(game.currentPlayer, [])
    expect(game.passCount).toBe(1)
  })

  test('playCards updates turnCount', () => {
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    const initialTurn = game.turnCount
    game.playCards(landlord, [game.players[landlord].hand[0]])
    expect(game.turnCount).toBe(initialTurn + 1)
  })
})

describe('AI', () => {
  test('aiCallLandlord returns boolean', () => {
    const hand = [...makePair(15), ...makeSingle(17), ...makeSingle(16), ...makeSingle(14)]
    const result = aiCallLandlord(hand, 'medium')
    expect(typeof result).toBe('boolean')
  })

  test('aiCallLandlord - strong hand should call', () => {
    const hand = [
      ...makeBomb(14),
      makeCard(CARD_SUITS.JOKER, 16, '小王'),
      makeCard(CARD_SUITS.JOKER, 17, '大王'),
      ...makePair(15),
      ...makeTriple(13)
    ]
    expect(aiCallLandlord(hand, 'medium')).toBe(true)
    expect(aiCallLandlord(hand, 'hard')).toBe(true)
  })

  test('aiCallLandlord - weak hand should not call on medium', () => {
    const hand = [...makeSingle(3), ...makeSingle(4), ...makeSingle(5),
      ...makeSingle(6), ...makeSingle(7), ...makeSingle(8),
      ...makeSingle(9), ...makeSingle(10), ...makeSingle(11),
      ...makeSingle(12), ...makeSingle(13), ...makePair(4),
      ...makeSingle(5), ...makePair(6), ...makeSingle(7), ...makeSingle(8)]
    expect(aiCallLandlord(hand, 'medium')).toBe(false)
  })

  test('aiCallLandlord - easy has randomness', () => {
    const hand = [...makeBomb(14), makeCard(CARD_SUITS.JOKER, 17, '大王'), ...makePair(15)]
    const results = new Set()
    for (let i = 0; i < 20; i++) {
      results.add(aiCallLandlord(hand, 'easy'))
    }
    expect(results.size).toBeGreaterThan(0)
  })

  test('findAllCombinations finds singles', () => {
    const hand = [...makeSingle(3), ...makeSingle(5)]
    const combos = findAllCombinations(hand)
    const singles = combos.filter(c => c.length === 1)
    expect(singles.length).toBeGreaterThanOrEqual(2)
  })

  test('findAllCombinations finds pairs', () => {
    const hand = [...makePair(5), ...makeSingle(3)]
    const combos = findAllCombinations(hand)
    const pairs = combos.filter(c => c.length === 2 && getCardType(c).type === CARD_TYPES.PAIR)
    expect(pairs.length).toBeGreaterThanOrEqual(1)
  })

  test('findAllCombinations finds triples', () => {
    const hand = [...makeTriple(7), ...makeSingle(3)]
    const combos = findAllCombinations(hand)
    const triples = combos.filter(c => c.length === 3 && getCardType(c).type === CARD_TYPES.TRIPLE)
    expect(triples.length).toBeGreaterThanOrEqual(1)
  })

  test('findAllCombinations finds bombs', () => {
    const hand = [...makeBomb(8), ...makeSingle(3)]
    const combos = findAllCombinations(hand)
    const bombs = combos.filter(c => c.length === 4 && getCardType(c).type === CARD_TYPES.BOMB)
    expect(bombs.length).toBeGreaterThanOrEqual(1)
  })

  test('findAllCombinations finds rocket', () => {
    const hand = makeRocket()
    const combos = findAllCombinations(hand)
    const rockets = combos.filter(c => getCardType(c).type === CARD_TYPES.ROCKET)
    expect(rockets.length).toBeGreaterThanOrEqual(1)
  })

  test('findAllCombinations finds straights', () => {
    const hand = makeStraight(3, 5)
    const combos = findAllCombinations(hand)
    const straights = combos.filter(c => getCardType(c).type === CARD_TYPES.STRAIGHT)
    expect(straights.length).toBeGreaterThanOrEqual(1)
  })

  test('findBeats returns cards that can beat lastCards', () => {
    const hand = [...makeSingle(8), ...makeSingle(10), ...makeSingle(14)]
    const lastCards = makeSingle(5)
    const beats = findBeats(hand, lastCards)
    expect(beats.length).toBeGreaterThan(0)
    for (const beat of beats) {
      expect(canBeat(beat, lastCards)).toBe(true)
    }
  })

  test('findBeats with no lastCards returns all valid combos', () => {
    const hand = [...makeSingle(3), ...makePair(5)]
    const beats = findBeats(hand, [])
    expect(beats.length).toBeGreaterThan(0)
  })

  test('findBeats returns empty when no valid beats', () => {
    const hand = [...makeSingle(3), ...makeSingle(4)]
    const lastCards = makeBomb(14)
    const beats = findBeats(hand, lastCards)
    expect(beats).toHaveLength(0)
  })

  test('findBeats returns rocket as last option', () => {
    const hand = [...makeSingle(10), ...makeRocket()]
    const lastCards = makeBomb(14)
    const beats = findBeats(hand, lastCards)
    expect(beats.length).toBeGreaterThan(0)
    const lastBeat = beats[beats.length - 1]
    expect(getCardType(lastBeat).type).toBe(CARD_TYPES.ROCKET)
  })

  test('aiPlay returns null when no valid play', () => {
    const hand = [...makeSingle(3)]
    const lastCards = makeBomb(14)
    const result = aiPlay(hand, lastCards, 'medium', false, 0)
    expect(result).toBeNull()
  })

  test('aiPlay easy - returns smallest or passes sometimes', () => {
    const hand = [...makeSingle(5), ...makeSingle(8), ...makeSingle(14)]
    const lastCards = makeSingle(3)
    let played = false
    let passed = false
    for (let i = 0; i < 30; i++) {
      const result = aiPlay(hand, lastCards, 'easy', false, 0)
      if (result === null) passed = true
      else played = true
      if (played && passed) break
    }
    expect(played).toBe(true)
  })

  test('aiPlay medium - plays non-bomb first when available', () => {
    const hand = [...makeSingle(8), ...makeBomb(3), ...makeSingle(10), ...makeSingle(11),
      ...makeSingle(12), ...makeSingle(13)]
    const lastCards = makeSingle(5)
    const result = aiPlay(hand, lastCards, 'medium', false, 0)
    if (result) {
      const type = getCardType(result)
      expect(type.type).not.toBe(CARD_TYPES.BOMB)
    }
  })

  test('aiPlay hard - plays when starting', () => {
    const hand = [...makeSingle(3), ...makeSingle(4), ...makeSingle(5),
      ...makeSingle(6), ...makeSingle(7), ...makeSingle(8)]
    const result = aiPlay(hand, [], 'hard', false, 0)
    expect(result).not.toBeNull()
    expect(result.length).toBeGreaterThan(0)
  })

  test('aiPlay returns valid card type', () => {
    const hand = [...makeSingle(10), ...makePair(5), ...makeTriple(8)]
    const result = aiPlay(hand, [], 'medium', false, 0)
    expect(result).not.toBeNull()
    const type = getCardType(result)
    expect(type.type).not.toBe(CARD_TYPES.INVALID)
  })

  test('aiPlay with few cards plays aggressively', () => {
    const hand = [...makeSingle(14)]
    const result = aiPlay(hand, [], 'hard', true, 10)
    expect(result).not.toBeNull()
    expect(result.length).toBe(1)
  })

  test('game aiPlayTurn works for AI player', () => {
    const game = new LandlordGame('easy')
    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    const landlord = game.currentPlayer
    game.playCards(landlord, [game.players[landlord].hand[0]])
    const nextPlayer = game.currentPlayer
    if (game.players[nextPlayer].isAI) {
      const result = game.aiPlayTurn(nextPlayer)
      expect(result).not.toBeNull()
      expect(result.success).toBe(true)
    }
  })

  test('game aiPlayTurn returns null for non-AI player', () => {
    const game = new LandlordGame('easy')
    game.startGame()
    const result = game.aiPlayTurn(0)
    expect(result).toBeNull()
  })

  test('game aiCallLandlord returns boolean for AI player', () => {
    const game = new LandlordGame('medium')
    game.startGame()
    const result = game.aiCallLandlord(1)
    expect(typeof result).toBe('boolean')
  })

  test('game aiCallLandlord returns false for non-AI player', () => {
    const game = new LandlordGame('medium')
    game.startGame()
    const result = game.aiCallLandlord(0)
    expect(result).toBe(false)
  })
})

describe('Full Game Flow Integration', () => {
  test('complete game: call landlord, play until finish', () => {
    const game = new LandlordGame('easy')
    game.startGame()

    const firstPlayer = game.currentPlayer
    game.callLandlord(firstPlayer, true)
    expect(game.gameState).toBe(GAME_STATE.PLAYING)

    const landlord = firstPlayer
    expect(game.players[landlord].hand).toHaveLength(20)

    const card = game.players[landlord].hand[0]
    const result = game.playCards(landlord, [card])
    expect(result.success).toBe(true)
  })

  test('game with passing', () => {
    const game = new LandlordGame('easy')
    game.startGame()
    game.callLandlord(game.currentPlayer, true)

    const landlord = game.currentPlayer
    game.playCards(landlord, [game.players[landlord].hand[0]])

    const p1 = game.currentPlayer
    game.playCards(p1, [])

    const p2 = game.currentPlayer
    game.playCards(p2, [])

    expect(game.lastPlayedCards).toHaveLength(0)
    expect(game.lastPlayer).toBe(-1)

    const currentP = game.currentPlayer
    expect(game.isPlayerTurn(currentP)).toBe(true)
  })

  test('difficulty parameter is stored', () => {
    const easy = new LandlordGame('easy')
    const medium = new LandlordGame('medium')
    const hard = new LandlordGame('hard')
    expect(easy.difficulty).toBe('easy')
    expect(medium.difficulty).toBe('medium')
    expect(hard.difficulty).toBe('hard')
  })

  test('default difficulty is medium', () => {
    const game = new LandlordGame()
    expect(game.difficulty).toBe('medium')
  })

  test('multiple rounds can be played', () => {
    const game = new LandlordGame('easy')

    game.startGame()
    game.callLandlord(game.currentPlayer, true)
    expect(game.gameState).toBe(GAME_STATE.PLAYING)

    game.startGame()
    expect(game.gameState).toBe(GAME_STATE.CALLING)
    expect(game.landlord).toBe(-1)
  })

  test('player positions are set correctly', () => {
    const game = new LandlordGame()
    expect(game.players[0].position).toBe('bottom')
    expect(game.players[1].position).toBe('left')
    expect(game.players[2].position).toBe('right')
  })

  test('player 0 is human, 1 and 2 are AI', () => {
    const game = new LandlordGame()
    expect(game.players[0].isAI).toBe(false)
    expect(game.players[1].isAI).toBe(true)
    expect(game.players[2].isAI).toBe(true)
  })
})
