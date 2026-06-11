export const ROLES = {
  WEREWOLF: {
    id: 'werewolf',
    name: '狼人',
    description: '每晚可以杀死一名玩家',
    color: '#e74c3c',
    icon: '🐺'
  },
  SEER: {
    id: 'seer',
    name: '预言家',
    description: '每晚可以查验一名玩家的身份',
    color: '#3498db',
    icon: '🔮'
  },
  WITCH: {
    id: 'witch',
    name: '女巫',
    description: '有一瓶解药和一瓶毒药，每晚各用一次',
    color: '#9b59b6',
    icon: '🧙'
  },
  VILLAGER: {
    id: 'villager',
    name: '平民',
    description: '没有特殊技能，白天投票',
    color: '#95a5a6',
    icon: '👤'
  }
}

export const GAME_PHASE = {
  WAITING: 'waiting',
  NIGHT: 'night',
  WEREWOLF_ACTION: 'werewolf_action',
  SEER_ACTION: 'seer_action',
  WITCH_ACTION: 'witch_action',
  DAY: 'day',
  DISCUSSION: 'discussion',
  VOTING: 'voting',
  GAME_OVER: 'game_over'
}

export function createPlayer(id, name, role, isAI = false) {
  return {
    id,
    name,
    role,
    isAI,
    isAlive: true,
    isWerewolf: role === 'werewolf',
    savedByWitch: false,
    poisonedByWitch: false,
    checkedBySeer: false,
    votedFor: null,
    voteCount: 0
  }
}

export function assignRoles(playerCount = 6) {
  const roles = [
    'werewolf', 'werewolf',
    'seer',
    'witch',
    'villager', 'villager'
  ]
  
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[roles[i], roles[j]] = [roles[j], roles[i]]
  }
  
  return roles
}
