<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="visible" class="ann-backdrop" @click.self="close">
        <div class="ann-modal">
          <div class="ann-header">
            <span class="ann-icon">📢</span>
            <h2 class="ann-title">公告</h2>
          </div>
          <div class="ann-body">
            <p v-for="(line, i) in lines" :key="i">
              <template v-if="line.startsWith('Email:')">
                联系邮箱：<a :href="`mailto:${line.split(':')[1].trim()}`">{{ line.split(':')[1].trim() }}</a>
              </template>
              <template v-else>{{ line }}</template>
            </p>
          </div>
          <div class="ann-footer">
            <button class="ann-btn ann-btn-mute" @click="muteToday">今日不再提醒</button>
            <button class="ann-btn ann-btn-close" @click="close">关闭</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { announcementVisible } from '../stores/announcement'

const visible = announcementVisible
const rawText = ref('')
const MUTE_KEY = 'announcement_muted_date'
const CLOSED_KEY = 'ann_closed'

const lines = computed(() =>
  rawText.value.split('\n').map(l => l.trim()).filter(Boolean)
)

onMounted(async () => {
  rawText.value = await fetch('/公告.txt').then(r => r.text()).catch(() => '')
  if (sessionStorage.getItem(CLOSED_KEY)) return
  if (localStorage.getItem(MUTE_KEY) === new Date().toDateString()) return
  visible.value = true
})

function close() {
  sessionStorage.setItem(CLOSED_KEY, '1')
  visible.value = false
}

function muteToday() {
  localStorage.setItem(MUTE_KEY, new Date().toDateString())
  sessionStorage.setItem(CLOSED_KEY, '1')
  visible.value = false
}
</script>

<style scoped>
.ann-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.52);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
  backdrop-filter: blur(4px);
}

.ann-modal {
  background: #fff;
  border-radius: 20px;
  max-width: 480px;
  width: 100%;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}

.ann-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 24px 28px 0;
}

.ann-icon {
  font-size: 1.6rem;
}

.ann-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.3px;
}

.ann-body {
  padding: 16px 28px 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ann-body p {
  font-size: 0.92rem;
  color: var(--text-secondary);
  line-height: 1.7;
}

.ann-body a {
  color: var(--accent);
  font-weight: 500;
}

.ann-body a:hover {
  text-decoration: underline;
}

.ann-footer {
  display: flex;
  gap: 10px;
  padding: 16px 28px 24px;
  border-top: 1px solid var(--border-light);
  justify-content: flex-end;
}

.ann-btn {
  padding: 9px 20px;
  border-radius: 50px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  border: none;
  transition: all 0.18s ease;
}

.ann-btn-mute {
  background: var(--border-light);
  color: var(--text-secondary);
}

.ann-btn-mute:hover {
  background: var(--border);
  color: var(--text-primary);
}

.ann-btn-close {
  background: linear-gradient(135deg, #0ea5e9, #0284c7);
  color: #fff;
  box-shadow: 0 2px 10px rgba(14, 165, 233, 0.3);
}

.ann-btn-close:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(14, 165, 233, 0.38);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}

.fade-enter-active .ann-modal,
.fade-leave-active .ann-modal {
  transition: transform 0.25s ease, opacity 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-from .ann-modal,
.fade-leave-to .ann-modal {
  transform: scale(0.95) translateY(8px);
  opacity: 0;
}
</style>
