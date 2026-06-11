import { getTileKey, countTiles, getTileTypes } from './tiles.js'

export const FAN_TYPES = {
  PING_HU: { name: '平胡', fan: 1 },
  DUI_DUI_HU: { name: '对对胡', fan: 2 },
  QING_YI_SE: { name: '清一色', fan: 6 },
  QI_DUI: { name: '七对', fan: 4 },
  LONG_QI_DUI: { name: '龙七对', fan: 8 },
  JING_GOU_DIAO: { name: '金钩钓', fan: 4 },
  BAN_BAN_GAO: { name: '板板高', fan: 2 }
}

function canFormMelds(tilesCount) {
  const counts = { ...tilesCount }
  const keys = Object.keys(counts).sort()
  
  function dfs() {
    const remainingKeys = keys.filter(k => counts[k] > 0)
    if (remainingKeys.length === 0) return true
    
    const firstKey = remainingKeys[0]
    
    if (counts[firstKey] >= 3) {
      counts[firstKey] -= 3
      if (dfs()) {
        counts[firstKey] += 3
        return true
      }
      counts[firstKey] += 3
    }
    
    const [type, valueStr] = firstKey.split('_')
    const value = parseInt(valueStr)
    const key2 = `${type}_${value + 1}`
    const key3 = `${type}_${value + 2}`
    
    if (value <= 7 && counts[key2] > 0 && counts[key3] > 0) {
      counts[firstKey]--
      counts[key2]--
      counts[key3]--
      if (dfs()) {
        counts[firstKey]++
        counts[key2]++
        counts[key3]++
        return true
      }
      counts[firstKey]++
      counts[key2]++
      counts[key3]++
    }
    
    return false
  }
  
  return dfs()
}

export function checkQiDui(tiles) {
  if (tiles.length !== 14) return false
  
  const counts = countTiles(tiles)
  const values = Object.values(counts)
  
  let pairCount = 0
  let hasFour = false
  
  for (const count of values) {
    if (count === 2) pairCount++
    else if (count === 4) {
      pairCount += 2
      hasFour = true
    }
    else if (count % 2 !== 0) return false
  }
  
  if (pairCount === 7) {
    return hasFour ? 'longQiDui' : 'qiDui'
  }
  
  return false
}

export function checkDuiDuiHu(tiles) {
  if (tiles.length !== 14) return false
  
  const counts = countTiles(tiles)
  const values = Object.values(counts)
  
  let tripletCount = 0
  let pairCount = 0
  
  for (const count of values) {
    if (count === 3) tripletCount++
    else if (count === 2) pairCount++
    else return false
  }
  
  return tripletCount === 4 && pairCount === 1
}

export function canHu(tiles, lastTile = null) {
  const allTiles = lastTile ? [...tiles, lastTile] : [...tiles]
  
  if (allTiles.length !== 14) return { canHu: false }
  
  const qiDuiResult = checkQiDui(allTiles)
  if (qiDuiResult) {
    return {
      canHu: true,
      fanTypes: [qiDuiResult === 'longQiDui' ? 'longQiDui' : 'qiDui']
    }
  }
  
  const counts = countTiles(allTiles)
  const keys = Object.keys(counts)
  
  for (const key of keys) {
    if (counts[key] >= 2) {
      counts[key] -= 2
      if (canFormMelds(counts)) {
        counts[key] += 2
        
        const fanTypes = ['pingHu']
        const types = getTileTypes(allTiles)
        if (types.size === 1) {
          fanTypes.push('qingYiSe')
        }
        if (checkDuiDuiHu(allTiles)) {
          fanTypes.push('duiDuiHu')
        }
        
        return { canHu: true, fanTypes }
      }
      counts[key] += 2
    }
  }
  
  return { canHu: false }
}

export function calculateFan(fanTypes) {
  let totalFan = 0
  for (const type of fanTypes) {
    switch (type) {
      case 'pingHu':
        totalFan += 1
        break
      case 'duiDuiHu':
        totalFan += 2
        break
      case 'qingYiSe':
        totalFan += 6
        break
      case 'qiDui':
        totalFan += 4
        break
      case 'longQiDui':
        totalFan += 8
        break
      default:
        totalFan += 1
    }
  }
  return totalFan
}

export function getFanNames(fanTypes) {
  const names = []
  for (const type of fanTypes) {
    switch (type) {
      case 'pingHu': names.push('平胡'); break
      case 'duiDuiHu': names.push('对对胡'); break
      case 'qingYiSe': names.push('清一色'); break
      case 'qiDui': names.push('七对'); break
      case 'longQiDui': names.push('龙七对'); break
      default: names.push(type)
    }
  }
  return names
}
