<template>
  <header class="navbar">
    <nav class="nav-inner" :aria-label="t('nav.main')">
      <router-link to="/" class="navbar-brand">
        <span class="brand-icon"><Icon name="plane" /></span>
        <span class="brand-copy"><strong>{{ t('nav.brand') }}</strong><small>A PERSONAL TRAVEL JOURNAL</small></span>
      </router-link>
      <div class="navbar-actions">
        <router-link to="/" class="nav-home" :class="{ active: route.name === 'Home' }">{{ t('nav.journeys') }}</router-link>
        <span class="nav-divider"></span>
        <button class="icon-btn" @click="openAnnouncement" :title="t('announcement.title')" :aria-label="t('announcement.title')"><Icon name="bell" /></button>
        <button class="lang-switch" @click="toggleLocale" :aria-label="t('nav.switchLanguage')"><Icon name="globe" /><span>{{ locale === 'zh' ? 'EN' : '中文' }}</span></button>
        <template v-if="loggedIn">
          <router-link to="/?create=1" class="btn btn-primary nav-create"><Icon name="plus" /><span>{{ t('nav.newTrip') }}</span></router-link>
          <button class="btn btn-ghost nav-logout" @click="handleLogout">{{ t('nav.logout') }}</button>
        </template>
        <router-link v-else to="/login" class="btn btn-outline nav-login"><Icon name="lock" /><span>{{ t('nav.login') }}</span></router-link>
      </div>
    </nav>
  </header>
</template>
<script setup>
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from '../i18n'
import { loggedIn, clearToken } from '../stores/auth'
import { openAnnouncement } from '../stores/announcement'
import Icon from './Icon.vue'
const { t, locale, setLocale } = useI18n()
const router = useRouter()
const route = useRoute()
function toggleLocale() { setLocale(locale.value === 'zh' ? 'en' : 'zh') }
function handleLogout() { clearToken(); router.push('/') }
</script>
<style scoped>
.navbar { position: sticky; top: 0; z-index: 100; background: rgb(248 247 243 / 94%); backdrop-filter: blur(16px); border-bottom: 1px solid var(--border); }
.nav-inner { max-width: 1240px; min-height: 88px; padding: 14px 40px; margin: auto; display: flex; align-items: center; justify-content: space-between; gap: 20px; }
.navbar-brand { display: flex; gap: 13px; align-items: center; flex-shrink: 0; }
.brand-icon { display: grid; place-items: center; width: 40px; height: 40px; background: var(--accent); color: #fff; border-radius: 12px; transform: rotate(-7deg); }
.brand-icon .icon { width: 22px; height: 22px; }
.brand-copy { display: flex; flex-direction: column; gap: 1px; }
.brand-copy strong { font-family: var(--font-display); font-size: 1.1rem; letter-spacing: .04em; font-weight: 600; }
.brand-copy small { font-size: .53rem; letter-spacing: .16em; color: var(--text-secondary); }
.navbar-actions { display: flex; align-items: center; gap: 12px; }
.nav-home { font-size: .83rem; padding: 8px 4px; margin-right: 12px; border-bottom: 2px solid transparent; }
.nav-home.active { border-color: var(--orange); }
.nav-divider { height: 22px; width: 1px; background: var(--border); margin-right: 3px; }
.lang-switch { display: flex; gap: 6px; align-items: center; min-height: 40px; padding: 8px; font-size: .75rem; }
.lang-switch .icon { width: 17px; height: 17px; }
.nav-login { margin-left: 4px; font-size: .78rem; }
@media (max-width: 850px) { .nav-inner { padding: 14px 20px; } .nav-home, .nav-divider { display: none; } .navbar-actions { gap: 5px; } }
@media (max-width: 560px) { .nav-inner { min-height: 76px; gap: 8px; padding: 12px 16px; flex-wrap: wrap; } .brand-icon { width: 33px; height: 33px; border-radius: 9px; } .navbar-brand { gap: 8px; } .brand-copy strong { font-size: .94rem; } .brand-copy small { display: none; } .lang-switch .icon { display: none; } .nav-login, .nav-create { padding: 8px 11px; min-height: 38px; } .nav-login .icon { display: none; } .nav-create span { display: none; } .nav-create { width: 38px; } .nav-logout { padding: 8px; font-size: .75rem; } .icon-btn { width: 34px; height: 38px; } }
</style>
