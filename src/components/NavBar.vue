<template>
  <nav class="navbar">
    <router-link to="/" class="navbar-brand">
      <span class="brand-icon">✈</span>
      <span class="brand-text">{{ t('nav.brand') }}</span>
    </router-link>
    <div class="navbar-actions">
      <button class="ann-trigger" @click="openAnnouncement" title="公告">📢</button>
      <button class="lang-switch" @click="toggleLocale">
        {{ locale === 'zh' ? 'EN' : '中文' }}
      </button>
      <template v-if="loggedIn">
        <router-link to="/?create=1" class="btn btn-primary">
          <span>+</span> {{ t('nav.newTrip') }}
        </router-link>
        <button class="btn btn-outline" @click="handleLogout">
          {{ t('nav.logout') }}
        </button>
      </template>
      <router-link v-else to="/login" class="btn btn-outline">
        {{ t('nav.login') }}
      </router-link>
    </div>
  </nav>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useI18n } from '../i18n'
import { loggedIn, clearToken } from '../stores/auth'
import { openAnnouncement } from '../stores/announcement'

const { t, locale, setLocale } = useI18n()
const router = useRouter()

function toggleLocale() {
  setLocale(locale.value === 'zh' ? 'en' : 'zh')
}

function handleLogout() {
  clearToken()
  router.push('/')
}
</script>

<style scoped>
.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 28px;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(229, 231, 235, 0.5);
  position: sticky;
  top: 0;
  z-index: 100;
}

.navbar-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.2rem;
  font-weight: 700;
  letter-spacing: -0.3px;
}

.brand-icon {
  font-size: 1.3rem;
}

.brand-text {
  background: linear-gradient(135deg, #0ea5e9, #6366f1);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.navbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.lang-switch {
  padding: 5px 12px;
  border-radius: var(--radius-sm);
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-secondary);
  background: var(--border-light);
  letter-spacing: 0.3px;
  transition: all 0.15s;
}

.lang-switch:hover {
  background: var(--border);
  color: var(--text-primary);
}

.ann-trigger {
  padding: 5px 8px;
  border-radius: var(--radius-sm);
  background: var(--border-light);
  font-size: 0.95rem;
  transition: background 0.15s;
}

.ann-trigger:hover {
  background: var(--border);
}
</style>
