import { assignRoles, createPlayer, GAME_PHASE } from './roles.js'

export class WerewolfGame {
  constructor(difficulty = 'medium') {
    this.difficulty = difficulty
    this.playerNames = ['玩家', '玩家2', '玩家3', '玩家4', '玩家5', '玩家6']
    this.aiNames = ['小明', '小红', '小刚', '小芳', '小华']
    this.reset()
  }

  reset() {
    const roles = assignRoles(6)
    const aiNames = [...this.aiNames].sort(() => Math.random() - 0.5)
    
    this.players = []
    
    this.players.push(createPlayer(0, '玩家', roles[0], false))
    
    for (let i = 1; i < 6; i++) {
      this.players.push(createPlayer(i, aiNames[i - 1] || `AI${i}`, roles[i], true))
    }
    
    this.phase = GAME_PHASE.WAITING
    this.day = 0
    this.nightKillTarget = null
    this.witchSaved = false
    this.witchPoisoned = null
    this.seerChecked = null
    this.seerResult = null
    this.deathAnnounced = []
    this.discussionMessages = []
    this.votes = {}
    this.winner = null
    this.currentAction = null
    this.actionLog = []
  }

  startGame() {
    this.reset()
    this.phase = GAME_PHASE.NIGHT
    this.day = 1
    this.startNight()
  }

  startNight() {
    this.phase = GAME_PHASE.NIGHT
    this.nightKillTarget = null
    this.witchSaved = false
    this.witchPoisoned = null
    this.seerChecked = null
    this.seerResult = null
    
    this.actionLog.push({
      day: this.day,
      type: 'night_start',
      message: `第${this.day}天夜晚降临...`
    })
    
    this.phase = GAME_PHASE.WEREWOLF_ACTION
    
    const werewolves = this.players.filter(p => p.isWerewolf && p.isAlive)
    if (werewolves.length > 0) {
      const aiWolves = werewolves.filter(w => w.isAI)
      if (aiWolves.length > 0) {
        this.nightKillTarget = this.aiWerewolfChoose()
        this.actionLog.push({
          type: 'werewolf_kill',
          message: '狼人选择了目标'
        })
      }
    }
    
    return { phase: this.phase, currentAction: 'werewolf' }
  }

  aiWerewolfChoose() {
    const alivePlayers = this.players.filter(p => p.isAlive && !p.isWerewolf)
    if (alivePlayers.length === 0) return null
    
    if (this.difficulty === 'easy') {
      return alivePlayers[Math.floor(Math.random() * alivePlayers.length)]
    }
    
    if (this.difficulty === 'medium') {
      const candidates = alivePlayers.filter(p => p.role !== 'seer')
      if (candidates.length > 0) {
        return candidates[Math.floor(Math.random() * candidates.length)]
      }
      return alivePlayers[Math.floor(Math.random() * alivePlayers.length)]
    }
    
    if (this.difficulty === 'hard') {
      const seer = alivePlayers.find(p => p.role === 'seer')
      if (seer && this.day >= 2) {
        return seer
      }
      const witch = alivePlayers.find(p => p.role === 'witch')
      if (witch && this.day >= 3) {
        return witch
      }
      return alivePlayers[Math.floor(Math.random() * alivePlayers.length)]
    }
    
    return alivePlayers[Math.floor(Math.random() * alivePlayers.length)]
  }

  nextPhase() {
    switch (this.phase) {
      case GAME_PHASE.WEREWOLF_ACTION:
        this.phase = GAME_PHASE.SEER_ACTION
        
        const seer = this.players.find(p => p.role === 'seer' && p.isAlive)
        if (seer) {
          if (seer.isAI) {
            this.seerChecked = this.aiSeerCheck()
            if (this.seerChecked) {
              this.seerResult = this.seerChecked.isWerewolf
              this.actionLog.push({
                type: 'seer_check',
                message: '预言家查验了一名玩家'
              })
            }
          }
        }
        break
        
      case GAME_PHASE.SEER_ACTION:
        this.phase = GAME_PHASE.WITCH_ACTION
        
        const witch = this.players.find(p => p.role === 'witch' && p.isAlive)
        if (witch) {
          if (witch.isAI) {
            const result = this.aiWitchAction()
            if (result.save && !witch.savedByWitch) {
              this.witchSaved = true
              this.actionLog.push({
                type: 'witch_save',
                message: '女巫使用了解药'
              })
            }
            if (result.poison && !witch.poisonedByWitch) {
              this.witchPoisoned = result.poison
              this.actionLog.push({
                type: 'witch_poison',
                message: '女巫使用了毒药'
              })
            }
          }
        }
        break
        
      case GAME_PHASE.WITCH_ACTION:
        this.processNightDeaths()
        this.phase = GAME_PHASE.DAY
        break
        
      case GAME_PHASE.DAY:
        this.phase = GAME_PHASE.DISCUSSION
        this.generateDiscussion()
        break
        
      case GAME_PHASE.DISCUSSION:
        this.phase = GAME_PHASE.VOTING
        this.resetVotes()
        break
        
      case GAME_PHASE.VOTING:
        this.processVoting()
        break
    }
    
    this.checkGameOver()
    
    return { phase: this.phase }
  }

  aiSeerCheck() {
    const seer = this.players.find(p => p.role === 'seer' && p.isAlive)
    const unknownPlayers = this.players.filter(p => 
      p.isAlive && p.id !== seer.id && !p.checkedBySeer
    )
    
    if (unknownPlayers.length === 0) return null
    
    if (this.difficulty === 'hard') {
      const werewolves = unknownPlayers.filter(p => p.isWerewolf)
      if (werewolves.length > 0) {
        const target = werewolves[0]
        target.checkedBySeer = true
        return target
      }
    }
    
    const target = unknownPlayers[Math.floor(Math.random() * unknownPlayers.length)]
    target.checkedBySeer = true
    return target
  }

  aiWitchAction() {
    const witch = this.players.find(p => p.role === 'witch' && p.isAlive)
    let save = false
    let poison = null
    
    if (this.nightKillTarget && !witch.savedByWitch) {
      if (this.difficulty === 'easy') {
        save = Math.random() < 0.3
      } else if (this.difficulty === 'medium') {
        if (this.day === 1) {
          save = Math.random() < 0.7
        } else {
          save = Math.random() < 0.4
        }
      } else {
        if (this.nightKillTarget.id === witch.id) {
          save = true
        } else if (this.day === 1) {
          save = Math.random() < 0.5
        }
      }
    }
    
    if (!witch.poisonedByWitch && this.day >= 2) {
      if (this.difficulty === 'hard') {
        const suspected = this.players.find(p => 
          p.isAlive && p.isWerewolf && p.checkedBySeer
        )
        if (suspected) {
          poison = suspected
        }
      } else if (this.difficulty === 'medium' && Math.random() < 0.2) {
        const alivePlayers = this.players.filter(p => p.isAlive && p.id !== witch.id)
        poison = alivePlayers[Math.floor(Math.random() * alivePlayers.length)]
      }
    }
    
    return { save, poison }
  }

  processNightDeaths() {
    this.deathAnnounced = []
    
    if (this.nightKillTarget && !this.witchSaved) {
      const target = this.players.find(p => p.id === this.nightKillTarget.id)
      if (target) {
        target.isAlive = false
        this.deathAnnounced.push(target)
        this.actionLog.push({
          type: 'death',
          message: `${target.name} 被狼人杀死了`
        })
      }
    }
    
    if (this.witchPoisoned) {
      const target = this.players.find(p => p.id === this.witchPoisoned.id)
      if (target) {
        target.isAlive = false
        this.deathAnnounced.push(target)
        this.actionLog.push({
          type: 'death',
          message: `${target.name} 被毒死了`
        })
      }
    }
    
    const witch = this.players.find(p => p.role === 'witch')
    if (witch) {
      if (this.witchSaved) witch.savedByWitch = true
      if (this.witchPoisoned) witch.poisonedByWitch = true
    }
  }

  generateDiscussion() {
    this.discussionMessages = []
    
    const alivePlayers = this.players.filter(p => p.isAlive)
    
    for (const player of alivePlayers) {
      if (player.isAI) {
        const message = this.generateAISpeech(player)
        this.discussionMessages.push({
          player: player.name,
          role: player.role,
          isAI: true,
          message,
          isWerewolf: player.isWerewolf
        })
      }
    }
  }

  generateAISpeech(player) {
    const speeches = {
      werewolf: [
        '我是好人，我觉得可以先听听大家怎么说。',
        '我认为XX很可疑，他的发言有点问题。',
        '我是平民，大家要相信我。',
        '这局我想听听预言家怎么说。',
        '我觉得我们应该谨慎投票，不要投错好人。'
      ],
      seer: [
        '我是预言家，我查验了XX，他是好人/狼人。',
        '大家好，我是预言家，今晚我会查验关键人物。',
        '我有重要信息要分享。',
        '相信我，我能带领好人走向胜利。'
      ],
      witch: [
        '我是女巫，我有解药和毒药。',
        '我会根据情况使用我的能力。',
        '大家别乱，我有信息。',
        '我是平民，先听听大家的。'
      ],
      villager: [
        '我是平民，没有什么信息。',
        '我觉得应该跟着预言家走。',
        '大家别吵，好好分析。',
        '我是好人，大家可以观察我的发言。',
        '我觉得我们应该谨慎行事。'
      ]
    }
    
    const roleSpeeches = speeches[player.role] || speeches.villager
    return roleSpeeches[Math.floor(Math.random() * roleSpeeches.length)]
  }

  resetVotes() {
    this.votes = {}
    for (const player of this.players) {
      player.votedFor = null
      player.voteCount = 0
    }
  }

  processVoting() {
    const alivePlayers = this.players.filter(p => p.isAlive)
    
    for (const player of alivePlayers) {
      if (player.isAI) {
        const voteTarget = this.aiVote(player)
        if (voteTarget) {
          player.votedFor = voteTarget.id
          this.votes[player.id] = voteTarget.id
        }
      }
    }
    
    for (const voterId in this.votes) {
      const targetId = this.votes[voterId]
      const target = this.players.find(p => p.id === targetId)
      if (target) {
        target.voteCount++
      }
    }
    
    let maxVotes = 0
    let votedOut = null
    let tie = false
    
    for (const player of alivePlayers) {
      if (player.voteCount > maxVotes) {
        maxVotes = player.voteCount
        votedOut = player
        tie = false
      } else if (player.voteCount === maxVotes && maxVotes > 0) {
        tie = true
      }
    }
    
    if (!tie && votedOut && maxVotes > 0) {
      votedOut.isAlive = false
      this.actionLog.push({
        type: 'vote_out',
        message: `${votedOut.name} 被投票出局了，他的身份是${this.getRoleName(votedOut.role)}`
      })
    } else {
      this.actionLog.push({
        type: 'vote_tie',
        message: '平票，无人出局'
      })
    }
    
    return { votedOut, tie, maxVotes }
  }

  aiVote(player) {
    const alivePlayers = this.players.filter(p => p.isAlive && p.id !== player.id)
    
    if (alivePlayers.length === 0) return null
    
    if (this.difficulty === 'easy') {
      return alivePlayers[Math.floor(Math.random() * alivePlayers.length)]
    }
    
    if (player.isWerewolf) {
      if (this.difficulty === 'hard') {
        const seer = alivePlayers.find(p => p.role === 'seer')
        if (seer) return seer
        
        const witch = alivePlayers.find(p => p.role === 'witch')
        if (witch) return witch
      }
      
      const villagers = alivePlayers.filter(p => !p.isWerewolf)
      if (villagers.length > 0) {
        return villagers[Math.floor(Math.random() * villagers.length)]
      }
    }
    
    if (player.role === 'seer') {
      const knownWolf = alivePlayers.find(p => p.checkedBySeer && p.isWerewolf)
      if (knownWolf) return knownWolf
    }
    
    const suspected = alivePlayers.filter(p => !p.checkedBySeer)
    if (suspected.length > 0) {
      return suspected[Math.floor(Math.random() * suspected.length)]
    }
    
    return alivePlayers[Math.floor(Math.random() * alivePlayers.length)]
  }

  checkGameOver() {
    const aliveWerewolves = this.players.filter(p => p.isAlive && p.isWerewolf)
    const aliveVillagers = this.players.filter(p => p.isAlive && !p.isWerewolf)
    
    if (aliveWerewolves.length === 0) {
      this.phase = GAME_PHASE.GAME_OVER
      this.winner = 'villager'
      return true
    }
    
    if (aliveWerewolves.length >= aliveVillagers.length) {
      this.phase = GAME_PHASE.GAME_OVER
      this.winner = 'werewolf'
      return true
    }
    
    return false
  }

  playerVote(targetId) {
    if (this.phase !== GAME_PHASE.VOTING) return false
    
    const player = this.players[0]
    if (!player.isAlive) return false
    
    const target = this.players.find(p => p.id === targetId)
    if (!target || !target.isAlive) return false
    
    player.votedFor = targetId
    this.votes[0] = targetId
    
    this.processVoting()
    this.checkGameOver()
    
    if (this.phase !== GAME_PHASE.GAME_OVER) {
      this.day++
      this.startNight()
    }
    
    return true
  }

  playerWerewolfAction(targetId) {
    if (this.phase !== GAME_PHASE.WEREWOLF_ACTION) return false
    
    const player = this.players[0]
    if (!player.isWerewolf || !player.isAlive) return false
    
    const target = this.players.find(p => p.id === targetId)
    if (!target || !target.isAlive || target.isWerewolf) return false
    
    this.nightKillTarget = target
    return true
  }

  playerSeerAction(targetId) {
    if (this.phase !== GAME_PHASE.SEER_ACTION) return false
    
    const player = this.players[0]
    if (player.role !== 'seer' || !player.isAlive) return false
    
    const target = this.players.find(p => p.id === targetId)
    if (!target || !target.isAlive || target.id === player.id) return false
    
    this.seerChecked = target
    this.seerResult = target.isWerewolf
    target.checkedBySeer = true
    
    return true
  }

  playerWitchAction(save, poisonId = null) {
    if (this.phase !== GAME_PHASE.WITCH_ACTION) return false
    
    const player = this.players[0]
    if (player.role !== 'witch' || !player.isAlive) return false
    
    if (save && !player.savedByWitch) {
      this.witchSaved = true
    }
    
    if (poisonId && !player.poisonedByWitch) {
      const target = this.players.find(p => p.id === poisonId)
      if (target && target.isAlive) {
        this.witchPoisoned = target
      }
    }
    
    return true
  }

  nextDay() {
    if (this.phase === GAME_PHASE.DAY) {
      this.nextPhase()
    }
  }

  startDiscussion() {
    if (this.phase === GAME_PHASE.DAY) {
      this.phase = GAME_PHASE.DISCUSSION
      this.generateDiscussion()
    }
  }

  getRoleName(roleId) {
    const names = {
      werewolf: '狼人',
      seer: '预言家',
      witch: '女巫',
      villager: '平民'
    }
    return names[roleId] || roleId
  }

  getPlayer(playerId) {
    return this.players[playerId]
  }

  isPlayerWerewolf() {
    return this.players[0].isWerewolf
  }
}
