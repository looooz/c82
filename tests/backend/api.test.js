process.env.PORT = 0;

const request = require('supertest');
const fs = require('fs');
const path = require('path');

const app = require('../../backend/server');
const db = require('../../backend/database');

const dataDir = path.join(__dirname, '../../backend/data');
const dbPath = path.join(dataDir, 'db.json');
const backupPath = path.join(dataDir, 'db.json.test-backup');

function getCleanState() {
  return {
    games: [],
    stats: {
      mahjong: { id: 'mahjong', game_type: 'mahjong', wins: 0, losses: 0, win_streak: 0, max_win_streak: 0, total_score: 0 },
      landlord: { id: 'landlord', game_type: 'landlord', wins: 0, losses: 0, win_streak: 0, max_win_streak: 0, total_score: 0 },
      werewolf: { id: 'werewolf', game_type: 'werewolf', wins: 0, losses: 0, win_streak: 0, max_win_streak: 0, total_score: 0 }
    },
    settings: { id: 1, ai_difficulty: 'medium', sound_enabled: 1, game_speed: 1, player_name: '玩家' },
    nextGameId: 1
  };
}

function resetDatabase() {
  db.data = getCleanState();
  db.save();
}

beforeAll(() => {
  if (fs.existsSync(dbPath)) {
    fs.copyFileSync(dbPath, backupPath);
  }
  resetDatabase();
});

afterAll(() => {
  if (fs.existsSync(backupPath)) {
    fs.copyFileSync(backupPath, dbPath);
    fs.unlinkSync(backupPath);
  }
});

beforeEach(() => {
  resetDatabase();
});

describe('棋牌游戏后端 API 测试', () => {
  describe('1. 健康检查', () => {
    test('GET /api/health 返回正常状态', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: 'ok',
        message: '棋牌游戏后端服务运行正常'
      });
    });

    test('GET /api/health 响应包含必要字段', async () => {
      const res = await request(app).get('/api/health');
      expect(res.body).toHaveProperty('status');
      expect(res.body).toHaveProperty('message');
      expect(typeof res.body.status).toBe('string');
      expect(typeof res.body.message).toBe('string');
    });
  });

  describe('2. 游戏 API', () => {
    test('GET /api/games 返回所有游戏列表', async () => {
      const res = await request(app).get('/api/games');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(3);
    });

    test('游戏列表包含麻将、斗地主、狼人杀', async () => {
      const res = await request(app).get('/api/games');
      const ids = res.body.map(g => g.id);
      expect(ids).toEqual(expect.arrayContaining(['mahjong', 'landlord', 'werewolf']));
    });

    test('游戏数据结构验证 - 每个游戏包含必要字段', async () => {
      const res = await request(app).get('/api/games');
      res.body.forEach(game => {
        expect(game).toHaveProperty('id');
        expect(game).toHaveProperty('name');
        expect(game).toHaveProperty('description');
        expect(game).toHaveProperty('rules');
        expect(game).toHaveProperty('status');
        expect(typeof game.id).toBe('string');
        expect(typeof game.name).toBe('string');
        expect(typeof game.description).toBe('string');
        expect(Array.isArray(game.rules)).toBe(true);
        expect(game.rules.length).toBeGreaterThan(0);
        expect(game.status).toBe('available');
      });
    });

    test('四川麻将游戏数据正确', async () => {
      const res = await request(app).get('/api/games/mahjong');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: 'mahjong',
        name: '四川麻将',
        description: expect.any(String),
        rules: expect.arrayContaining([expect.any(String)]),
        status: 'available'
      });
    });

    test('斗地主游戏数据正确', async () => {
      const res = await request(app).get('/api/games/landlord');
      expect(res.status).toBe(200);
      expect(res.body.id).toBe('landlord');
      expect(res.body.name).toBe('斗地主');
    });

    test('狼人杀游戏数据正确', async () => {
      const res = await request(app).get('/api/games/werewolf');
      expect(res.status).toBe(200);
      expect(res.body.id).toBe('werewolf');
      expect(res.body.name).toBe('狼人杀');
    });

    test('GET /api/games/:gameId 不存在的游戏返回 404', async () => {
      const res = await request(app).get('/api/games/nonexistent');
      expect(res.status).toBe(404);
      expect(res.body).toHaveProperty('error');
      expect(res.body.error).toBe('游戏不存在');
    });
  });

  describe('3. 设置 API', () => {
    test('GET /api/settings 返回默认设置', async () => {
      const res = await request(app).get('/api/settings');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: 1,
        ai_difficulty: 'medium',
        sound_enabled: 1,
        game_speed: 1,
        player_name: '玩家'
      });
    });

    test('PUT /api/settings 部分更新 - 仅更新 AI 难度', async () => {
      const res = await request(app)
        .put('/api/settings')
        .send({ ai_difficulty: 'hard' });
      expect(res.status).toBe(200);
      expect(res.body.ai_difficulty).toBe('hard');
      expect(res.body.sound_enabled).toBe(1);
      expect(res.body.game_speed).toBe(1);
      expect(res.body.player_name).toBe('玩家');
    });

    test('PUT /api/settings 部分更新 - 仅更新玩家名', async () => {
      const res = await request(app)
        .put('/api/settings')
        .send({ player_name: '测试玩家' });
      expect(res.status).toBe(200);
      expect(res.body.player_name).toBe('测试玩家');
      expect(res.body.ai_difficulty).toBe('medium');
    });

    test('PUT /api/settings 部分更新 - 仅更新音效和速度', async () => {
      const res = await request(app)
        .put('/api/settings')
        .send({ sound_enabled: 0, game_speed: 3 });
      expect(res.status).toBe(200);
      expect(res.body.sound_enabled).toBe(0);
      expect(res.body.game_speed).toBe(3);
      expect(res.body.ai_difficulty).toBe('medium');
      expect(res.body.player_name).toBe('玩家');
    });

    test('PUT /api/settings 更新所有字段', async () => {
      const newSettings = {
        ai_difficulty: 'easy',
        sound_enabled: 0,
        game_speed: 2,
        player_name: '超级玩家'
      };
      const res = await request(app)
        .put('/api/settings')
        .send(newSettings);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: 1,
        ...newSettings
      });
    });

    test('PUT /api/settings 空请求体不改变设置', async () => {
      const original = (await request(app).get('/api/settings')).body;
      const res = await request(app)
        .put('/api/settings')
        .send({});
      expect(res.status).toBe(200);
      expect(res.body).toEqual(original);
    });

    test('PUT /api/settings 无效数据类型仍被保存', async () => {
      const res = await request(app)
        .put('/api/settings')
        .send({ ai_difficulty: 999, sound_enabled: 'not_bool' });
      expect(res.status).toBe(200);
      expect(res.body.ai_difficulty).toBe(999);
      expect(res.body.sound_enabled).toBe('not_bool');
    });

    test('设置更新持久化 - 再次获取返回更新后的值', async () => {
      await request(app)
        .put('/api/settings')
        .send({ ai_difficulty: 'easy', player_name: '持久化测试' });

      const res = await request(app).get('/api/settings');
      expect(res.body.ai_difficulty).toBe('easy');
      expect(res.body.player_name).toBe('持久化测试');
    });
  });

  describe('4. 统计 API', () => {
    test('GET /api/stats 返回所有游戏统计', async () => {
      const res = await request(app).get('/api/stats');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(3);
    });

    test('初始统计全部为零', async () => {
      const res = await request(app).get('/api/stats');
      res.body.forEach(stat => {
        expect(stat.wins).toBe(0);
        expect(stat.losses).toBe(0);
        expect(stat.win_streak).toBe(0);
        expect(stat.max_win_streak).toBe(0);
        expect(stat.total_score).toBe(0);
      });
    });

    test('统计对象包含必要字段', async () => {
      const res = await request(app).get('/api/stats');
      res.body.forEach(stat => {
        expect(stat).toHaveProperty('id');
        expect(stat).toHaveProperty('game_type');
        expect(stat).toHaveProperty('wins');
        expect(stat).toHaveProperty('losses');
        expect(stat).toHaveProperty('win_streak');
        expect(stat).toHaveProperty('max_win_streak');
        expect(stat).toHaveProperty('total_score');
      });
    });

    test('GET /api/stats/mahjong 返回麻将统计', async () => {
      const res = await request(app).get('/api/stats/mahjong');
      expect(res.status).toBe(200);
      expect(res.body.game_type).toBe('mahjong');
    });

    test('GET /api/stats/landlord 返回斗地主统计', async () => {
      const res = await request(app).get('/api/stats/landlord');
      expect(res.status).toBe(200);
      expect(res.body.game_type).toBe('landlord');
    });

    test('GET /api/stats/werewolf 返回狼人杀统计', async () => {
      const res = await request(app).get('/api/stats/werewolf');
      expect(res.status).toBe(200);
      expect(res.body.game_type).toBe('werewolf');
    });

    test('GET /api/stats/:gameType 不存在的类型返回 404', async () => {
      const res = await request(app).get('/api/stats/nonexistent');
      expect(res.status).toBe(404);
      expect(res.body).toHaveProperty('error');
      expect(res.body.error).toBe('游戏统计不存在');
    });

    test('POST /api/stats/record 记录胜利', async () => {
      const res = await request(app)
        .post('/api/stats/record')
        .send({ game_type: 'mahjong', result: 'win', score: 100, duration: 300 });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('战绩记录成功');

      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.wins).toBe(1);
      expect(stat.losses).toBe(0);
      expect(stat.win_streak).toBe(1);
      expect(stat.max_win_streak).toBe(1);
      expect(stat.total_score).toBe(100);
    });

    test('POST /api/stats/record 记录失败', async () => {
      const res = await request(app)
        .post('/api/stats/record')
        .send({ game_type: 'mahjong', result: 'lose', score: -50, duration: 200 });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.wins).toBe(0);
      expect(stat.losses).toBe(1);
      expect(stat.win_streak).toBe(0);
      expect(stat.max_win_streak).toBe(0);
      expect(stat.total_score).toBe(-50);
    });

    test('POST /api/stats/record 缺少 game_type 返回 400', async () => {
      const res = await request(app)
        .post('/api/stats/record')
        .send({ result: 'win' });
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');
      expect(res.body.error).toBe('缺少必要参数');
    });

    test('POST /api/stats/record 缺少 result 返回 400', async () => {
      const res = await request(app)
        .post('/api/stats/record')
        .send({ game_type: 'mahjong' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('缺少必要参数');
    });

    test('POST /api/stats/record 缺少全部必要参数返回 400', async () => {
      const res = await request(app)
        .post('/api/stats/record')
        .send({});
      expect(res.status).toBe(400);
    });

    test('POST /api/stats/record 空请求体返回 400', async () => {
      const res = await request(app)
        .post('/api/stats/record')
        .send();
      expect(res.status).toBe(400);
    });

    test('POST /api/stats/record 未传 score 和 duration 时默认为 0', async () => {
      await request(app)
        .post('/api/stats/record')
        .send({ game_type: 'mahjong', result: 'win' });

      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.total_score).toBe(0);

      const history = (await request(app).get('/api/stats/history/mahjong')).body;
      expect(history.games[0].score).toBe(0);
      expect(history.games[0].duration).toBe(0);
    });

    test('连胜统计 - 连续胜利 win_streak 递增', async () => {
      await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'win', score: 10 });
      await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'win', score: 20 });
      await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'win', score: 30 });

      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.wins).toBe(3);
      expect(stat.win_streak).toBe(3);
      expect(stat.max_win_streak).toBe(3);
      expect(stat.total_score).toBe(60);
    });

    test('连胜统计 - 失败后 win_streak 重置为 0', async () => {
      await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'win', score: 10 });
      await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'win', score: 20 });
      await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'lose', score: -5 });
      await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'win', score: 15 });

      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.wins).toBe(3);
      expect(stat.losses).toBe(1);
      expect(stat.win_streak).toBe(1);
      expect(stat.max_win_streak).toBe(2);
    });

    test('max_win_streak 保留历史最高连胜记录', async () => {
      for (let i = 0; i < 3; i++) {
        await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'win', score: 10 });
      }
      await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'lose', score: 0 });
      for (let i = 0; i < 2; i++) {
        await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'win', score: 10 });
      }

      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.win_streak).toBe(2);
      expect(stat.max_win_streak).toBe(3);
    });

    test('total_score 累加准确性', async () => {
      const records = [
        { game_type: 'landlord', result: 'win', score: 100 },
        { game_type: 'landlord', result: 'lose', score: -30 },
        { game_type: 'landlord', result: 'win', score: 50 },
        { game_type: 'landlord', result: 'lose', score: -20 },
        { game_type: 'landlord', result: 'win', score: 200 }
      ];
      for (const r of records) {
        await request(app).post('/api/stats/record').send(r);
      }

      const stat = (await request(app).get('/api/stats/landlord')).body;
      expect(stat.total_score).toBe(300);
      expect(stat.wins).toBe(3);
      expect(stat.losses).toBe(2);
    });

    test('不同游戏的统计数据互不影响', async () => {
      await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'win', score: 100 });
      await request(app).post('/api/stats/record').send({ game_type: 'landlord', result: 'lose', score: -50 });

      const mahjongStat = (await request(app).get('/api/stats/mahjong')).body;
      const landlordStat = (await request(app).get('/api/stats/landlord')).body;
      const werewolfStat = (await request(app).get('/api/stats/werewolf')).body;

      expect(mahjongStat.wins).toBe(1);
      expect(mahjongStat.losses).toBe(0);
      expect(mahjongStat.total_score).toBe(100);
      expect(landlordStat.wins).toBe(0);
      expect(landlordStat.losses).toBe(1);
      expect(landlordStat.total_score).toBe(-50);
      expect(werewolfStat.wins).toBe(0);
      expect(werewolfStat.losses).toBe(0);
      expect(werewolfStat.total_score).toBe(0);
    });

    test('result 非 win 时均计为败场', async () => {
      await request(app).post('/api/stats/record').send({ game_type: 'mahjong', result: 'draw', score: 0 });
      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.losses).toBe(1);
      expect(stat.wins).toBe(0);
    });
  });

  describe('5. 历史记录 API', () => {
    test('GET /api/stats/history/:gameType 返回历史记录', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 100, duration: 300
      });

      const res = await request(app).get('/api/stats/history/mahjong');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('games');
      expect(res.body).toHaveProperty('total');
      expect(res.body.total).toBe(1);
      expect(res.body.games).toHaveLength(1);
    });

    test('历史记录数据结构正确', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 100, duration: 300, player_name: '测试玩家'
      });

      const res = await request(app).get('/api/stats/history/mahjong');
      const record = res.body.games[0];
      expect(record).toHaveProperty('id');
      expect(record).toHaveProperty('game_type', 'mahjong');
      expect(record).toHaveProperty('player_name', '测试玩家');
      expect(record).toHaveProperty('result', 'win');
      expect(record).toHaveProperty('score', 100);
      expect(record).toHaveProperty('duration', 300);
      expect(record).toHaveProperty('created_at');
      expect(new Date(record.created_at).getTime()).not.toBeNaN();
    });

    test('历史记录按时间倒序排列', async () => {
      for (let i = 0; i < 3; i++) {
        await request(app).post('/api/stats/record').send({
          game_type: 'mahjong', result: 'win', score: i * 10, duration: 100
        });
      }

      const res = await request(app).get('/api/stats/history/mahjong');
      const dates = res.body.games.map(g => new Date(g.created_at).getTime());
      for (let i = 1; i < dates.length; i++) {
        expect(dates[i]).toBeLessThanOrEqual(dates[i - 1]);
      }
    });

    test('分页查询 - limit 参数', async () => {
      for (let i = 0; i < 5; i++) {
        await request(app).post('/api/stats/record').send({
          game_type: 'mahjong', result: 'win', score: i, duration: 100
        });
      }

      const res = await request(app).get('/api/stats/history/mahjong?limit=3');
      expect(res.body.games).toHaveLength(3);
      expect(res.body.total).toBe(5);
    });

    test('分页查询 - offset 参数', async () => {
      for (let i = 0; i < 5; i++) {
        await request(app).post('/api/stats/record').send({
          game_type: 'mahjong', result: 'win', score: i, duration: 100
        });
      }

      const page1 = await request(app).get('/api/stats/history/mahjong?limit=2&offset=0');
      const page2 = await request(app).get('/api/stats/history/mahjong?limit=2&offset=2');

      expect(page1.body.games).toHaveLength(2);
      expect(page2.body.games).toHaveLength(2);
      expect(page1.body.games[0].id).not.toBe(page2.body.games[0].id);
      expect(page1.body.total).toBe(5);
      expect(page2.body.total).toBe(5);
    });

    test('分页查询 - offset 超出范围返回空数组', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 0, duration: 100
      });

      const res = await request(app).get('/api/stats/history/mahjong?limit=10&offset=100');
      expect(res.body.games).toEqual([]);
      expect(res.body.total).toBe(1);
    });

    test('不同游戏类型的历史记录隔离', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 100, duration: 300
      });
      await request(app).post('/api/stats/record').send({
        game_type: 'landlord', result: 'lose', score: -50, duration: 200
      });

      const mahjongHistory = (await request(app).get('/api/stats/history/mahjong')).body;
      const landlordHistory = (await request(app).get('/api/stats/history/landlord')).body;

      expect(mahjongHistory.total).toBe(1);
      expect(mahjongHistory.games[0].game_type).toBe('mahjong');
      expect(landlordHistory.total).toBe(1);
      expect(landlordHistory.games[0].game_type).toBe('landlord');
    });

    test('无历史记录时返回空数组和 total 0', async () => {
      const res = await request(app).get('/api/stats/history/werewolf');
      expect(res.status).toBe(200);
      expect(res.body.games).toEqual([]);
      expect(res.body.total).toBe(0);
    });

    test('默认分页参数为 limit=20 offset=0', async () => {
      for (let i = 0; i < 25; i++) {
        await request(app).post('/api/stats/record').send({
          game_type: 'mahjong', result: 'win', score: i, duration: 100
        });
      }

      const res = await request(app).get('/api/stats/history/mahjong');
      expect(res.body.games).toHaveLength(20);
      expect(res.body.total).toBe(25);
    });

    test('狼人杀游戏历史记录', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'werewolf', result: 'win', score: 80, duration: 600
      });

      const res = await request(app).get('/api/stats/history/werewolf');
      expect(res.body.total).toBe(1);
      expect(res.body.games[0].game_type).toBe('werewolf');
    });
  });

  describe('6. 多用户场景', () => {
    test('不同玩家的游戏记录均被保存', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 100, duration: 300, player_name: '玩家A'
      });
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'lose', score: -50, duration: 200, player_name: '玩家B'
      });

      const history = (await request(app).get('/api/stats/history/mahjong')).body;
      expect(history.total).toBe(2);

      const playerNames = history.games.map(g => g.player_name);
      expect(playerNames).toContain('玩家A');
      expect(playerNames).toContain('玩家B');
    });

    test('统计按游戏类型聚合，不区分玩家', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 100, player_name: '玩家A'
      });
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 200, player_name: '玩家B'
      });

      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.wins).toBe(2);
      expect(stat.total_score).toBe(300);
    });

    test('不同玩家的记录在历史中可区分', async () => {
      const players = ['张三', '李四', '王五'];
      for (const player of players) {
        await request(app).post('/api/stats/record').send({
          game_type: 'landlord', result: 'win', score: 50, duration: 100, player_name: player
        });
      }

      const history = (await request(app).get('/api/stats/history/landlord')).body;
      const recordedPlayers = history.games.map(g => g.player_name);
      expect(recordedPlayers.sort()).toEqual(['张三', '李四', '王五'].sort());
    });

    test('未传 player_name 时默认为"玩家"', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 100
      });

      const history = (await request(app).get('/api/stats/history/mahjong')).body;
      expect(history.games[0].player_name).toBe('玩家');
    });

    test('不同玩家对同一游戏的连胜共享统计', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 10, player_name: '玩家A'
      });
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 20, player_name: '玩家B'
      });

      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.win_streak).toBe(2);
      expect(stat.max_win_streak).toBe(2);
    });

    test('不同玩家混合胜负对连胜的影响', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 10, player_name: '玩家A'
      });
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'lose', score: -5, player_name: '玩家B'
      });
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 15, player_name: '玩家A'
      });

      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.wins).toBe(2);
      expect(stat.losses).toBe(1);
      expect(stat.win_streak).toBe(1);
      expect(stat.max_win_streak).toBe(1);
    });
  });

  describe('7. 边界情况', () => {
    test('快速连续记录 - 数据一致性', async () => {
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(
          request(app).post('/api/stats/record').send({
            game_type: 'mahjong', result: 'win', score: 10, duration: 100
          })
        );
      }
      await Promise.all(promises);

      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.wins).toBe(10);
      expect(stat.total_score).toBe(100);
      expect(stat.win_streak).toBe(10);
      expect(stat.max_win_streak).toBe(10);
    });

    test('快速连续记录交替胜负 - 总场次正确', async () => {
      const promises = [];
      for (let i = 0; i < 5; i++) {
        promises.push(
          request(app).post('/api/stats/record').send({
            game_type: 'mahjong', result: 'win', score: 10, duration: 100
          })
        );
        promises.push(
          request(app).post('/api/stats/record').send({
            game_type: 'mahjong', result: 'lose', score: -5, duration: 50
          })
        );
      }
      await Promise.all(promises);

      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.wins + stat.losses).toBe(10);
    });

    test('score 为 0', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 0, duration: 100
      });
      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.total_score).toBe(0);
      expect(stat.wins).toBe(1);
    });

    test('score 为极大值', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: Number.MAX_SAFE_INTEGER, duration: 100
      });
      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.total_score).toBe(Number.MAX_SAFE_INTEGER);
    });

    test('score 为负数', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'lose', score: -9999, duration: 100
      });
      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.total_score).toBe(-9999);
    });

    test('score 为小数', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 99.5, duration: 100
      });
      const stat = (await request(app).get('/api/stats/mahjong')).body;
      expect(stat.total_score).toBe(99.5);
    });

    test('duration 为 0', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 100, duration: 0
      });
      const history = (await request(app).get('/api/stats/history/mahjong')).body;
      expect(history.games[0].duration).toBe(0);
    });

    test('duration 为极大值', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 100, duration: Number.MAX_SAFE_INTEGER
      });
      const history = (await request(app).get('/api/stats/history/mahjong')).body;
      expect(history.games[0].duration).toBe(Number.MAX_SAFE_INTEGER);
    });

    test('duration 为负数', async () => {
      await request(app).post('/api/stats/record').send({
        game_type: 'mahjong', result: 'win', score: 100, duration: -100
      });
      const history = (await request(app).get('/api/stats/history/mahjong')).body;
      expect(history.games[0].duration).toBe(-100);
    });

    test('设置连续多次更新最终值正确', async () => {
      for (let i = 0; i < 10; i++) {
        await request(app).put('/api/settings').send({ game_speed: i + 1 });
      }
      const res = await request(app).get('/api/settings');
      expect(res.body.game_speed).toBe(10);
    });

    test('同时操作不同游戏类型的数据互不干扰', async () => {
      const promises = [];
      for (let i = 0; i < 5; i++) {
        promises.push(
          request(app).post('/api/stats/record').send({
            game_type: 'mahjong', result: 'win', score: 10, duration: 100
          })
        );
        promises.push(
          request(app).post('/api/stats/record').send({
            game_type: 'landlord', result: 'lose', score: -5, duration: 50
          })
        );
      }
      await Promise.all(promises);

      const mahjongStat = (await request(app).get('/api/stats/mahjong')).body;
      const landlordStat = (await request(app).get('/api/stats/landlord')).body;

      expect(mahjongStat.wins).toBe(5);
      expect(mahjongStat.losses).toBe(0);
      expect(mahjongStat.total_score).toBe(50);

      expect(landlordStat.wins).toBe(0);
      expect(landlordStat.losses).toBe(5);
      expect(landlordStat.total_score).toBe(-25);
    });
  });
});
