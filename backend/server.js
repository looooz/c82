const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = require('./database');
const statsRouter = require('./routes/stats');
const settingsRouter = require('./routes/settings');
const gamesRouter = require('./routes/games');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/stats', statsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/games', gamesRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '棋牌游戏后端服务运行正常' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`🚀 后端服务运行在 http://localhost:${PORT}`);
});

module.exports = app;
