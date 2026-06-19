<template>
  <nav class="navbar">
    <router-link to="/" class="navbar-brand">
      <span class="brand-icon">&#9992;</span>
      <span class="brand-text">{{ t('nav.brand') }}</span>
    </router-link>
    <div class="navbar-actions">
      <button class="lang-switch" @click="toggleLocale">
        {{ locale === 'zh' ? t('lang.en') : t('lang.zh') }}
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
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '../i18n'
import { isLoggedIn, clearToken } from '../stores/auth'

const { t, locale, setLocale } = useI18n()
const router = useRouter()

const loggedIn = computed(() => isLoggedIn())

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
  padding: 16px 24px;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(229, 231, 235, 0.6);
  position: sticky;
  top: 0;
  z-index: 100;
}

.navbar-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-primary);
}

.brand-icon {
  font-size: 1.4rem;
}

.navbar-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.lang-switch {
  padding: 6px 14px;
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--text-secondary);
  background: var(--border-light);
  transition: all 0.15s;
}

.lang-switch:hover {
  background: var(--border);
  color: var(--text-primary);
}
</style>
