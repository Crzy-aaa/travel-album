<template>
  <Modal :show="visible" :title="t('announcement.title')" @close="visible = false">
    <div class="letter-mark" aria-hidden="true"><Icon name="plane" /></div>
    <div class="letter-copy">
      <p v-for="(line, i) in lines" :key="i"><template v-if="line.startsWith('Email:')">{{ t('announcement.contact') }}<a :href="`mailto:${line.slice(6).trim()}`">{{ line.slice(6).trim() }}</a></template><template v-else>{{ line }}</template></p>
      <p v-if="!lines.length">{{ t('announcement.empty') }}</p>
    </div>
    <template #footer><button class="btn btn-ghost" @click="muteToday">{{ t('announcement.mute') }}</button><button class="btn btn-primary" @click="visible = false">{{ t('common.close') }}</button></template>
  </Modal>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { announcementVisible } from '../stores/announcement'
import { useI18n } from '../i18n'
import Modal from './Modal.vue'
import Icon from './Icon.vue'
const { t } = useI18n()
const visible = announcementVisible
const rawText = ref('')
const MUTE_KEY = 'announcement_muted_date'
const SESSION_KEY = 'ann_shown'
const lines = computed(() => rawText.value.split('\n').map(line => line.trim()).filter(Boolean))
onMounted(async () => {
  try {
    const response = await fetch('/公告.txt')
    if (!response.ok) return
    rawText.value = await response.text()
    if (!rawText.value.trim() || rawText.value.trimStart().startsWith('<')) { rawText.value = ''; return }
    if (sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(MUTE_KEY) === new Date().toDateString()) return
    sessionStorage.setItem(SESSION_KEY, '1')
    visible.value = true
  } catch { /* The announcement can still be opened manually. */ }
})
function muteToday() { localStorage.setItem(MUTE_KEY, new Date().toDateString()); visible.value = false }
</script>
<style scoped>
.letter-mark { display: grid; place-items: center; width: 52px; height: 52px; margin-bottom: 20px; border-radius: 50%; background: var(--accent-light); color: var(--accent); transform: rotate(-8deg); }
.letter-copy { display: grid; gap: 17px; color: var(--text-secondary); font-size: .86rem; line-height: 1.95; overflow-wrap: anywhere; }
.letter-copy a { color: var(--accent); text-decoration: underline; text-underline-offset: 4px; }
</style>
