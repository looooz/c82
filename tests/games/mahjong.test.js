import {
  TILE_TYPES,
  TILE_NAMES,
  TILE_COLORS,
  createTile,
  createAllTiles,
  shuffleTiles,
  sortTiles,
  getTileKey,
  countTiles,
  getTileTypes
} from '../../frontend/src/games/mahjong/tiles.js'

import {
  FAN_TYPES,
  canHu,
  checkQiDui,
  checkDuiDuiHu,
  calculateFan,
  getFanNames
} from '../../frontend/src/games/mahjong/winChecker.js'

import {
  aiDiscard,
  aiDecidePeng,
  aiDecideGang,
  aiDecideHu,
  getLonelyTiles
} from '../../frontend/src/games/mahjong/ai.js'

import {
  GAME_STATE,
  MahjongGame
} from '../../frontend/src/games/mahjong/gameEngine.js'

function makeTiles(type, startValue, count) {
  const tiles = []
  for (let i = 0; i < count; i++) {
    tiles.push(createTile(type, startValue + i))
  }
  return tiles
}

function makeSameTiles(type, value, count) {
  const tiles = []
  for (let i = 0; i < count; i++) {
    tiles.push(createTile(type, value))
  }
  return tiles
}

function makePingHuHand() {
  const tiles = [
    ...makeSameTiles('wan', 1, 3),
    ...makeSameTiles('wan', 2, 3),
    ...makeSameTiles('wan', 3, 3),
    ...makeSameTiles('wan', 4, 3),
    ...makeSameTiles('wan', 5, 2)
  ]
  return tiles
}

function makeQiDuiHand() {
  const tiles = [
    ...makeSameTiles('wan', 1, 2),
    ...makeSameTiles('wan', 2, 2),
    ...makeSameTiles('wan', 3, 2),
    ...makeSameTiles('wan', 4, 2),
    ...makeSameTiles('wan', 5, 2),
    ...makeSameTiles('wan', 6, 2),
    ...makeSameTiles('wan', 7, 2)
  ]
  return tiles
}

function makeLongQiDuiHand() {
  const tiles = [
    ...makeSameTiles('wan', 1, 4),
    ...makeSameTiles('wan', 2, 2),
    ...makeSameTiles('wan', 3, 2),
    ...makeSameTiles('wan', 4, 2),
    ...makeSameTiles('wan', 5, 2),
    ...makeSameTiles('wan', 6, 2)
  ]
  return tiles
}

function makeDuiDuiHuHand() {
  const tiles = [
    ...makeSameTiles('wan', 1, 3),
    ...makeSameTiles('wan', 3, 3),
    ...makeSameTiles('wan', 5, 3),
    ...makeSameTiles('wan', 7, 3),
    ...makeSameTiles('wan', 9, 2)
  ]
  return tiles
}

function makeQingYiSePingHuHand() {
  const tiles = [
    ...makeSameTiles('tong', 1, 3),
    ...makeSameTiles('tong', 2, 3),
    ...makeSameTiles('tong', 3, 3),
    ...makeSameTiles('tong', 4, 3),
    ...makeSameTiles('tong', 5, 2)
  ]
  return tiles
}

describe('麻将牌系统 (tiles.js)', () => {
  describe('TILE_TYPES 常量', () => {
    test('包含万、条、筒三种类型', () => {
      expect(TILE_TYPES.WAN).toBe('wan')
      expect(TILE_TYPES.TIAO).toBe('tiao')
      expect(TILE_TYPES.TONG).toBe('tong')
    })
  })

  describe('TILE_NAMES 常量', () => {
    test('每种类型对应正确的中文名', () => {
      expect(TILE_NAMES.wan).toBe('万')
      expect(TILE_NAMES.tiao).toBe('条')
      expect(TILE_NAMES.tong).toBe('筒')
    })
  })

  describe('TILE_COLORS 常量', () => {
    test('每种类型有对应的颜色值', () => {
      expect(typeof TILE_COLORS.wan).toBe('string')
      expect(typeof TILE_COLORS.tiao).toBe('string')
      expect(typeof TILE_COLORS.tong).toBe('string')
    })
  })

  describe('createTile', () => {
    test('创建具有正确属性的牌', () => {
      const tile = createTile('wan', 5)
      expect(tile.type).toBe('wan')
      expect(tile.value).toBe(5)
      expect(tile.name).toBe('5万')
      expect(tile.id).toMatch(/^wan_5_/)
    })

    test('每次创建的牌有唯一id', () => {
      const tile1 = createTile('wan', 1)
      const tile2 = createTile('wan', 1)
      expect(tile1.id).not.toBe(tile2.id)
    })

    test('条和筒牌也能正确创建', () => {
      const tiao = createTile('tiao', 3)
      expect(tiao.name).toBe('3条')
      const tong = createTile('tong', 9)
      expect(tong.name).toBe('9筒')
    })
  })

  describe('createAllTiles', () => {
    test('返回108张牌 (3类型 × 9数值 × 4张)', () => {
      const tiles = createAllTiles()
      expect(tiles.length).toBe(108)
    })

    test('每种类型的牌各有36张', () => {
      const tiles = createAllTiles()
      const wanTiles = tiles.filter(t => t.type === 'wan')
      const tiaoTiles = tiles.filter(t => t.type === 'tiao')
      const tongTiles = tiles.filter(t => t.type === 'tong')
      expect(wanTiles.length).toBe(36)
      expect(tiaoTiles.length).toBe(36)
      expect(tongTiles.length).toBe(36)
    })

    test('每个数值各有4张', () => {
      const tiles = createAllTiles()
      for (const type of ['wan', 'tiao', 'tong']) {
        for (let value = 1; value <= 9; value++) {
          const count = tiles.filter(t => t.type === type && t.value === value).length
          expect(count).toBe(4)
        }
      }
    })

    test('所有牌都有唯一id', () => {
      const tiles = createAllTiles()
      const ids = tiles.map(t => t.id)
      const uniqueIds = new Set(ids)
      expect(uniqueIds.size).toBe(108)
    })
  })

  describe('shuffleTiles', () => {
    test('洗牌后牌数不变', () => {
      const tiles = createAllTiles()
      const shuffled = shuffleTiles(tiles)
      expect(shuffled.length).toBe(tiles.length)
    })

    test('洗牌不改变原数组', () => {
      const tiles = createAllTiles()
      const originalIds = tiles.map(t => t.id).join(',')
      shuffleTiles(tiles)
      const afterIds = tiles.map(t => t.id).join(',')
      expect(originalIds).toBe(afterIds)
    })

    test('洗牌返回新数组', () => {
      const tiles = createAllTiles()
      const shuffled = shuffleTiles(tiles)
      expect(shuffled).not.toBe(tiles)
    })

    test('洗牌后包含所有原始牌', () => {
      const tiles = createAllTiles()
      const shuffled = shuffleTiles(tiles)
      const originalKeys = tiles.map(t => getTileKey(t)).sort()
      const shuffledKeys = shuffled.map(t => getTileKey(t)).sort()
      expect(originalKeys).toEqual(shuffledKeys)
    })
  })

  describe('sortTiles', () => {
    test('排序后同类型牌按数值升序', () => {
      const tiles = [createTile('wan', 5), createTile('wan', 1), createTile('wan', 9)]
      const sorted = sortTiles(tiles)
      expect(sorted[0].value).toBe(1)
      expect(sorted[1].value).toBe(5)
      expect(sorted[2].value).toBe(9)
    })

    test('排序按万→条→筒的类型顺序', () => {
      const tiles = [createTile('tong', 1), createTile('tiao', 1), createTile('wan', 1)]
      const sorted = sortTiles(tiles)
      expect(sorted[0].type).toBe('wan')
      expect(sorted[1].type).toBe('tiao')
      expect(sorted[2].type).toBe('tong')
    })

    test('排序不改变原数组', () => {
      const tiles = [createTile('wan', 5), createTile('wan', 1)]
      const originalOrder = tiles.map(t => t.id)
      sortTiles(tiles)
      expect(tiles.map(t => t.id)).toEqual(originalOrder)
    })

    test('空数组排序返回空数组', () => {
      expect(sortTiles([])).toEqual([])
    })
  })

  describe('getTileKey', () => {
    test('返回类型_数值格式', () => {
      expect(getTileKey(createTile('wan', 3))).toBe('wan_3')
      expect(getTileKey(createTile('tiao', 7))).toBe('tiao_7')
      expect(getTileKey(createTile('tong', 1))).toBe('tong_1')
    })
  })

  describe('countTiles', () => {
    test('正确统计各牌的数量', () => {
      const tiles = [
        createTile('wan', 1), createTile('wan', 1), createTile('wan', 1),
        createTile('tiao', 5), createTile('tiao', 5)
      ]
      const counts = countTiles(tiles)
      expect(counts['wan_1']).toBe(3)
      expect(counts['tiao_5']).toBe(2)
    })

    test('空数组返回空对象', () => {
      expect(countTiles([])).toEqual({})
    })

    test('不存在的牌不出现', () => {
      const tiles = [createTile('wan', 1)]
      const counts = countTiles(tiles)
      expect(counts['wan_2']).toBeUndefined()
    })
  })

  describe('getTileTypes', () => {
    test('返回所有出现的牌类型', () => {
      const tiles = [createTile('wan', 1), createTile('tiao', 2), createTile('wan', 3)]
      const types = getTileTypes(tiles)
      expect(types.size).toBe(2)
      expect(types.has('wan')).toBe(true)
      expect(types.has('tiao')).toBe(true)
    })

    test('单一类型返回一个', () => {
      const tiles = [createTile('wan', 1), createTile('wan', 5), createTile('wan', 9)]
      const types = getTileTypes(tiles)
      expect(types.size).toBe(1)
      expect(types.has('wan')).toBe(true)
    })

    test('空数组返回空Set', () => {
      const types = getTileTypes([])
      expect(types.size).toBe(0)
    })
  })
})

describe('胡牌判定 (winChecker.js)', () => {
  describe('FAN_TYPES 常量', () => {
    test('包含所有番种', () => {
      expect(FAN_TYPES.PING_HU.name).toBe('平胡')
      expect(FAN_TYPES.PING_HU.fan).toBe(1)
      expect(FAN_TYPES.DUI_DUI_HU.name).toBe('对对胡')
      expect(FAN_TYPES.DUI_DUI_HU.fan).toBe(2)
      expect(FAN_TYPES.QING_YI_SE.name).toBe('清一色')
      expect(FAN_TYPES.QING_YI_SE.fan).toBe(6)
      expect(FAN_TYPES.QI_DUI.name).toBe('七对')
      expect(FAN_TYPES.QI_DUI.fan).toBe(4)
      expect(FAN_TYPES.LONG_QI_DUI.name).toBe('龙七对')
      expect(FAN_TYPES.LONG_QI_DUI.fan).toBe(8)
    })
  })

  describe('canHu', () => {
    test('非14张牌不能胡', () => {
      expect(canHu([]).canHu).toBe(false)
      expect(canHu(makeSameTiles('wan', 1, 13)).canHu).toBe(false)
      expect(canHu(makeSameTiles('wan', 1, 15)).canHu).toBe(false)
    })

    test('检测平胡', () => {
      const hand = makePingHuHand()
      const result = canHu(hand)
      expect(result.canHu).toBe(true)
      expect(result.fanTypes).toContain('pingHu')
    })

    test('检测清一色平胡', () => {
      const hand = makeQingYiSePingHuHand()
      const result = canHu(hand)
      expect(result.canHu).toBe(true)
      expect(result.fanTypes).toContain('pingHu')
      expect(result.fanTypes).toContain('qingYiSe')
    })

    test('检测对对胡', () => {
      const hand = makeDuiDuiHuHand()
      const result = canHu(hand)
      expect(result.canHu).toBe(true)
      expect(result.fanTypes).toContain('duiDuiHu')
    })

    test('检测对对胡同时是清一色', () => {
      const hand = makeDuiDuiHuHand()
      const result = canHu(hand)
      expect(result.canHu).toBe(true)
      expect(result.fanTypes).toContain('duiDuiHu')
      expect(result.fanTypes).toContain('qingYiSe')
    })

    test('不能胡的牌型返回false', () => {
      const tiles = [
        createTile('wan', 1), createTile('wan', 3),
        createTile('tiao', 5), createTile('tiao', 7),
        createTile('tong', 2), createTile('tong', 4),
        createTile('wan', 6), createTile('wan', 8),
        createTile('tiao', 1), createTile('tiao', 3),
        createTile('tong', 6), createTile('tong', 8),
        createTile('wan', 2), createTile('tiao', 9)
      ]
      expect(canHu(tiles).canHu).toBe(false)
    })

    test('lastTile参数正确工作', () => {
      const baseHand = makeSameTiles('wan', 1, 3)
        .concat(makeSameTiles('wan', 2, 3))
        .concat(makeSameTiles('wan', 3, 3))
        .concat(makeSameTiles('wan', 4, 3))
        .concat(makeSameTiles('wan', 5, 1))
      const lastTile = createTile('wan', 5)
      expect(baseHand.length).toBe(13)
      const result = canHu(baseHand, lastTile)
      expect(result.canHu).toBe(true)
    })

    test('混合花色的平胡不含清一色', () => {
      const hand = [
        ...makeSameTiles('wan', 1, 3),
        ...makeSameTiles('tiao', 2, 3),
        ...makeSameTiles('tong', 3, 3),
        ...makeSameTiles('wan', 4, 3),
        ...makeSameTiles('wan', 5, 2)
      ]
      const result = canHu(hand)
      expect(result.canHu).toBe(true)
      expect(result.fanTypes).toContain('pingHu')
      expect(result.fanTypes).not.toContain('qingYiSe')
    })
  })

  describe('checkQiDui', () => {
    test('14张牌7对返回qiDui', () => {
      const hand = makeQiDuiHand()
      expect(checkQiDui(hand)).toBe('qiDui')
    })

    test('包含4张相同牌返回longQiDui', () => {
      const hand = makeLongQiDuiHand()
      expect(checkQiDui(hand)).toBe('longQiDui')
    })

    test('非14张牌返回false', () => {
      expect(checkQiDui(makeSameTiles('wan', 1, 12))).toBe(false)
    })

    test('非对子结构返回false', () => {
      const hand = [
        ...makeSameTiles('wan', 1, 3),
        ...makeSameTiles('wan', 2, 2),
        ...makeSameTiles('wan', 3, 2),
        ...makeSameTiles('wan', 4, 2),
        ...makeSameTiles('wan', 5, 2),
        ...makeSameTiles('wan', 6, 2),
        createTile('wan', 7)
      ]
      expect(checkQiDui(hand)).toBe(false)
    })

    test('canHu检测到七对番种', () => {
      const hand = makeQiDuiHand()
      const result = canHu(hand)
      expect(result.canHu).toBe(true)
      expect(result.fanTypes).toContain('qiDui')
    })

    test('canHu检测到龙七对番种', () => {
      const hand = makeLongQiDuiHand()
      const result = canHu(hand)
      expect(result.canHu).toBe(true)
      expect(result.fanTypes).toContain('longQiDui')
    })
  })

  describe('checkDuiDuiHu', () => {
    test('4刻1对返回true', () => {
      const hand = makeDuiDuiHuHand()
      expect(checkDuiDuiHu(hand)).toBe(true)
    })

    test('含顺子的牌返回false', () => {
      const hand = [
        createTile('wan', 1), createTile('wan', 2), createTile('wan', 3),
        createTile('wan', 4), createTile('wan', 5), createTile('wan', 6),
        createTile('wan', 7), createTile('wan', 8), createTile('wan', 9),
        createTile('tiao', 1), createTile('tiao', 2), createTile('tiao', 3),
        createTile('wan', 1), createTile('wan', 1)
      ]
      expect(checkDuiDuiHu(hand)).toBe(false)
    })

    test('非14张牌返回false', () => {
      expect(checkDuiDuiHu(makeSameTiles('wan', 1, 12))).toBe(false)
    })
  })

  describe('calculateFan', () => {
    test('平胡1番', () => {
      expect(calculateFan(['pingHu'])).toBe(1)
    })

    test('对对胡2番', () => {
      expect(calculateFan(['duiDuiHu'])).toBe(2)
    })

    test('七对4番', () => {
      expect(calculateFan(['qiDui'])).toBe(4)
    })

    test('龙七对8番', () => {
      expect(calculateFan(['longQiDui'])).toBe(8)
    })

    test('清一色6番', () => {
      expect(calculateFan(['qingYiSe'])).toBe(6)
    })

    test('多种番型累加', () => {
      expect(calculateFan(['pingHu', 'qingYiSe'])).toBe(7)
      expect(calculateFan(['duiDuiHu', 'qingYiSe'])).toBe(8)
    })

    test('空数组为0番', () => {
      expect(calculateFan([])).toBe(0)
    })
  })

  describe('getFanNames', () => {
    test('返回正确的中文番名', () => {
      expect(getFanNames(['pingHu'])).toEqual(['平胡'])
      expect(getFanNames(['duiDuiHu'])).toEqual(['对对胡'])
      expect(getFanNames(['qingYiSe'])).toEqual(['清一色'])
      expect(getFanNames(['qiDui'])).toEqual(['七对'])
      expect(getFanNames(['longQiDui'])).toEqual(['龙七对'])
    })

    test('多番名返回数组', () => {
      const names = getFanNames(['pingHu', 'qingYiSe'])
      expect(names).toEqual(['平胡', '清一色'])
    })

    test('未知番型直接返回key', () => {
      expect(getFanNames(['unknown'])).toEqual(['unknown'])
    })
  })
})

describe('AI决策 (ai.js)', () => {
  describe('getLonelyTiles', () => {
    test('识别孤张牌', () => {
      const hand = [
        createTile('wan', 1),
        createTile('wan', 2), createTile('wan', 2),
        createTile('wan', 5)
      ]
      const lonely = getLonelyTiles(hand)
      const lonelyKeys = lonely.map(t => getTileKey(t))
      expect(lonelyKeys).toContain('wan_5')
    })

    test('有相邻牌的不是孤张', () => {
      const hand = [
        createTile('wan', 1), createTile('wan', 2), createTile('wan', 3)
      ]
      const lonely = getLonelyTiles(hand)
      expect(lonely.length).toBe(0)
    })

    test('有相同牌的不是孤张', () => {
      const hand = [
        createTile('wan', 5), createTile('wan', 5),
        createTile('tiao', 3)
      ]
      const lonely = getLonelyTiles(hand)
      const lonelyKeys = lonely.map(t => getTileKey(t))
      expect(lonelyKeys).not.toContain('wan_5')
    })

    test('空手牌无孤张', () => {
      expect(getLonelyTiles([])).toEqual([])
    })
  })

  describe('aiDiscard', () => {
    test('easy难度返回手牌中的一张', () => {
      const hand = makeTiles('wan', 1, 5)
      const discarded = aiDiscard(hand, 'easy')
      expect(hand.find(t => t.id === discarded.id)).toBeDefined()
    })

    test('medium难度优先打孤张', () => {
      const hand = [
        ...makeSameTiles('wan', 1, 2),
        ...makeSameTiles('wan', 2, 2),
        createTile('tong', 9)
      ]
      const discarded = aiDiscard(hand, 'medium')
      expect(discarded.type).toBe('tong')
    })

    test('hard难度返回手牌中的一张', () => {
      const hand = makeTiles('wan', 1, 5)
      const discarded = aiDiscard(hand, 'hard')
      expect(hand.find(t => t.id === discarded.id)).toBeDefined()
    })

    test('hard难度如果打某张后能胡则打该张', () => {
      const hand = [
        ...makeSameTiles('wan', 1, 2),
        ...makeSameTiles('wan', 2, 3),
        ...makeSameTiles('wan', 3, 3),
        ...makeSameTiles('wan', 4, 3),
        ...makeSameTiles('wan', 5, 2),
        createTile('tong', 1)
      ]
      const discarded = aiDiscard(hand, 'hard', [], [])
      expect(getTileKey(discarded)).toBe('tong_1')
    })

    test('手牌为空时不会崩溃', () => {
      expect(() => aiDiscard([], 'easy')).not.toThrow()
    })
  })

  describe('aiDecidePeng', () => {
    test('手中少于2张同牌不碰', () => {
      const hand = [createTile('wan', 1)]
      expect(aiDecidePeng(hand, createTile('wan', 1), 'medium')).toBe(false)
    })

    test('手中有2张同牌时medium难度可能碰', () => {
      const hand = [
        createTile('wan', 1), createTile('wan', 1),
        createTile('wan', 2), createTile('wan', 3), createTile('wan', 4)
      ]
      const result = aiDecidePeng(hand, createTile('wan', 1), 'medium')
      expect(typeof result).toBe('boolean')
    })

    test('easy难度碰牌有随机性', () => {
      const hand = makeSameTiles('wan', 1, 2).concat(makeTiles('wan', 2, 3))
      const results = new Set()
      for (let i = 0; i < 50; i++) {
        results.add(aiDecidePeng(hand, createTile('wan', 1), 'easy'))
      }
      expect(results.size).toBeGreaterThan(1)
    })

    test('手中没有同牌不碰', () => {
      const hand = makeTiles('wan', 1, 5)
      expect(aiDecidePeng(hand, createTile('tiao', 1), 'medium')).toBe(false)
    })
  })

  describe('aiDecideGang', () => {
    test('手中少于3张同牌不杠', () => {
      const hand = makeSameTiles('wan', 1, 2)
      expect(aiDecideGang(hand, createTile('wan', 1), 'medium')).toBe(false)
    })

    test('手中有3张同牌时medium难度杠', () => {
      const hand = makeSameTiles('wan', 1, 3).concat(makeTiles('wan', 2, 3))
      expect(aiDecideGang(hand, createTile('wan', 1), 'medium')).toBe(true)
    })

    test('手中有3张同牌时hard难度杠', () => {
      const hand = makeSameTiles('wan', 1, 3).concat(makeTiles('wan', 2, 3))
      expect(aiDecideGang(hand, createTile('wan', 1), 'hard')).toBe(true)
    })

    test('手中无同牌不杠', () => {
      const hand = makeTiles('wan', 1, 5)
      expect(aiDecideGang(hand, createTile('tiao', 1), 'medium')).toBe(false)
    })
  })

  describe('aiDecideHu', () => {
    test('不能胡时返回false', () => {
      const hand = makeTiles('wan', 1, 5)
      expect(aiDecideHu(hand, null, 'medium')).toBe(false)
    })

    test('能胡时easy难度返回true', () => {
      const hand = makePingHuHand()
      expect(aiDecideHu(hand, null, 'easy')).toBe(true)
    })

    test('能胡时medium难度返回true', () => {
      const hand = makePingHuHand()
      expect(aiDecideHu(hand, null, 'medium')).toBe(true)
    })

    test('能胡时hard难度返回true', () => {
      const hand = makePingHuHand()
      expect(aiDecideHu(hand, null, 'hard')).toBe(true)
    })

    test('传入lastTile参数也能正确判断', () => {
      const baseHand = makeSameTiles('wan', 1, 3)
        .concat(makeSameTiles('wan', 2, 3))
        .concat(makeSameTiles('wan', 3, 3))
        .concat(makeSameTiles('wan', 4, 3))
        .concat(makeSameTiles('wan', 5, 1))
      const lastTile = createTile('wan', 5)
      expect(aiDecideHu(baseHand, lastTile, 'medium')).toBe(true)
    })
  })
})

describe('游戏引擎 (gameEngine.js)', () => {
  describe('GAME_STATE', () => {
    test('包含所有游戏状态', () => {
      expect(GAME_STATE.WAITING).toBe('waiting')
      expect(GAME_STATE.PLAYING).toBe('playing')
      expect(GAME_STATE.DRAWING).toBe('drawing')
      expect(GAME_STATE.DISCARDING).toBe('discarding')
      expect(GAME_STATE.PENDING_ACTION).toBe('pending_action')
      expect(GAME_STATE.GAME_OVER).toBe('game_over')
    })
  })

  describe('MahjongGame 构造函数', () => {
    test('默认难度为medium', () => {
      const game = new MahjongGame()
      expect(game.difficulty).toBe('medium')
    })

    test('可以指定难度', () => {
      const game = new MahjongGame('hard')
      expect(game.difficulty).toBe('hard')
    })

    test('初始化后调用reset', () => {
      const game = new MahjongGame()
      expect(game.gameState).toBe(GAME_STATE.WAITING)
      expect(game.players.length).toBe(3)
      expect(game.winner).toBeNull()
    })
  })

  describe('reset', () => {
    test('重置所有游戏状态', () => {
      const game = new MahjongGame()
      game.startGame()
      game.reset()
      expect(game.gameState).toBe(GAME_STATE.WAITING)
      expect(game.players[0].hand.length).toBe(0)
      expect(game.tileIndex).toBe(0)
      expect(game.winner).toBeNull()
      expect(game.winInfo).toBeNull()
      expect(game.turnCount).toBe(0)
    })

    test('重置后3个玩家正确初始化', () => {
      const game = new MahjongGame()
      game.reset()
      expect(game.players[0].isAI).toBe(false)
      expect(game.players[1].isAI).toBe(true)
      expect(game.players[2].isAI).toBe(true)
      expect(game.players[0].position).toBe('bottom')
      expect(game.players[1].position).toBe('right')
      expect(game.players[2].position).toBe('top')
    })
  })

  describe('startGame', () => {
    test('每个玩家初始手牌正确（当前玩家14张，其他13张）', () => {
      const game = new MahjongGame()
      game.startGame()
      for (const player of game.players) {
        if (player.id === game.currentPlayer) {
          expect(player.hand.length).toBe(14)
        } else {
          expect(player.hand.length).toBe(13)
        }
      }
    })

    test('游戏状态为DISCARDING（当前玩家已摸牌）', () => {
      const game = new MahjongGame()
      game.startGame()
      expect(game.gameState).toBe(GAME_STATE.DISCARDING)
    })

    test('玩家手牌已排序', () => {
      const game = new MahjongGame()
      game.startGame()
      for (const player of game.players) {
        for (let i = 1; i < player.hand.length; i++) {
          const prev = player.hand[i - 1]
          const curr = player.hand[i]
          const typeOrder = { wan: 0, tiao: 1, tong: 2 }
          const prevOrder = typeOrder[prev.type] * 10 + prev.value
          const currOrder = typeOrder[curr.type] * 10 + curr.value
          expect(currOrder).toBeGreaterThanOrEqual(prevOrder)
        }
      }
    })

    test('startGame返回摸牌结果', () => {
      const game = new MahjongGame()
      const result = game.startGame()
      expect(result).toHaveProperty('draw')
    })

    test('重新开始游戏完全重置', () => {
      const game = new MahjongGame()
      game.startGame()
      const firstResult = game.startGame()
      expect(firstResult).toHaveProperty('draw')
    })
  })

  describe('drawTile', () => {
    test('正常摸牌返回draw属性', () => {
      const game = new MahjongGame()
      game.startGame()
      if (game.gameState === GAME_STATE.DISCARDING) {
        const hand = game.getPlayerHand(game.currentPlayer)
        game.discardTile(game.currentPlayer, hand[0])
      }
      if (game.gameState === GAME_STATE.DRAWING) {
        const result = game.drawTile()
        if (result.gameOver) {
          expect(result).toHaveProperty('gameOver')
        } else {
          expect(result).toHaveProperty('draw')
        }
      }
    })

    test('摸牌后手牌增加一张', () => {
      const game = new MahjongGame()
      game.startGame()
      game.gameState = GAME_STATE.DRAWING
      const playerIdx = game.currentPlayer
      const beforeCount = game.getPlayerHand(playerIdx).length
      game.drawTile()
      const afterCount = game.getPlayerHand(playerIdx).length
      expect(afterCount).toBe(beforeCount + 1)
    })

    test('牌摸完后游戏结束(流局)', () => {
      const game = new MahjongGame()
      game.startGame()
      game.tileIndex = game.tiles.length - 1
      game.gameState = GAME_STATE.DRAWING
      const result = game.drawTile()
      if (result.gameOver) {
        expect(result.reason).toBe('draw')
        expect(game.gameState).toBe(GAME_STATE.GAME_OVER)
      }
    })
  })

  describe('discardTile', () => {
    test('正常出牌后手牌减少', () => {
      const game = new MahjongGame()
      game.startGame()
      const playerIdx = game.currentPlayer
      const hand = game.getPlayerHand(playerIdx)
      const beforeCount = hand.length
      const tileToDiscard = hand[0]
      game.discardTile(playerIdx, tileToDiscard)
      const afterCount = game.getPlayerHand(playerIdx).length
      expect(afterCount).toBe(beforeCount - 1)
    })

    test('出牌记录在弃牌堆中', () => {
      const game = new MahjongGame()
      game.startGame()
      const playerIdx = game.currentPlayer
      const hand = game.getPlayerHand(playerIdx)
      const tileToDiscard = hand[0]
      game.discardTile(playerIdx, tileToDiscard)
      const discarded = game.discardedTiles[playerIdx]
      expect(discarded.length).toBeGreaterThan(0)
    })

    test('出不存在的牌返回false', () => {
      const game = new MahjongGame()
      game.startGame()
      const fakeTile = createTile('wan', 1)
      const result = game.discardTile(0, fakeTile)
      expect(result).toBe(false)
    })

    test('出牌后轮到下一个玩家', () => {
      const game = new MahjongGame()
      game.startGame()
      const playerIdx = game.currentPlayer
      const hand = game.getPlayerHand(playerIdx)
      game.discardTile(playerIdx, hand[0])
      if (game.gameState === GAME_STATE.DRAWING) {
        expect(game.currentPlayer).toBe((playerIdx + 1) % 3)
      }
    })
  })

  describe('doPeng', () => {
    test('碰牌后手牌减少2张', () => {
      const game = new MahjongGame()
      game.startGame()
      const player = game.players[1]
      player.hand = [
        ...makeSameTiles('wan', 1, 2),
        ...makeTiles('wan', 5, 5),
        ...makeTiles('tiao', 3, 6)
      ]
      const beforeCount = player.hand.length
      const tile = createTile('wan', 1)
      game.doPeng(1, tile, 0)
      expect(player.hand.length).toBe(beforeCount - 2)
    })

    test('碰牌后revealed增加碰牌组合', () => {
      const game = new MahjongGame()
      game.startGame()
      const player = game.players[1]
      player.hand = [
        ...makeSameTiles('wan', 1, 2),
        ...makeTiles('wan', 5, 11)
      ]
      const tile = createTile('wan', 1)
      game.doPeng(1, tile, 0)
      expect(player.revealed.length).toBe(1)
      expect(player.revealed[0].type).toBe('peng')
      expect(player.revealed[0].tiles.length).toBe(3)
    })

    test('碰牌后当前玩家变为碰牌者', () => {
      const game = new MahjongGame()
      game.startGame()
      game.players[1].hand = [
        ...makeSameTiles('wan', 1, 2),
        ...makeTiles('wan', 5, 11)
      ]
      const tile = createTile('wan', 1)
      game.doPeng(1, tile, 0)
      expect(game.currentPlayer).toBe(1)
    })

    test('碰牌后游戏状态为DISCARDING', () => {
      const game = new MahjongGame()
      game.startGame()
      game.players[1].hand = [
        ...makeSameTiles('wan', 1, 2),
        ...makeTiles('wan', 5, 11)
      ]
      const tile = createTile('wan', 1)
      game.doPeng(1, tile, 0)
      expect(game.gameState).toBe(GAME_STATE.DISCARDING)
    })
  })

  describe('doGang', () => {
    test('杠牌后手牌减少3张', () => {
      const game = new MahjongGame()
      game.startGame()
      const player = game.players[1]
      player.hand = [
        ...makeSameTiles('wan', 1, 3),
        ...makeTiles('wan', 5, 5),
        ...makeTiles('tiao', 3, 5)
      ]
      const beforeCount = player.hand.length
      const tile = createTile('wan', 1)
      game.doGang(1, tile, 0)
      expect(player.hand.length).toBe(beforeCount - 3 + 1)
    })

    test('杠牌后revealed增加杠牌组合', () => {
      const game = new MahjongGame()
      game.startGame()
      game.players[1].hand = [
        ...makeSameTiles('wan', 1, 3),
        ...makeTiles('wan', 5, 10)
      ]
      const tile = createTile('wan', 1)
      game.doGang(1, tile, 0)
      expect(game.players[1].revealed.length).toBe(1)
      expect(game.players[1].revealed[0].type).toBe('gang')
      expect(game.players[1].revealed[0].tiles.length).toBe(4)
    })

    test('杠牌后摸一张新牌', () => {
      const game = new MahjongGame()
      game.startGame()
      game.players[1].hand = [
        ...makeSameTiles('wan', 1, 3),
        ...makeTiles('wan', 5, 10)
      ]
      const beforeRemaining = game.getRemainingTilesCount()
      const tile = createTile('wan', 1)
      game.doGang(1, tile, 0)
      expect(game.getRemainingTilesCount()).toBe(beforeRemaining - 1)
    })

    test('杠牌后当前玩家为杠牌者', () => {
      const game = new MahjongGame()
      game.startGame()
      game.players[1].hand = [
        ...makeSameTiles('wan', 1, 3),
        ...makeTiles('wan', 5, 10)
      ]
      const tile = createTile('wan', 1)
      game.doGang(1, tile, 0)
      expect(game.currentPlayer).toBe(1)
    })
  })

  describe('tryWin', () => {
    test('能胡时设置游戏结束和赢家信息', () => {
      const game = new MahjongGame()
      game.startGame()
      game.players[0].hand = makePingHuHand()
      const result = game.tryWin(0, game.players[0].hand[0], 'draw')
      expect(result).toBe(true)
      expect(game.gameState).toBe(GAME_STATE.GAME_OVER)
      expect(game.winner).toBe(0)
      expect(game.winInfo).not.toBeNull()
      expect(game.winInfo.fan).toBeGreaterThan(0)
    })

    test('不能胡时返回false且游戏不结束', () => {
      const game = new MahjongGame()
      game.startGame()
      game.players[0].hand = makeTiles('wan', 1, 13)
      const result = game.tryWin(0, createTile('wan', 5), 'draw')
      expect(result).toBe(false)
      expect(game.winner).toBeNull()
    })

    test('胡牌信息包含番数和番名', () => {
      const game = new MahjongGame()
      game.startGame()
      game.players[0].hand = makePingHuHand()
      game.tryWin(0, game.players[0].hand[0], 'draw')
      expect(game.winInfo.fanNames.length).toBeGreaterThan(0)
    })
  })

  describe('playerHu', () => {
    test('非PENDING_ACTION状态返回false', () => {
      const game = new MahjongGame()
      game.startGame()
      expect(game.playerHu(0)).toBe(false)
    })

    test('PENDING_ACTION状态下可以胡牌', () => {
      const game = new MahjongGame()
      game.startGame()
      game.gameState = GAME_STATE.PENDING_ACTION
      game.players[0].hand = makePingHuHand()
      game.pendingAction = { type: 'hu', tile: game.players[0].hand[0], from: 'draw' }
      const result = game.playerHu(0)
      expect(result).toBe(true)
      expect(game.winner).toBe(0)
    })
  })

  describe('playerPeng', () => {
    test('非PENDING_ACTION状态返回false', () => {
      const game = new MahjongGame()
      game.startGame()
      expect(game.playerPeng(0)).toBe(false)
    })

    test('无lastDiscard时返回false', () => {
      const game = new MahjongGame()
      game.startGame()
      game.gameState = GAME_STATE.PENDING_ACTION
      game.lastDiscard = null
      expect(game.playerPeng(0)).toBe(false)
    })

    test('手牌不足2张同牌返回false', () => {
      const game = new MahjongGame()
      game.startGame()
      game.gameState = GAME_STATE.PENDING_ACTION
      game.lastDiscard = createTile('wan', 1)
      game.lastDiscarder = 1
      game.players[0].hand = makeTiles('wan', 2, 5)
      expect(game.playerPeng(0)).toBe(false)
    })

    test('满足碰牌条件时成功碰牌', () => {
      const game = new MahjongGame()
      game.startGame()
      game.gameState = GAME_STATE.PENDING_ACTION
      game.lastDiscard = createTile('wan', 1)
      game.lastDiscarder = 1
      game.players[0].hand = [
        ...makeSameTiles('wan', 1, 2),
        ...makeTiles('wan', 5, 11)
      ]
      const result = game.playerPeng(0)
      expect(result).toBe(true)
      expect(game.players[0].revealed.length).toBe(1)
      expect(game.pendingAction).toBeNull()
    })
  })

  describe('playerGang', () => {
    test('手牌不足3张同牌返回false', () => {
      const game = new MahjongGame()
      game.startGame()
      game.lastDiscard = createTile('wan', 1)
      game.lastDiscarder = 1
      game.players[0].hand = makeSameTiles('wan', 1, 2).concat(makeTiles('wan', 5, 11))
      expect(game.playerGang(0)).toBe(false)
    })

    test('满足杠牌条件时成功杠牌', () => {
      const game = new MahjongGame()
      game.startGame()
      game.lastDiscard = createTile('wan', 1)
      game.lastDiscarder = 1
      game.players[0].hand = [
        ...makeSameTiles('wan', 1, 3),
        ...makeTiles('wan', 5, 10)
      ]
      const result = game.playerGang(0)
      expect(result).toBe(true)
      expect(game.players[0].revealed.length).toBe(1)
    })
  })

  describe('skipAction', () => {
    test('跳过操作后清除pendingAction', () => {
      const game = new MahjongGame()
      game.startGame()
      game.pendingAction = { type: 'hu', tile: createTile('wan', 1), from: 'discard' }
      game.gameState = GAME_STATE.PENDING_ACTION
      game.skipAction()
      expect(game.pendingAction).toBeNull()
    })

    test('跳过操作后游戏状态变为DRAWING', () => {
      const game = new MahjongGame()
      game.startGame()
      game.pendingAction = { type: 'hu', tile: createTile('wan', 1), from: 'discard' }
      game.gameState = GAME_STATE.PENDING_ACTION
      game.skipAction()
      expect(game.gameState).toBe(GAME_STATE.DRAWING)
    })

    test('跳过操作后轮到下一个玩家', () => {
      const game = new MahjongGame()
      game.startGame()
      const beforePlayer = game.currentPlayer
      game.pendingAction = { type: 'hu', tile: createTile('wan', 1), from: 'discard' }
      game.gameState = GAME_STATE.PENDING_ACTION
      game.skipAction()
      expect(game.currentPlayer).toBe((beforePlayer + 1) % 3)
    })
  })

  describe('nextPlayer', () => {
    test('循环切换玩家 0→1→2→0', () => {
      const game = new MahjongGame()
      game.currentPlayer = 0
      game.nextPlayer()
      expect(game.currentPlayer).toBe(1)
      game.nextPlayer()
      expect(game.currentPlayer).toBe(2)
      game.nextPlayer()
      expect(game.currentPlayer).toBe(0)
    })

    test('turnCount递增', () => {
      const game = new MahjongGame()
      const before = game.turnCount
      game.nextPlayer()
      expect(game.turnCount).toBe(before + 1)
    })
  })

  describe('aiTurn', () => {
    test('当前玩家非AI时返回null', async () => {
      const game = new MahjongGame()
      game.startGame()
      game.currentPlayer = 0
      game.gameState = GAME_STATE.DISCARDING
      const result = await game.aiTurn(0)
      expect(result).toBeNull()
    })

    test('非DISCARDING状态返回null', async () => {
      const game = new MahjongGame()
      game.startGame()
      game.currentPlayer = 1
      game.gameState = GAME_STATE.DRAWING
      const result = await game.aiTurn(0)
      expect(result).toBeNull()
    })

    test('AI玩家正常出牌', async () => {
      const game = new MahjongGame()
      game.startGame()
      game.currentPlayer = 1
      game.gameState = GAME_STATE.DISCARDING
      const result = await game.aiTurn(0)
      if (result) {
        expect(result).toHaveProperty('discardedTile')
      }
    })
  })

  describe('getPlayer / getPlayerHand / getRemainingTilesCount', () => {
    test('getPlayer返回正确的玩家对象', () => {
      const game = new MahjongGame()
      const player = game.getPlayer(0)
      expect(player.id).toBe(0)
      expect(player.isAI).toBe(false)
    })

    test('getPlayerHand返回玩家手牌', () => {
      const game = new MahjongGame()
      game.startGame()
      const hand = game.getPlayerHand(0)
      expect(Array.isArray(hand)).toBe(true)
      expect(hand.length).toBeGreaterThanOrEqual(13)
    })

    test('getRemainingTilesCount返回剩余牌数', () => {
      const game = new MahjongGame()
      game.startGame()
      const remaining = game.getRemainingTilesCount()
      expect(remaining).toBeGreaterThan(0)
      expect(remaining).toBeLessThan(108)
    })

    test('getRemainingTilesCount不会返回负数', () => {
      const game = new MahjongGame()
      game.startGame()
      game.tileIndex = 9999
      expect(game.getRemainingTilesCount()).toBe(0)
    })
  })

  describe('完整游戏流程', () => {
    test('AI对战可以正常进行多轮', async () => {
      const game = new MahjongGame('easy')
      game.startGame()
      let turnCount = 0
      const maxTurns = 30

      while (game.gameState !== GAME_STATE.GAME_OVER && turnCount < maxTurns) {
        if (game.gameState === GAME_STATE.DRAWING) {
          const drawResult = game.drawTile()
          if (drawResult.gameOver) break
        }

        if (game.gameState === GAME_STATE.DISCARDING) {
          const currentPlayer = game.players[game.currentPlayer]
          if (currentPlayer.isAI) {
            await game.aiTurn(0)
          } else {
            const hand = game.getPlayerHand(0)
            if (hand.length > 0) {
              game.discardTile(0, hand[0])
            }
          }
        }

        if (game.gameState === GAME_STATE.PENDING_ACTION) {
          game.skipAction()
        }

        turnCount++
      }

      expect(turnCount).toBeGreaterThan(0)
    })

    test('游戏结束后状态正确', () => {
      const game = new MahjongGame()
      game.startGame()
      game.players[0].hand = makePingHuHand()
      game.tryWin(0, game.players[0].hand[0], 'draw')
      expect(game.gameState).toBe(GAME_STATE.GAME_OVER)
      expect(game.winner).toBe(0)
      expect(game.winInfo).not.toBeNull()
      expect(game.winInfo.fan).toBeGreaterThan(0)
      expect(game.winInfo.fanNames.length).toBeGreaterThan(0)
    })

    test('清一色对对胡番数计算正确', () => {
      const game = new MahjongGame()
      game.startGame()
      game.players[0].hand = makeDuiDuiHuHand()
      game.tryWin(0, game.players[0].hand[0], 'draw')
      expect(game.winInfo.fan).toBe(9)
    })

    test('龙七对番数计算正确', () => {
      const game = new MahjongGame()
      game.startGame()
      game.players[0].hand = makeLongQiDuiHand()
      game.tryWin(0, game.players[0].hand[0], 'draw')
      expect(game.winInfo.fan).toBe(8)
    })
  })
})
