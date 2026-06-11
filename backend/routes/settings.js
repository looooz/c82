const express = require('express');
const router = express.Router();
const db = require('../database');

router.get('/', (req, res) => {
  const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
  res.json(settings);
});

router.put('/', (req, res) => {
  const { ai_difficulty, sound_enabled, game_speed, player_name } = req.body;

  const current = db.prepare('SELECT * FROM settings WHERE id = 1').get();

  const update = db.prepare(`
    UPDATE settings 
    SET ai_difficulty = ?, sound_enabled = ?, game_speed = ?, player_name = ?
    WHERE id = 1
  `);
  update.run(
    ai_difficulty ?? current.ai_difficulty,
    sound_enabled ?? current.sound_enabled,
    game_speed ?? current.game_speed,
    player_name ?? current.player_name
  );

  const updated = db.prepare('SELECT * FROM settings WHERE id = 1').get();
  res.json(updated);
});

module.exports = router;
