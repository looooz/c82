<template>
  <div class="settings-page">
    <el-card class="settings-card">
      <template #header>
        <div class="card-header">
          <el-icon :size="22"><Setting /></el-icon>
          <span>游戏设置</span>
        </div>
      </template>

      <el-form :model="form" label-width="120px" label-position="right">
        <el-form-item label="玩家昵称">
          <el-input v-model="form.player_name" placeholder="请输入玩家昵称" style="width: 300px" />
        </el-form-item>

        <el-form-item label="AI难度">
          <el-radio-group v-model="form.ai_difficulty">
            <el-radio value="easy">
              <span class="difficulty-label">
                <el-icon color="#67c23a"><Smile /></el-icon>
                简单
              </span>
              <span class="difficulty-desc">适合新手，AI随机出牌</span>
            </el-radio>
            <el-radio value="medium">
              <span class="difficulty-label">
                <el-icon color="#e6a23c"><Meh /></el-icon>
                中等
              </span>
              <span class="difficulty-desc">有一定策略，AI优先打孤张</span>
            </el-radio>
            <el-radio value="hard">
              <span class="difficulty-label">
                <el-icon color="#f56c6c"><Frowning /></el-icon>
                困难
              </span>
              <span class="difficulty-desc">高手模式，AI记牌算牌</span>
            </el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="游戏速度">
          <el-slider 
            v-model="form.game_speed" 
            :min="0.5" 
            :max="2" 
            :step="0.25"
            :format-tooltip="formatSpeed"
            style="width: 300px"
          />
          <span class="speed-text">{{ form.game_speed }}x</span>
        </el-form-item>

        <el-form-item label="音效">
          <el-switch 
            v-model="form.sound_enabled" 
            :active-value="1" 
            :inactive-value="0"
            active-text="开启"
            inactive-text="关闭"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="saveSettings" :loading="saving">
            <el-icon><Check /></el-icon>
            保存设置
          </el-button>
          <el-button @click="resetSettings">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="about-card" style="margin-top: 24px;">
      <template #header>
        <div class="card-header">
          <el-icon :size="22"><InfoFilled /></el-icon>
          <span>关于平台</span>
        </div>
      </template>
      <div class="about-content">
        <p><strong>棋牌AI对战平台 v1.0</strong></p>
        <p>集合多种经典棋牌游戏的人机对战平台</p>
        <ul>
          <li>四川麻将 - 血战到底，三人对战</li>
          <li>斗地主 - 经典玩法，叫地主抢地主</li>
          <li>狼人杀 - 6人局，角色扮演推理</li>
        </ul>
        <p class="tip">提示：所有战绩和设置数据均保存在本地。</p>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { settingsApi } from '@/api'
import { useSettingsStore } from '@/stores/settings'

const settingsStore = useSettingsStore()
const saving = ref(false)

const defaultForm = {
  player_name: '玩家',
  ai_difficulty: 'medium',
  game_speed: 1,
  sound_enabled: 1
}

const form = ref({ ...defaultForm })

const formatSpeed = (value) => {
  return `${value}x 速度`
}

const fetchSettings = async () => {
  try {
    const data = await settingsApi.getSettings()
    form.value = { ...data }
  } catch (error) {
    console.error('获取设置失败:', error)
  }
}

const saveSettings = async () => {
  saving.value = true
  try {
    await settingsApi.updateSettings(form.value)
    await settingsStore.fetchSettings()
    ElMessage.success('设置保存成功')
  } catch (error) {
    ElMessage.error('保存失败，请重试')
  } finally {
    saving.value = false
  }
}

const resetSettings = () => {
  form.value = { ...defaultForm }
  ElMessage.info('已重置为默认设置')
}

onMounted(() => {
  fetchSettings()
})
</script>

<style scoped>
.settings-page {
  max-width: 700px;
  margin: 0 auto;
}

.settings-card,
.about-card {
  border-radius: 12px;
  border: none;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: 600;
}

:deep(.el-radio) {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin-right: 30px;
  height: auto;
  padding: 12px 16px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  transition: all 0.3s;
}

:deep(.el-radio.is-checked) {
  border-color: #409eff;
  background: #ecf5ff;
}

.difficulty-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 500;
  margin-bottom: 4px;
}

.difficulty-desc {
  font-size: 12px;
  color: #909399;
  margin-left: 26px;
}

.speed-text {
  margin-left: 16px;
  font-size: 14px;
  color: #409eff;
  font-weight: 500;
}

.about-content {
  color: #606266;
  line-height: 1.8;
}

.about-content ul {
  margin: 12px 0;
  padding-left: 20px;
}

.about-content li {
  margin-bottom: 6px;
}

.tip {
  margin-top: 16px;
  padding: 10px 14px;
  background: #fdf6ec;
  border-radius: 6px;
  color: #e6a23c;
  font-size: 13px;
}
</style>
