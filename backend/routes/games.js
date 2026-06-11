const express = require('express');
const router = express.Router();

const games = [
  {
    id: 'mahjong',
    name: '四川麻将',
    description: '四川血战到底，缺一门玩法，三人对战',
    rules: [
      '万、条、筒三门牌，缺一门才能胡牌',
      '平胡、对对胡、清一色、七对等多种牌型',
      '三人AI对战，血战到底模式'
    ],
    status: 'available'
  },
  {
    id: 'landlord',
    name: '斗地主',
    description: '经典三人斗地主，叫地主抢地主',
    rules: [
      '经典三人斗地主玩法',
      '叫地主、抢地主机制',
      '单张、对子、三带、顺子、炸弹等多种牌型'
    ],
    status: 'available'
  },
  {
    id: 'werewolf',
    name: '狼人杀',
    description: '6人局狼人杀，角色扮演推理游戏',
    rules: [
      '6人局：2狼、1预言家、1女巫、2平民',
      '夜间行动、白天发言投票',
      '玩家扮演一个角色，其他为AI'
    ],
    status: 'available'
  }
];

router.get('/', (req, res) => {
  res.json(games);
});

router.get('/:gameId', (req, res) => {
  const { gameId } = req.params;
  const game = games.find(g => g.id === gameId);
  if (!game) {
    return res.status(404).json({ error: '游戏不存在' });
  }
  res.json(game);
});

module.exports = router;
