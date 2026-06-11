const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '../../backend/data');
const dbFile = path.join(dataDir, 'db.json');
const backupFile = path.join(dataDir, 'db.json.test-backup');

let hadExistingDb = false;
if (fs.existsSync(dbFile)) {
  fs.copyFileSync(dbFile, backupFile);
  fs.unlinkSync(dbFile);
  hadExistingDb = true;
}

const db = require('../../backend/database');

beforeEach(() => {
  if (fs.existsSync(dbFile)) {
    fs.unlinkSync(dbFile);
  }
  db.init();
});

afterAll(() => {
  if (fs.existsSync(dbFile)) {
    fs.unlinkSync(dbFile);
  }
  if (hadExistingDb && fs.existsSync(backupFile)) {
    fs.copyFileSync(backupFile, dbFile);
    fs.unlinkSync(backupFile);
  }
});

describe('JsonDatabase', () => {
  describe('Initialization', () => {
    test('should create default data structure when no file exists', () => {
      expect(db.data).toBeDefined();
      expect(db.data.games).toEqual([]);
      expect(db.data.nextGameId).toBe(1);
      expect(db.data.settings).toEqual({
        id: 1,
        ai_difficulty: 'medium',
        sound_enabled: 1,
        game_speed: 1,
        player_name: '玩家'
      });
    });

    test('should create default stats for mahjong, landlord, werewolf', () => {
      const stats = db.data.stats;
      expect(Object.keys(stats)).toEqual(['mahjong', 'landlord', 'werewolf']);
      ['mahjong', 'landlord', 'werewolf'].forEach(type => {
        expect(stats[type]).toEqual({
          id: type,
          game_type: type,
          wins: 0,
          losses: 0,
          win_streak: 0,
          max_win_streak: 0,
          total_score: 0
        });
      });
    });

    test('should create db.json file on disk after init', () => {
      expect(fs.existsSync(dbFile)).toBe(true);
      const content = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
      expect(content.games).toEqual([]);
      expect(content.nextGameId).toBe(1);
    });

    test('should load existing file when db.json exists', () => {
      const customData = {
        games: [{ id: 1, game_type: 'mahjong', result: 'win', score: 100 }],
        stats: {
          mahjong: {
            id: 'mahjong',
            game_type: 'mahjong',
            wins: 10,
            losses: 5,
            win_streak: 3,
            max_win_streak: 7,
            total_score: 500
          }
        },
        settings: {
          id: 1,
          ai_difficulty: 'hard',
          sound_enabled: 0,
          game_speed: 2,
          player_name: 'TestPlayer'
        },
        nextGameId: 2
      };
      fs.writeFileSync(dbFile, JSON.stringify(customData, null, 2), 'utf8');
      db.load();
      expect(db.data).toEqual(customData);
    });
  });

  describe('Settings CRUD', () => {
    test('should get default settings', () => {
      const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
      expect(settings).toEqual({
        id: 1,
        ai_difficulty: 'medium',
        sound_enabled: 1,
        game_speed: 1,
        player_name: '玩家'
      });
    });

    test('should update all settings fields', () => {
      db.prepare('UPDATE settings SET ai_difficulty=?, sound_enabled=?, game_speed=?, player_name=? WHERE id=1')
        .run('hard', 0, 2, 'NewPlayer');

      const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
      expect(settings).toEqual({
        id: 1,
        ai_difficulty: 'hard',
        sound_enabled: 0,
        game_speed: 2,
        player_name: 'NewPlayer'
      });
    });

    test('should persist settings update to file on disk', () => {
      db.prepare('UPDATE settings SET ai_difficulty=?, sound_enabled=?, game_speed=?, player_name=? WHERE id=1')
        .run('easy', 1, 3, 'PersistTest');

      const fileContent = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
      expect(fileContent.settings.ai_difficulty).toBe('easy');
      expect(fileContent.settings.player_name).toBe('PersistTest');
    });

    test('should handle INSERT INTO settings as no-op save', () => {
      const beforeSettings = { ...db.data.settings };
      const result = db.prepare('INSERT INTO settings').run();
      expect(result.changes).toBe(1);
      expect(db.data.settings).toEqual(beforeSettings);
    });

    test('should return count for settings table', () => {
      const result = db.prepare('SELECT COUNT(*) as count FROM settings').get();
      expect(result).toEqual({ count: 1 });
    });
  });

  describe('Stats CRUD', () => {
    test('should get all stats as array', () => {
      const stats = db.prepare('SELECT * FROM stats').all();
      expect(stats).toHaveLength(3);
      const types = stats.map(s => s.game_type).sort();
      expect(types).toEqual(['landlord', 'mahjong', 'werewolf']);
    });

    test('should get stats by game type', () => {
      const stat = db.prepare('SELECT * FROM stats WHERE game_type = ?').get('mahjong');
      expect(stat).toEqual({
        id: 'mahjong',
        game_type: 'mahjong',
        wins: 0,
        losses: 0,
        win_streak: 0,
        max_win_streak: 0,
        total_score: 0
      });
    });

    test('should return null for non-existent game type stats', () => {
      const stat = db.prepare('SELECT * FROM stats WHERE game_type = ?').get('poker');
      expect(stat).toBeNull();
    });

    test('should insert new game type stats with INSERT OR IGNORE', () => {
      const result = db.prepare('INSERT OR IGNORE INTO stats (game_type) VALUES (?)').run('poker');
      expect(result.changes).toBe(1);

      const stat = db.prepare('SELECT * FROM stats WHERE game_type = ?').get('poker');
      expect(stat).toEqual({
        id: 'poker',
        game_type: 'poker',
        wins: 0,
        losses: 0,
        win_streak: 0,
        max_win_streak: 0,
        total_score: 0
      });
    });

    test('should ignore insert when game type stats already exists', () => {
      const result = db.prepare('INSERT OR IGNORE INTO stats (game_type) VALUES (?)').run('mahjong');
      expect(result.changes).toBe(0);

      const allStats = db.prepare('SELECT * FROM stats').all();
      expect(allStats).toHaveLength(3);
    });

    test('should update stats for a game type', () => {
      db.prepare('UPDATE stats SET wins=?, losses=?, win_streak=?, max_win_streak=?, total_score=? WHERE game_type=?')
        .run(5, 3, 2, 4, 100, 'mahjong');

      const stat = db.prepare('SELECT * FROM stats WHERE game_type = ?').get('mahjong');
      expect(stat.wins).toBe(5);
      expect(stat.losses).toBe(3);
      expect(stat.win_streak).toBe(2);
      expect(stat.max_win_streak).toBe(4);
      expect(stat.total_score).toBe(100);
    });

    test('should return changes 0 when updating non-existent game type', () => {
      const result = db.prepare('UPDATE stats SET wins=?, losses=?, win_streak=?, max_win_streak=?, total_score=? WHERE game_type=?')
        .run(1, 1, 1, 1, 1, 'nonexistent');
      expect(result.changes).toBe(0);
    });

    test('should not affect other game types when updating one', () => {
      db.prepare('UPDATE stats SET wins=?, losses=?, win_streak=?, max_win_streak=?, total_score=? WHERE game_type=?')
        .run(10, 5, 3, 7, 500, 'mahjong');

      const landlord = db.prepare('SELECT * FROM stats WHERE game_type = ?').get('landlord');
      expect(landlord.wins).toBe(0);
      expect(landlord.losses).toBe(0);
      expect(landlord.total_score).toBe(0);
    });
  });

  describe('Games CRUD', () => {
    test('should insert a game record', () => {
      const result = db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'Player1', 'win', 100, 300);

      expect(result.changes).toBe(1);
      expect(result.lastInsertRowid).toBe(1);
      expect(db.data.games).toHaveLength(1);
      expect(db.data.games[0]).toMatchObject({
        id: 1,
        game_type: 'mahjong',
        player_name: 'Player1',
        result: 'win',
        score: 100,
        duration: 300
      });
    });

    test('should auto-increment game id', () => {
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P1', 'win', 100, 300);
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('landlord', 'P2', 'loss', 50, 200);

      expect(db.data.games[0].id).toBe(1);
      expect(db.data.games[1].id).toBe(2);
      expect(db.data.nextGameId).toBe(3);
    });

    test('should set created_at timestamp on insert', () => {
      const beforeInsert = new Date();
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P1', 'win', 100, 300);
      const afterInsert = new Date();

      const game = db.data.games[0];
      const createdAt = new Date(game.created_at);
      expect(createdAt.getTime()).toBeGreaterThanOrEqual(beforeInsert.getTime());
      expect(createdAt.getTime()).toBeLessThanOrEqual(afterInsert.getTime());
    });

    test('should query games by type', () => {
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P1', 'win', 100, 300);
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('landlord', 'P2', 'loss', 50, 200);
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P3', 'win', 200, 400);

      const mahjongGames = db.prepare('SELECT * FROM games WHERE game_type = ?').all('mahjong');
      expect(mahjongGames).toHaveLength(2);
      expect(mahjongGames.every(g => g.game_type === 'mahjong')).toBe(true);
    });

    test('should return all games with SELECT * FROM games', () => {
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P1', 'win', 100, 300);
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('landlord', 'P2', 'loss', 50, 200);

      const allGames = db.prepare('SELECT * FROM games').all();
      expect(allGames).toHaveLength(2);
    });

    test('should count games by type', () => {
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P1', 'win', 100, 300);
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P2', 'loss', 50, 200);
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('landlord', 'P3', 'win', 80, 150);

      const mahjongCount = db.prepare('SELECT COUNT(*) as count FROM games WHERE game_type = ?').get('mahjong');
      expect(mahjongCount).toEqual({ count: 2 });

      const landlordCount = db.prepare('SELECT COUNT(*) as count FROM games WHERE game_type = ?').get('landlord');
      expect(landlordCount).toEqual({ count: 1 });
    });

    test('should support pagination with LIMIT and OFFSET', () => {
      const baseTime = new Date('2024-06-01T12:00:00.000Z');
      for (let i = 0; i < 5; i++) {
        db.data.games.push({
          id: i + 1,
          game_type: 'mahjong',
          player_name: `P${i}`,
          result: 'win',
          score: i * 10,
          duration: 100 + i,
          created_at: new Date(baseTime.getTime() + i * 60000).toISOString()
        });
      }
      db.data.nextGameId = 6;
      db.save();

      const page1 = db.prepare('SELECT * FROM games WHERE game_type = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
        .all('mahjong', 2, 0);
      expect(page1).toHaveLength(2);

      const page2 = db.prepare('SELECT * FROM games WHERE game_type = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
        .all('mahjong', 2, 2);
      expect(page2).toHaveLength(2);

      const page3 = db.prepare('SELECT * FROM games WHERE game_type = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
        .all('mahjong', 2, 4);
      expect(page3).toHaveLength(1);
    });

    test('should order games by created_at DESC in paginated query', () => {
      const baseTime = new Date('2024-01-01T00:00:00.000Z');
      for (let i = 0; i < 3; i++) {
        db.data.games.push({
          id: i + 1,
          game_type: 'mahjong',
          player_name: `P${i}`,
          result: 'win',
          score: i * 10,
          duration: 100,
          created_at: new Date(baseTime.getTime() + i * 60000).toISOString()
        });
      }
      db.data.nextGameId = 4;
      db.save();

      const games = db.prepare('SELECT * FROM games WHERE game_type = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
        .all('mahjong', 10, 0);
      expect(games[0].player_name).toBe('P2');
      expect(games[1].player_name).toBe('P1');
      expect(games[2].player_name).toBe('P0');
    });

    test('should return empty array for paginated query with offset beyond data', () => {
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P1', 'win', 100, 300);

      const result = db.prepare('SELECT * FROM games WHERE game_type = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
        .all('mahjong', 10, 100);
      expect(result).toEqual([]);
    });
  });

  describe('Data Persistence', () => {
    test('should persist data to file after save', () => {
      db.data.settings.player_name = 'PersistenceTest';
      db.save();

      const fileContent = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
      expect(fileContent.settings.player_name).toBe('PersistenceTest');
    });

    test('should reload persisted data correctly after load', () => {
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P1', 'win', 100, 300);
      db.prepare('UPDATE stats SET wins=?, losses=?, win_streak=?, max_win_streak=?, total_score=? WHERE game_type=?')
        .run(5, 3, 2, 4, 100, 'mahjong');

      db.load();

      expect(db.data.games).toHaveLength(1);
      expect(db.data.games[0].game_type).toBe('mahjong');
      expect(db.data.stats.mahjong.wins).toBe(5);
      expect(db.data.stats.mahjong.losses).toBe(3);
    });

    test('should auto-save on INSERT INTO games', () => {
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P1', 'win', 100, 300);

      const fileContent = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
      expect(fileContent.games).toHaveLength(1);
      expect(fileContent.games[0].game_type).toBe('mahjong');
    });

    test('should auto-save on UPDATE stats', () => {
      db.prepare('UPDATE stats SET wins=?, losses=?, win_streak=?, max_win_streak=?, total_score=? WHERE game_type=?')
        .run(7, 2, 5, 6, 300, 'landlord');

      const fileContent = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
      expect(fileContent.stats.landlord.wins).toBe(7);
    });

    test('should auto-save on UPDATE settings', () => {
      db.prepare('UPDATE settings SET ai_difficulty=?, sound_enabled=?, game_speed=?, player_name=? WHERE id=1')
        .run('hard', 1, 2, 'AutoSavePlayer');

      const fileContent = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
      expect(fileContent.settings.ai_difficulty).toBe('hard');
      expect(fileContent.settings.player_name).toBe('AutoSavePlayer');
    });
  });

  describe('Error Handling', () => {
    test('should recover from corrupt JSON file with default data', () => {
      fs.writeFileSync(dbFile, '{ invalid json content }}}', 'utf8');
      db.load();

      expect(db.data).toBeDefined();
      expect(db.data.games).toEqual([]);
      expect(db.data.settings).toEqual({
        id: 1,
        ai_difficulty: 'medium',
        sound_enabled: 1,
        game_speed: 1,
        player_name: '玩家'
      });
      expect(db.data.nextGameId).toBe(1);
    });

    test('should save default data to disk after recovering from corrupt file', () => {
      fs.writeFileSync(dbFile, 'not json at all!!!', 'utf8');
      db.load();

      const fileContent = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
      expect(fileContent.games).toEqual([]);
      expect(fileContent.settings.player_name).toBe('玩家');
    });

    test('should recover from empty file', () => {
      fs.writeFileSync(dbFile, '', 'utf8');
      db.load();

      expect(db.data).toBeDefined();
      expect(db.data.games).toEqual([]);
    });
  });

  describe('Edge Cases', () => {
    test('should return empty array when no games exist', () => {
      const games = db.prepare('SELECT * FROM games').all();
      expect(games).toEqual([]);
    });

    test('should return null for non-existent game type stats', () => {
      const stat = db.prepare('SELECT * FROM stats WHERE game_type = ?').get('chess');
      expect(stat).toBeNull();
    });

    test('should return empty array for games of non-existent type', () => {
      const games = db.prepare('SELECT * FROM games WHERE game_type = ?').all('chess');
      expect(games).toEqual([]);
    });

    test('should return count 0 for non-existent game type', () => {
      const result = db.prepare('SELECT COUNT(*) as count FROM games WHERE game_type = ?').get('chess');
      expect(result).toEqual({ count: 0 });
    });

    test('should handle multiple sequential operations correctly', () => {
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P1', 'win', 100, 300);
      db.prepare('UPDATE stats SET wins=?, losses=?, win_streak=?, max_win_streak=?, total_score=? WHERE game_type=?')
        .run(1, 0, 1, 1, 100, 'mahjong');
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P1', 'loss', 0, 200);
      db.prepare('UPDATE stats SET wins=?, losses=?, win_streak=?, max_win_streak=?, total_score=? WHERE game_type=?')
        .run(1, 1, 0, 1, 100, 'mahjong');

      expect(db.data.games).toHaveLength(2);
      expect(db.data.stats.mahjong.wins).toBe(1);
      expect(db.data.stats.mahjong.losses).toBe(1);
      expect(db.data.stats.mahjong.win_streak).toBe(0);
    });

    test('should not modify returned array from all() when mutating result', () => {
      db.prepare('INSERT INTO games (game_type, player_name, result, score, duration) VALUES (?,?,?,?,?)')
        .run('mahjong', 'P1', 'win', 100, 300);

      const games = db.prepare('SELECT * FROM games').all();
      games.push({ id: 999, game_type: 'fake' });

      const gamesAgain = db.prepare('SELECT * FROM games').all();
      expect(gamesAgain).toHaveLength(1);
    });

    test('exec should not throw for CREATE TABLE statements', () => {
      expect(() => {
        db.exec('CREATE TABLE test (id INTEGER PRIMARY KEY); CREATE TABLE test2 (id INTEGER)');
      }).not.toThrow();
    });

    test('pragma should not throw', () => {
      expect(() => {
        db.pragma('journal_mode=WAL');
      }).not.toThrow();
    });

    test('prepare get should return null for unrecognized SQL', () => {
      const result = db.prepare('SELECT * FROM unknown_table').get();
      expect(result).toBeNull();
    });

    test('prepare all should return empty array for unrecognized SQL', () => {
      const result = db.prepare('SELECT * FROM unknown_table').all();
      expect(result).toEqual([]);
    });

    test('prepare run should return changes 0 for unrecognized SQL', () => {
      const result = db.prepare('DELETE FROM unknown_table').run();
      expect(result).toEqual({ changes: 0 });
    });
  });
});
