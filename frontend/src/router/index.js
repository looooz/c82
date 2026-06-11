import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/Home.vue'),
    meta: { title: '游戏大厅' }
  },
  {
    path: '/game/mahjong',
    name: 'Mahjong',
    component: () => import('@/views/games/Mahjong.vue'),
    meta: { title: '四川麻将' }
  },
  {
    path: '/game/landlord',
    name: 'Landlord',
    component: () => import('@/views/games/Landlord.vue'),
    meta: { title: '斗地主' }
  },
  {
    path: '/game/werewolf',
    name: 'Werewolf',
    component: () => import('@/views/games/Werewolf.vue'),
    meta: { title: '狼人杀' }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/Settings.vue'),
    meta: { title: '设置' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  document.title = `${to.meta.title || '棋牌AI对战平台'} - 棋牌AI对战平台`
  next()
})

export default router
