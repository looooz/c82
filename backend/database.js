const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
const dbFile = path.join(dataDir, 'db.json');

class JsonDatabase {
  constructor() {
    this.data = null;
    this.init();
  }

  init() {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    if (!fs.existsSync(dbFile)) {
      this.data = {
        games: [],
        stats: {},
        settings: {
          id: 1,
          ai_difficulty: 'medium',
          sound_enabled: 1,
          game_speed: 1,
          player_name: '玩家'
        },
        nextGameId: 1
      };

      const gameTypes = ['mahjong', 'landlord', 'werewolf'];
      for (const type of gameTypes) {
        this.data.stats[type] = {
          id: type,
          game_type: type,
          wins: 0,
          losses: 0,
          win_streak: 0,
          max_win_streak: 0,
          total_score: 0
        };
      }

      this.save();
    } else {
      this.load();
    }
  }

  load() {
    try {
      const content = fs.readFileSync(dbFile, 'utf8');
      this.data = JSON.parse(content);
    } catch (err) {
      console.error('读取数据库文件失败:', err.message);
      this.data = {
        games: [],
        stats: {},
        settings: {
          id: 1,
          ai_difficulty: 'medium',
          sound_enabled: 1,
          game_speed: 1,
          player_name: '玩家'
        },
        nextGameId: 1
      };
      this.save();
    }
  }

  save() {
    try {
      fs.writeFileSync(dbFile, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('保存数据库文件失败:', err.message);
    }
  }

  prepare(sql) {
    const db = this;

    return {
      get(...params) {
        return db.executeGet(sql, params);
      },
      all(...params) {
        return db.executeAll(sql, params);
      },
      run(...params) {
        return db.executeRun(sql, params);
      }
    };
  }

  executeGet(sql, params) {
    sql = sql.trim();
    
    if (sql.startsWith('SELECT * FROM stats WHERE')) {
      const gameType = params[0];
      return this.data.stats[gameType] || null;
    }
    
    if (sql.startsWith('SELECT * FROM settings WHERE')) {
      return this.data.settings;
    }
    
    if (sql.startsWith('SELECT COUNT(*) as count FROM games WHERE')) {
      const gameType = params[0];
      const count = this.data.games.filter(g => g.game_type === gameType).length;
      return { count };
    }
    
    if (sql.startsWith('SELECT COUNT(*) as count FROM settings')) {
      return { count: 1 };
    }
    
    return null;
  }

  executeAll(sql, params) {
    sql = sql.trim();
    
    if (sql.startsWith('SELECT * FROM stats')) {
      return Object.values(this.data.stats);
    }
    
    if (sql.startsWith('SELECT * FROM games')) {
      const gameTypeMatch = sql.match(/WHERE game_type = \?/);
      if (gameTypeMatch) {
        const gameType = params[0];
        const limitMatch = sql.match(/LIMIT \?/);
        const offsetMatch = sql.match(/OFFSET \?/);
        
        let games = this.data.games.filter(g => g.game_type === gameType);
        games = games.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        
        if (limitMatch && offsetMatch) {
          const limitIndex = params.length - 2;
          const offsetIndex = params.length - 1;
          const limit = params[limitIndex];
          const offset = params[offsetIndex];
          games = games.slice(offset, offset + limit);
        }
        
        return games;
      }
      
      return [...this.data.games];
    }
    
    return [];
  }

  executeRun(sql, params) {
    sql = sql.trim();
    
    if (sql.startsWith('INSERT INTO games')) {
      const game = {
        id: this.data.nextGameId++,
        game_type: params[0],
        player_name: params[1],
        result: params[2],
        score: params[3],
        duration: params[4],
        created_at: new Date().toISOString()
      };
      this.data.games.push(game);
      this.save();
      return { changes: 1, lastInsertRowid: game.id };
    }
    
    if (sql.startsWith('UPDATE stats')) {
      const gameType = params[5];
      if (this.data.stats[gameType]) {
        this.data.stats[gameType].wins = params[0];
        this.data.stats[gameType].losses = params[1];
        this.data.stats[gameType].win_streak = params[2];
        this.data.stats[gameType].max_win_streak = params[3];
        this.data.stats[gameType].total_score = params[4];
        this.save();
        return { changes: 1 };
      }
      return { changes: 0 };
    }
    
    if (sql.startsWith('INSERT OR IGNORE INTO stats')) {
      const gameType = params[0];
      if (!this.data.stats[gameType]) {
        this.data.stats[gameType] = {
          id: gameType,
          game_type: gameType,
          wins: 0,
          losses: 0,
          win_streak: 0,
          max_win_streak: 0,
          total_score: 0
        };
        this.save();
        return { changes: 1 };
      }
      return { changes: 0 };
    }
    
    if (sql.startsWith('UPDATE settings')) {
      this.data.settings.ai_difficulty = params[0];
      this.data.settings.sound_enabled = params[1];
      this.data.settings.game_speed = params[2];
      this.data.settings.player_name = params[3];
      this.save();
      return { changes: 1 };
    }
    
    if (sql.startsWith('INSERT INTO settings')) {
      this.save();
      return { changes: 1 };
    }
    
    return { changes: 0 };
  }

  exec(sql) {
    const statements = sql.split(';').map(s => s.trim()).filter(s => s.length > 0);
    for (const stmt of statements) {
      if (stmt.startsWith('CREATE TABLE')) {
        continue;
      }
    }
  }

  pragma(statement) {
  }
}

const db = new JsonDatabase();

module.exports = db;
