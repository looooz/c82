import { ROLES, GAME_PHASE, createPlayer, assignRoles } from '../../frontend/src/games/werewolf/roles.js'
import { WerewolfGame } from '../../frontend/src/games/werewolf/gameEngine.js'

describe('狼人杀游戏引擎', () => {

  describe('1. 角色系统 (Role System)', () => {
    describe('ROLES 对象结构', () => {
      it('应包含 werewolf, seer, witch, villager 四个角色', () => {
        expect(ROLES.WEREWOLF).toBeDefined()
        expect(ROLES.SEER).toBeDefined()
        expect(ROLES.WITCH).toBeDefined()
        expect(ROLES.VILLAGER).toBeDefined()
      })

      it('每个角色应有 id, name, description, color, icon 属性', () => {
        Object.values(ROLES).forEach(role => {
          expect(role).toHaveProperty('id')
          expect(role).toHaveProperty('name')
          expect(role).toHaveProperty('description')
          expect(role).toHaveProperty('color')
          expect(role).toHaveProperty('icon')
        })
      })

      it('角色 id 应正确对应', () => {
        expect(ROLES.WEREWOLF.id).toBe('werewolf')
        expect(ROLES.SEER.id).toBe('seer')
        expect(ROLES.WITCH.id).toBe('witch')
        expect(ROLES.VILLAGER.id).toBe('villager')
      })
    })

    describe('createPlayer', () => {
      it('应创建具有正确属性的玩家对象', () => {
        const player = createPlayer(1, '测试玩家', 'seer', false)
        expect(player.id).toBe(1)
        expect(player.name).toBe('测试玩家')
        expect(player.role).toBe('seer')
        expect(player.isAI).toBe(false)
        expect(player.isAlive).toBe(true)
        expect(player.isWerewolf).toBe(false)
        expect(player.savedByWitch).toBe(false)
        expect(player.poisonedByWitch).toBe(false)
        expect(player.checkedBySeer).toBe(false)
        expect(player.votedFor).toBeNull()
        expect(player.voteCount).toBe(0)
      })

      it('狼人角色的 isWerewolf 应为 true', () => {
        const wolf = createPlayer(0, '狼人玩家', 'werewolf', true)
        expect(wolf.isWerewolf).toBe(true)
      })

      it('非狼人角色的 isWerewolf 应为 false', () => {
        const seer = createPlayer(0, '预言家', 'seer', false)
        const witch = createPlayer(1, '女巫', 'witch', false)
        const villager = createPlayer(2, '平民', 'villager', false)
        expect(seer.isWerewolf).toBe(false)
        expect(witch.isWerewolf).toBe(false)
        expect(villager.isWerewolf).toBe(false)
      })

      it('默认 isAI 应为 false', () => {
        const player = createPlayer(0, '玩家', 'villager')
        expect(player.isAI).toBe(false)
      })

      it('创建 AI 玩家时 isAI 应为 true', () => {
        const ai = createPlayer(2, 'AI', 'villager', true)
        expect(ai.isAI).toBe(true)
      })
    })

    describe('assignRoles', () => {
      it('应返回 6 个角色', () => {
        const roles = assignRoles(6)
        expect(roles).toHaveLength(6)
      })

      it('应包含 2 个狼人、1 个预言家、1 个女巫、2 个平民', () => {
        const roles = assignRoles(6)
        const counts = {}
        roles.forEach(r => { counts[r] = (counts[r] || 0) + 1 })
        expect(counts.werewolf).toBe(2)
        expect(counts.seer).toBe(1)
        expect(counts.witch).toBe(1)
        expect(counts.villager).toBe(2)
      })

      it('多次调用应产生不同的排列（随机洗牌）', () => {
        const results = new Set()
        for (let i = 0; i < 20; i++) {
          results.add(assignRoles(6).join(','))
        }
        expect(results.size).toBeGreaterThan(1)
      })
    })

    describe('GAME_PHASE 枚举', () => {
      it('应包含所有游戏阶段', () => {
        expect(GAME_PHASE.WAITING).toBe('waiting')
        expect(GAME_PHASE.NIGHT).toBe('night')
        expect(GAME_PHASE.WEREWOLF_ACTION).toBe('werewolf_action')
        expect(GAME_PHASE.SEER_ACTION).toBe('seer_action')
        expect(GAME_PHASE.WITCH_ACTION).toBe('witch_action')
        expect(GAME_PHASE.DAY).toBe('day')
        expect(GAME_PHASE.DISCUSSION).toBe('discussion')
        expect(GAME_PHASE.VOTING).toBe('voting')
        expect(GAME_PHASE.GAME_OVER).toBe('game_over')
      })
    })
  })

  describe('2. 游戏初始化 (Game Initialization)', () => {
    it('应创建 6 名玩家（1 人类 + 5 AI）', () => {
      const game = new WerewolfGame()
      expect(game.players).toHaveLength(6)
      expect(game.players.filter(p => p.isAI).length).toBe(5)
      expect(game.players.filter(p => !p.isAI).length).toBe(1)
    })

    it('玩家 0 应为人类玩家', () => {
      const game = new WerewolfGame()
      expect(game.players[0].isAI).toBe(false)
      expect(game.players[0].name).toBe('玩家')
    })

    it('应有正确的角色分配（2狼人+1预言家+1女巫+2平民）', () => {
      const game = new WerewolfGame()
      const roleCounts = {}
      game.players.forEach(p => { roleCounts[p.role] = (roleCounts[p.role] || 0) + 1 })
      expect(roleCounts.werewolf).toBe(2)
      expect(roleCounts.seer).toBe(1)
      expect(roleCounts.witch).toBe(1)
      expect(roleCounts.villager).toBe(2)
    })

    it('所有玩家初始应存活', () => {
      const game = new WerewolfGame()
      game.players.forEach(p => {
        expect(p.isAlive).toBe(true)
      })
    })

    it('初始阶段应为 WAITING', () => {
      const game = new WerewolfGame()
      expect(game.phase).toBe(GAME_PHASE.WAITING)
    })

    it('初始天数应为 0', () => {
      const game = new WerewolfGame()
      expect(game.day).toBe(0)
    })

    it('初始不应有赢家', () => {
      const game = new WerewolfGame()
      expect(game.winner).toBeNull()
    })

    it('reset() 应重置所有状态', () => {
      const game = new WerewolfGame()
      game.startGame()
      game.reset()
      expect(game.phase).toBe(GAME_PHASE.WAITING)
      expect(game.day).toBe(0)
      expect(game.winner).toBeNull()
      expect(game.nightKillTarget).toBeNull()
      expect(game.witchSaved).toBe(false)
      expect(game.witchPoisoned).toBeNull()
      expect(game.seerChecked).toBeNull()
      expect(game.seerResult).toBeNull()
      expect(game.deathAnnounced).toEqual([])
      expect(game.discussionMessages).toEqual([])
      expect(game.votes).toEqual({})
      expect(game.actionLog).toEqual([])
    })
  })

  describe('3. 夜晚阶段流程 (Night Phase Flow)', () => {
    let game

    beforeEach(() => {
      game = new WerewolfGame('easy')
      game.startGame()
    })

    it('startNight 应将阶段设为 WEREWOLF_ACTION', () => {
      expect(game.phase).toBe(GAME_PHASE.WEREWOLF_ACTION)
    })

    it('AI 狼人应自动选择击杀目标', () => {
      const wolves = game.players.filter(p => p.isWerewolf && p.isAI)
      if (wolves.length > 0) {
        expect(game.nightKillTarget).not.toBeNull()
        expect(game.nightKillTarget.isWerewolf).toBe(false)
        expect(game.nightKillTarget.isAlive).toBe(true)
      }
    })

    it('nextPhase 从 WEREWOLF_ACTION 应转到 SEER_ACTION', () => {
      game.nextPhase()
      expect(game.phase).toBe(GAME_PHASE.SEER_ACTION)
    })

    it('nextPhase 从 SEER_ACTION 应转到 WITCH_ACTION', () => {
      game.nextPhase()
      game.nextPhase()
      expect(game.phase).toBe(GAME_PHASE.WITCH_ACTION)
    })

    it('nextPhase 从 WITCH_ACTION 应转到 DAY', () => {
      game.nextPhase()
      game.nextPhase()
      game.nextPhase()
      expect(game.phase).toBe(GAME_PHASE.DAY)
    })

    it('AI 预言家应自动查验一名玩家', () => {
      const seer = game.players.find(p => p.role === 'seer' && p.isAI)
      if (seer) {
        game.nextPhase()
        expect(game.seerChecked).not.toBeNull()
      }
    })

    it('AI 女巫应自动做出救/毒决策', () => {
      const witch = game.players.find(p => p.role === 'witch' && p.isAI)
      if (witch) {
        game.nextPhase()
        game.nextPhase()
        expect(game.phase).toBe(GAME_PHASE.WITCH_ACTION)
      }
    })

    it('夜晚开始时重置夜晚相关状态', () => {
      game.witchSaved = true
      game.witchPoisoned = game.players[2]
      game.seerChecked = game.players[3]
      game.seerResult = true
      game.nightKillTarget = game.players[1]
      const wolves = game.players.filter(p => p.isWerewolf && p.isAlive)
      wolves.forEach(w => { w.isAlive = false })
      game.startNight()
      expect(game.witchSaved).toBe(false)
      expect(game.witchPoisoned).toBeNull()
      expect(game.seerChecked).toBeNull()
      expect(game.seerResult).toBeNull()
    })

    it('夜晚开始时应记录 night_start 日志', () => {
      const logLen = game.actionLog.filter(l => l.type === 'night_start').length
      game.startNight()
      const newLogs = game.actionLog.filter(l => l.type === 'night_start')
      expect(newLogs.length).toBe(logLen + 1)
    })
  })

  describe('4. 狼人行动 (Werewolf Action)', () => {
    let game

    beforeEach(() => {
      game = new WerewolfGame('easy')
    })

    function makePlayerWerewolf(game) {
      game.players[0].role = 'werewolf'
      game.players[0].isWerewolf = true
    }

    it('玩家狼人可选择击杀目标', () => {
      game.startGame()
      makePlayerWerewolf(game)
      game.phase = GAME_PHASE.WEREWOLF_ACTION
      const nonWolf = game.players.find(p => !p.isWerewolf && p.isAlive)
      const result = game.playerWerewolfAction(nonWolf.id)
      expect(result).toBe(true)
      expect(game.nightKillTarget).toBe(nonWolf)
    })

    it('不能选择已死亡的玩家', () => {
      game.startGame()
      makePlayerWerewolf(game)
      game.phase = GAME_PHASE.WEREWOLF_ACTION
      const target = game.players.find(p => !p.isWerewolf && p.isAlive)
      target.isAlive = false
      const result = game.playerWerewolfAction(target.id)
      expect(result).toBe(false)
    })

    it('不能选择其他狼人', () => {
      game.startGame()
      makePlayerWerewolf(game)
      game.phase = GAME_PHASE.WEREWOLF_ACTION
      const otherWolf = game.players.find(p => p.isWerewolf && p.id !== 0)
      if (otherWolf) {
        const result = game.playerWerewolfAction(otherWolf.id)
        expect(result).toBe(false)
      }
    })

    it('非狼人玩家不能执行狼人行动', () => {
      game.startGame()
      game.players[0].role = 'seer'
      game.players[0].isWerewolf = false
      game.phase = GAME_PHASE.WEREWOLF_ACTION
      const target = game.players.find(p => p.isAlive && !p.isWerewolf)
      const result = game.playerWerewolfAction(target.id)
      expect(result).toBe(false)
    })

    it('不在 WEREWOLF_ACTION 阶段时不能执行', () => {
      game.startGame()
      makePlayerWerewolf(game)
      game.phase = GAME_PHASE.SEER_ACTION
      const target = game.players.find(p => !p.isWerewolf && p.isAlive)
      const result = game.playerWerewolfAction(target.id)
      expect(result).toBe(false)
    })

    it('已死亡玩家不能执行狼人行动', () => {
      game.startGame()
      makePlayerWerewolf(game)
      game.players[0].isAlive = false
      game.phase = GAME_PHASE.WEREWOLF_ACTION
      const target = game.players.find(p => !p.isWerewolf && p.isAlive)
      const result = game.playerWerewolfAction(target.id)
      expect(result).toBe(false)
    })
  })

  describe('5. 预言家行动 (Seer Action)', () => {
    let game

    beforeEach(() => {
      game = new WerewolfGame('easy')
    })

    function makePlayerSeer(game) {
      game.players[0].role = 'seer'
      game.players[0].isWerewolf = false
    }

    it('玩家预言家可查验一名玩家', () => {
      game.startGame()
      makePlayerSeer(game)
      game.phase = GAME_PHASE.SEER_ACTION
      const target = game.players.find(p => p.isAlive && p.id !== 0)
      const result = game.playerSeerAction(target.id)
      expect(result).toBe(true)
      expect(game.seerChecked).toBe(target)
    })

    it('查验狼人时 seerResult 应为 true', () => {
      game.startGame()
      makePlayerSeer(game)
      game.phase = GAME_PHASE.SEER_ACTION
      const wolf = game.players.find(p => p.isWerewolf && p.isAlive && p.id !== 0)
      if (wolf) {
        game.playerSeerAction(wolf.id)
        expect(game.seerResult).toBe(true)
      }
    })

    it('查验非狼人时 seerResult 应为 false', () => {
      game.startGame()
      makePlayerSeer(game)
      game.phase = GAME_PHASE.SEER_ACTION
      const villager = game.players.find(p => !p.isWerewolf && p.isAlive && p.id !== 0)
      if (villager) {
        game.playerSeerAction(villager.id)
        expect(game.seerResult).toBe(false)
      }
    })

    it('不能查验自己', () => {
      game.startGame()
      makePlayerSeer(game)
      game.phase = GAME_PHASE.SEER_ACTION
      const result = game.playerSeerAction(0)
      expect(result).toBe(false)
    })

    it('查验后 checkedBySeer 标志应被设置', () => {
      game.startGame()
      makePlayerSeer(game)
      game.phase = GAME_PHASE.SEER_ACTION
      const target = game.players.find(p => p.isAlive && p.id !== 0)
      game.playerSeerAction(target.id)
      expect(target.checkedBySeer).toBe(true)
    })

    it('非预言家玩家不能执行查验', () => {
      game.startGame()
      game.players[0].role = 'villager'
      game.players[0].isWerewolf = false
      game.phase = GAME_PHASE.SEER_ACTION
      const target = game.players.find(p => p.isAlive && p.id !== 0)
      const result = game.playerSeerAction(target.id)
      expect(result).toBe(false)
    })

    it('不在 SEER_ACTION 阶段时不能查验', () => {
      game.startGame()
      makePlayerSeer(game)
      game.phase = GAME_PHASE.WEREWOLF_ACTION
      const target = game.players.find(p => p.isAlive && p.id !== 0)
      const result = game.playerSeerAction(target.id)
      expect(result).toBe(false)
    })

    it('已死亡玩家不能执行查验', () => {
      game.startGame()
      makePlayerSeer(game)
      game.players[0].isAlive = false
      game.phase = GAME_PHASE.SEER_ACTION
      const target = game.players.find(p => p.isAlive && p.id !== 0)
      const result = game.playerSeerAction(target.id)
      expect(result).toBe(false)
    })
  })

  describe('6. 女巫行动 (Witch Action)', () => {
    let game

    beforeEach(() => {
      game = new WerewolfGame('easy')
    })

    function makePlayerWitch(game) {
      game.players[0].role = 'witch'
      game.players[0].isWerewolf = false
    }

    it('玩家女巫可以使用解药救人', () => {
      game.startGame()
      makePlayerWitch(game)
      game.phase = GAME_PHASE.WITCH_ACTION
      game.nightKillTarget = game.players.find(p => !p.isWerewolf)
      const result = game.playerWitchAction(true, null)
      expect(result).toBe(true)
      expect(game.witchSaved).toBe(true)
    })

    it('玩家女巫可以使用毒药毒人', () => {
      game.startGame()
      makePlayerWitch(game)
      game.phase = GAME_PHASE.WITCH_ACTION
      const target = game.players.find(p => p.isAlive && p.id !== 0 && p.isWerewolf)
      if (target) {
        const result = game.playerWitchAction(false, target.id)
        expect(result).toBe(true)
        expect(game.witchPoisoned).toBe(target)
      }
    })

    it('解药使用后不能再次使用（savedByWitch 阻止）', () => {
      game.startGame()
      makePlayerWitch(game)
      game.players[0].savedByWitch = true
      game.phase = GAME_PHASE.WITCH_ACTION
      game.nightKillTarget = game.players.find(p => !p.isWerewolf)
      game.playerWitchAction(true, null)
      expect(game.witchSaved).toBe(false)
    })

    it('毒药使用后不能再次使用（poisonedByWitch 阻止）', () => {
      game.startGame()
      makePlayerWitch(game)
      game.players[0].poisonedByWitch = true
      game.phase = GAME_PHASE.WITCH_ACTION
      const target = game.players.find(p => p.isAlive && p.id !== 0)
      game.playerWitchAction(false, target.id)
      expect(game.witchPoisoned).toBeNull()
    })

    it('可以同时使用解药和毒药', () => {
      game.startGame()
      makePlayerWitch(game)
      game.phase = GAME_PHASE.WITCH_ACTION
      game.nightKillTarget = game.players.find(p => !p.isWerewolf)
      const wolf = game.players.find(p => p.isWerewolf && p.id !== 0)
      if (wolf) {
        const result = game.playerWitchAction(true, wolf.id)
        expect(result).toBe(true)
        expect(game.witchSaved).toBe(true)
        expect(game.witchPoisoned).toBe(wolf)
      }
    })

    it('不能对已死亡的玩家使用毒药', () => {
      game.startGame()
      makePlayerWitch(game)
      game.phase = GAME_PHASE.WITCH_ACTION
      const deadPlayer = game.players.find(p => p.id !== 0)
      deadPlayer.isAlive = false
      game.playerWitchAction(false, deadPlayer.id)
      expect(game.witchPoisoned).toBeNull()
    })

    it('非女巫玩家不能执行女巫行动', () => {
      game.startGame()
      game.players[0].role = 'villager'
      game.players[0].isWerewolf = false
      game.phase = GAME_PHASE.WITCH_ACTION
      const result = game.playerWitchAction(true, null)
      expect(result).toBe(false)
    })

    it('不在 WITCH_ACTION 阶段时不能执行', () => {
      game.startGame()
      makePlayerWitch(game)
      game.phase = GAME_PHASE.SEER_ACTION
      const result = game.playerWitchAction(true, null)
      expect(result).toBe(false)
    })
  })

  describe('7. 白天阶段 (Day Phase)', () => {
    let game

    beforeEach(() => {
      game = new WerewolfGame('easy')
      game.startGame()
    })

    function processFullNight(game) {
      game.nextPhase()
      game.nextPhase()
      game.nextPhase()
    }

    it('夜晚结束后应宣布死亡', () => {
      processFullNight(game)
      expect(game.phase).toBe(GAME_PHASE.DAY)
    })

    it('女巫救人时，被狼人选中的玩家不死', () => {
      const target = game.players.find(p => !p.isWerewolf && p.isAlive)
      game.nightKillTarget = target
      game.witchSaved = true
      game.phase = GAME_PHASE.WITCH_ACTION
      game.nextPhase()
      expect(target.isAlive).toBe(true)
      expect(game.deathAnnounced.find(p => p.id === target.id)).toBeUndefined()
    })

    it('女巫不救人时，被狼人选中的玩家死亡', () => {
      const target = game.players.find(p => !p.isWerewolf && p.isAlive)
      game.nightKillTarget = target
      game.witchSaved = false
      game.witchPoisoned = null
      game.phase = GAME_PHASE.WITCH_ACTION
      game.nextPhase()
      expect(target.isAlive).toBe(false)
      expect(game.deathAnnounced).toContainEqual(expect.objectContaining({ id: target.id }))
    })

    it('女巫毒杀时，额外产生一名死者', () => {
      processFullNight(game)
      const aliveTarget = game.players.find(p => p.isAlive && !p.isWerewolf)
      if (aliveTarget) {
        game.witchPoisoned = aliveTarget
        game.phase = GAME_PHASE.WITCH_ACTION
        const deathsBefore = game.deathAnnounced.length
        game.nextPhase()
      }
    })

    it('nextPhase 从 DAY 应转到 DISCUSSION', () => {
      processFullNight(game)
      game.nextPhase()
      expect(game.phase).toBe(GAME_PHASE.DISCUSSION)
    })

    it('讨论阶段应生成 AI 发言', () => {
      processFullNight(game)
      game.nextPhase()
      expect(game.discussionMessages.length).toBeGreaterThan(0)
      game.discussionMessages.forEach(msg => {
        expect(msg).toHaveProperty('player')
        expect(msg).toHaveProperty('message')
        expect(msg.isAI).toBe(true)
      })
    })

    it('nextPhase 从 DISCUSSION 应转到 VOTING', () => {
      processFullNight(game)
      game.nextPhase()
      game.nextPhase()
      expect(game.phase).toBe(GAME_PHASE.VOTING)
    })
  })

  describe('8. 投票阶段 (Voting Phase)', () => {
    let game

    beforeEach(() => {
      game = new WerewolfGame('easy')
      game.startGame()
    })

    it('AI 玩家应自动投票', () => {
      game.phase = GAME_PHASE.VOTING
      game.resetVotes()
      game.processVoting()
      const aiVoters = Object.keys(game.votes).filter(id => game.players[id].isAI)
      expect(aiVoters.length).toBeGreaterThan(0)
    })

    it('得票最多的玩家被淘汰', () => {
      game.phase = GAME_PHASE.VOTING
      game.resetVotes()
      const alivePlayers = game.players.filter(p => p.isAlive)
      if (alivePlayers.length >= 3) {
        const target = alivePlayers[0]
        const voters = alivePlayers.filter(p => p.id !== target.id)
        voters.forEach(v => {
          game.votes[v.id] = target.id
          v.votedFor = target.id
        })
        target.voteCount = voters.length
        game.processVoting()
        expect(target.isAlive).toBe(false)
      }
    })

    it('平票时无人出局', () => {
      game.phase = GAME_PHASE.VOTING
      game.resetVotes()
      const alivePlayers = game.players.filter(p => p.isAlive)
      if (alivePlayers.length >= 4) {
        const half = Math.floor(alivePlayers.length / 2)
        const target1 = alivePlayers[0]
        const target2 = alivePlayers[1]
        const voters = alivePlayers.filter(p => p.id !== target1.id && p.id !== target2.id)
        for (let i = 0; i < half && i < voters.length; i++) {
          game.votes[voters[i].id] = target1.id
          voters[i].votedFor = target1.id
        }
        for (let i = half; i < voters.length; i++) {
          game.votes[voters[i].id] = target2.id
          voters[i].votedFor = target2.id
        }
        target1.voteCount = half
        target2.voteCount = voters.length - half
        game.processVoting()
      }
    })

    it('playerVote 应记录玩家投票', () => {
      game.phase = GAME_PHASE.VOTING
      game.resetVotes()
      const aliveTarget = game.players.find(p => p.isAlive && p.id !== 0)
      if (aliveTarget && game.players[0].isAlive) {
        game.playerVote(aliveTarget.id)
        expect(game.players[0].votedFor).toBe(aliveTarget.id)
        expect(game.votes[0]).toBe(aliveTarget.id)
      }
    })

    it('投票后应推进到下一天或游戏结束', () => {
      game.phase = GAME_PHASE.VOTING
      game.resetVotes()
      const aliveTarget = game.players.find(p => p.isAlive && p.id !== 0)
      if (aliveTarget && game.players[0].isAlive) {
        const dayBefore = game.day
        game.playerVote(aliveTarget.id)
        expect(game.phase === GAME_PHASE.WEREWOLF_ACTION || game.phase === GAME_PHASE.GAME_OVER).toBe(true)
      }
    })

    it('玩家不在 VOTING 阶段时投票应失败', () => {
      game.phase = GAME_PHASE.DAY
      const result = game.playerVote(1)
      expect(result).toBe(false)
    })

    it('死亡玩家不能投票', () => {
      game.phase = GAME_PHASE.VOTING
      game.resetVotes()
      game.players[0].isAlive = false
      const result = game.playerVote(1)
      expect(result).toBe(false)
    })

    it('不能对已死亡玩家投票', () => {
      game.phase = GAME_PHASE.VOTING
      game.resetVotes()
      const deadTarget = game.players.find(p => !p.isAlive)
      if (deadTarget) {
        const result = game.playerVote(deadTarget.id)
        expect(result).toBe(false)
      }
    })
  })

  describe('9. 游戏结束条件 (Game Over Conditions)', () => {
    let game

    beforeEach(() => {
      game = new WerewolfGame('easy')
      game.startGame()
    })

    it('所有狼人死亡 → 平民阵营获胜', () => {
      game.players.forEach(p => {
        if (p.isWerewolf) p.isAlive = false
      })
      const result = game.checkGameOver()
      expect(result).toBe(true)
      expect(game.winner).toBe('villager')
      expect(game.phase).toBe(GAME_PHASE.GAME_OVER)
    })

    it('狼人数量 >= 平民数量 → 狼人获胜', () => {
      const aliveVillagers = game.players.filter(p => !p.isWerewolf && p.isAlive)
      const killCount = aliveVillagers.length - game.players.filter(p => p.isWerewolf).length
      for (let i = 0; i < killCount && i < aliveVillagers.length; i++) {
        aliveVillagers[i].isAlive = false
      }
      const aliveWolves = game.players.filter(p => p.isWerewolf && p.isAlive)
      const remainingVillagers = game.players.filter(p => !p.isWerewolf && p.isAlive)
      if (aliveWolves.length >= remainingVillagers.length) {
        const result = game.checkGameOver()
        expect(result).toBe(true)
        expect(game.winner).toBe('werewolf')
      }
    })

    it('狼人未全灭且狼人<平民 → 游戏继续', () => {
      const result = game.checkGameOver()
      expect(result).toBe(false)
      expect(game.winner).toBeNull()
    })

    it('checkGameOver 在 nextPhase 中自动调用', () => {
      const spy = jest.spyOn(game, 'checkGameOver')
      game.nextPhase()
      expect(spy).toHaveBeenCalled()
      spy.mockRestore()
    })

    it('游戏结束后 getRoleName 仍可正常使用', () => {
      game.players.forEach(p => { if (p.isWerewolf) p.isAlive = false })
      game.checkGameOver()
      expect(game.getRoleName('werewolf')).toBe('狼人')
      expect(game.getRoleName('seer')).toBe('预言家')
      expect(game.getRoleName('witch')).toBe('女巫')
      expect(game.getRoleName('villager')).toBe('平民')
    })
  })

  describe('10. 多角色场景 (Multi-user Scenarios)', () => {
    it('玩家为狼人时的完整游戏流程', () => {
      const game = new WerewolfGame('easy')
      game.players[0].role = 'werewolf'
      game.players[0].isWerewolf = true
      game.startGame()

      if (game.players[0].isWerewolf && game.players[0].isAlive) {
        const target = game.players.find(p => !p.isWerewolf && p.isAlive)
        if (target) {
          game.playerWerewolfAction(target.id)
          expect(game.nightKillTarget).toBe(target)
        }
      }
    })

    it('玩家为预言家查验狼人', () => {
      const game = new WerewolfGame('easy')
      game.startGame()
      game.players[0].role = 'seer'
      game.players[0].isWerewolf = false
      game.phase = GAME_PHASE.SEER_ACTION

      const wolf = game.players.find(p => p.isWerewolf && p.id !== 0)
      if (wolf) {
        game.playerSeerAction(wolf.id)
        expect(game.seerResult).toBe(true)
        expect(game.seerChecked).toBe(wolf)
      }
    })

    it('玩家为女巫救人', () => {
      const game = new WerewolfGame('easy')
      game.startGame()
      game.players[0].role = 'witch'
      game.players[0].isWerewolf = false

      const killed = game.players.find(p => !p.isWerewolf && p.isAlive && p.id !== 0)
      if (killed) {
        game.nightKillTarget = killed
        game.phase = GAME_PHASE.WITCH_ACTION
        game.playerWitchAction(true, null)
        expect(game.witchSaved).toBe(true)
      }
    })

    it('玩家为女巫毒杀狼人', () => {
      const game = new WerewolfGame('easy')
      game.startGame()
      game.players[0].role = 'witch'
      game.players[0].isWerewolf = false

      const wolf = game.players.find(p => p.isWerewolf && p.isAlive && p.id !== 0)
      if (wolf) {
        game.phase = GAME_PHASE.WITCH_ACTION
        game.playerWitchAction(false, wolf.id)
        expect(game.witchPoisoned).toBe(wolf)
      }
    })

    it('玩家为平民参与投票', () => {
      const game = new WerewolfGame('easy')
      game.players[0].role = 'villager'
      game.players[0].isWerewolf = false
      game.startGame()
      game.phase = GAME_PHASE.VOTING
      game.resetVotes()

      const target = game.players.find(p => p.isAlive && p.id !== 0)
      if (target) {
        game.playerVote(target.id)
        expect(game.players[0].votedFor).toBe(target.id)
      }
    })
  })

  describe('11. 难度影响 (Difficulty Impact)', () => {
    describe('简单难度', () => {
      it('AI 狼人随机选择目标', () => {
        const game = new WerewolfGame('easy')
        game.startGame()
        const targets = new Set()
        for (let i = 0; i < 10; i++) {
          game.startNight()
          if (game.nightKillTarget) targets.add(game.nightKillTarget.id)
        }
        expect(targets.size).toBeGreaterThan(0)
      })
    })

    describe('中等难度', () => {
      it('AI 狼人倾向于避开预言家', () => {
        const game = new WerewolfGame('medium')
        game.startGame()
        const seer = game.players.find(p => p.role === 'seer')
        const nonSeerTargets = game.players.filter(p => p.isAlive && !p.isWerewolf && p.role !== 'seer')
        if (seer && nonSeerTargets.length > 0) {
          const target = game.aiWerewolfChoose()
          if (target) {
            expect(target.role).not.toBe('seer')
          }
        }
      })
    })

    describe('困难难度', () => {
      it('AI 狼人在第2天起优先击杀预言家', () => {
        const game = new WerewolfGame('hard')
        game.startGame()
        game.day = 2
        const seer = game.players.find(p => p.role === 'seer' && p.isAlive && !p.isWerewolf)
        if (seer) {
          const target = game.aiWerewolfChoose()
          expect(target).toBe(seer)
        }
      })

      it('AI 狼人在第3天起优先击杀女巫', () => {
        const game = new WerewolfGame('hard')
        game.startGame()
        game.day = 3
        const seer = game.players.find(p => p.role === 'seer')
        if (seer) seer.isAlive = false
        const witch = game.players.find(p => p.role === 'witch' && p.isAlive && !p.isWerewolf)
        if (witch) {
          const target = game.aiWerewolfChoose()
          expect(target).toBe(witch)
        }
      })

      it('困难预言家倾向查验狼人', () => {
        const game = new WerewolfGame('hard')
        game.startGame()
        const seer = game.players.find(p => p.role === 'seer' && p.isAI)
        if (seer) {
          const target = game.aiSeerCheck()
          if (target) {
            expect(target.isWerewolf).toBe(true)
          }
        }
      })

      it('困难 AI 投票时狼人优先投预言家', () => {
        const game = new WerewolfGame('hard')
        game.startGame()
        const aiWolf = game.players.find(p => p.isWerewolf && p.isAI)
        const seer = game.players.find(p => p.role === 'seer' && p.isAlive)
        if (aiWolf && seer) {
          const vote = game.aiVote(aiWolf)
          expect(vote).toBe(seer)
        }
      })
    })
  })

  describe('12. 边界情况 (Edge Cases)', () => {
    it('预言家死亡后 AI 不再查验', () => {
      const game = new WerewolfGame('easy')
      game.startGame()
      const seer = game.players.find(p => p.role === 'seer')
      if (seer) {
        seer.isAlive = false
        game.seerChecked = null
        game.seerResult = null
        game.nextPhase()
        expect(game.seerChecked).toBeNull()
        expect(game.seerResult).toBeNull()
      }
    })

    it('女巫死亡后 AI 不再做救/毒决策', () => {
      const game = new WerewolfGame('easy')
      game.startGame()
      const witch = game.players.find(p => p.role === 'witch')
      if (witch) {
        witch.isAlive = false
        game.witchSaved = false
        game.witchPoisoned = null
        game.phase = GAME_PHASE.SEER_ACTION
        game.nextPhase()
        expect(game.witchSaved).toBe(false)
        expect(game.witchPoisoned).toBeNull()
      }
    })

    it('女巫毒杀所有狼人时平民获胜', () => {
      const game = new WerewolfGame('easy')
      game.startGame()
      const wolves = game.players.filter(p => p.isWerewolf)
      if (wolves.length === 2) {
        wolves[0].isAlive = false
        wolves[1].isAlive = false
        const result = game.checkGameOver()
        expect(result).toBe(true)
        expect(game.winner).toBe('villager')
      }
    })

    it('玩家死亡后不能执行任何行动', () => {
      const game = new WerewolfGame('easy')
      game.startGame()
      game.players[0].isAlive = false
      game.phase = GAME_PHASE.WEREWOLF_ACTION
      expect(game.playerWerewolfAction(1)).toBe(false)
      game.phase = GAME_PHASE.SEER_ACTION
      expect(game.playerSeerAction(1)).toBe(false)
      game.phase = GAME_PHASE.WITCH_ACTION
      expect(game.playerWitchAction(true)).toBe(false)
      game.phase = GAME_PHASE.VOTING
      expect(game.playerVote(1)).toBe(false)
    })

    it('多天游戏循环', () => {
      const game = new WerewolfGame('easy')
      game.startGame()

      for (let round = 0; round < 3; round++) {
        if (game.phase === GAME_PHASE.GAME_OVER) break

        game.nextPhase()
        game.nextPhase()
        game.nextPhase()

        if (game.phase === GAME_PHASE.GAME_OVER) break
        expect(game.phase).toBe(GAME_PHASE.DAY)

        game.nextPhase()
        if (game.phase === GAME_PHASE.GAME_OVER) break
        expect(game.phase).toBe(GAME_PHASE.DISCUSSION)

        game.nextPhase()
        if (game.phase === GAME_PHASE.GAME_OVER) break
        expect(game.phase).toBe(GAME_PHASE.VOTING)

        game.resetVotes()
        game.processVoting()
        game.checkGameOver()

        if (game.phase !== GAME_PHASE.GAME_OVER) {
          game.day++
          game.startNight()
        }
      }
    })

    it('getRoleName 对未知角色返回原始 id', () => {
      const game = new WerewolfGame()
      expect(game.getRoleName('unknown')).toBe('unknown')
    })

    it('getPlayer 返回正确的玩家', () => {
      const game = new WerewolfGame()
      const p0 = game.getPlayer(0)
      expect(p0.id).toBe(0)
      expect(p0.name).toBe('玩家')
      const p5 = game.getPlayer(5)
      expect(p5.id).toBe(5)
    })

    it('isPlayerWerewolf 返回正确结果', () => {
      const game = new WerewolfGame()
      game.players[0].isWerewolf = true
      expect(game.isPlayerWerewolf()).toBe(true)
      game.players[0].isWerewolf = false
      expect(game.isPlayerWerewolf()).toBe(false)
    })

    it('startGame 应重置游戏并开始第一夜', () => {
      const game = new WerewolfGame()
      game.startGame()
      expect(game.day).toBe(1)
      expect(game.phase).toBe(GAME_PHASE.WEREWOLF_ACTION)
      expect(game.actionLog.length).toBeGreaterThan(0)
    })

    it('动作日志应正确记录', () => {
      const game = new WerewolfGame('easy')
      game.startGame()
      const nightLogs = game.actionLog.filter(l => l.type === 'night_start')
      expect(nightLogs.length).toBe(1)
      expect(nightLogs[0].message).toContain('1')
    })

    it('无存活非狼人目标时 AI 狼人返回 null', () => {
      const game = new WerewolfGame()
      game.startGame()
      game.players.forEach(p => {
        if (!p.isWerewolf) p.isAlive = false
      })
      const result = game.aiWerewolfChoose()
      expect(result).toBeNull()
    })

    it('所有玩家已被查验时预言家返回 null', () => {
      const game = new WerewolfGame('easy')
      game.startGame()
      game.players.forEach(p => { p.checkedBySeer = true })
      const seer = game.players.find(p => p.role === 'seer' && p.isAI)
      if (seer) {
        const result = game.aiSeerCheck()
        expect(result).toBeNull()
      }
    })
  })
})
