const express = require('express');
const router = express.Router();
const db = require('../database');

router.get('/', (req, res) => {
  const stats = db.prepare('SELECT * FROM stats').all();
  res.json(stats);
});

router.get('/:gameType', (req, res) => {
  const { gameType } = req.params;
  const stat = db.prepare('SELECT * FROM stats WHERE game_type = ?').get(gameType);
  if (!stat) {
    return res.status(404).json({ error: '游戏统计不存在' });
  }
  res.json(stat);
});

router.post('/record', (req, res) => {
  const { game_type, result, score = 0, duration = 0, player_name = '玩家' } = req.body;

  if (!game_type || !result) {
    return res.status(400).json({ error: '缺少必要参数' });
  }

  const insertGame = db.prepare(`
    INSERT INTO games (game_type, player_name, result, score, duration)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertGame.run(game_type, player_name, result, score, duration);

  const stat = db.prepare('SELECT * FROM stats WHERE game_type = ?').get(game_type);
  
  let wins = stat.wins;
  let losses = stat.losses;
  let winStreak = stat.win_streak;
  let maxWinStreak = stat.max_win_streak;
  let totalScore = stat.total_score + score;

  if (result === 'win') {
    wins += 1;
    winStreak += 1;
    if (winStreak > maxWinStreak) {
      maxWinStreak = winStreak;
    }
  } else {
    losses += 1;
    winStreak = 0;
  }

  const updateStat = db.prepare(`
    UPDATE stats 
    SET wins = ?, losses = ?, win_streak = ?, max_win_streak = ?, total_score = ?
    WHERE game_type = ?
  `);
  updateStat.run(wins, losses, winStreak, maxWinStreak, totalScore, game_type);

  res.json({ success: true, message: '战绩记录成功' });
});

router.get('/history/:gameType', (req, res) => {
  const { gameType } = req.params;
  const { limit = 20, offset = 0 } = req.query;
  
  const games = db.prepare(`
    SELECT * FROM games 
    WHERE game_type = ? 
    ORDER BY created_at DESC 
    LIMIT ? OFFSET ?
  `).all(gameType, parseInt(limit), parseInt(offset));

  const total = db.prepare('SELECT COUNT(*) as count FROM games WHERE game_type = ?').get(gameType);

  res.json({ games, total: total.count });
});

module.exports = router;
