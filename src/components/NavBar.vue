<template>
  <header ref="header" class="navbar" @keydown.esc="closeMenu">
    <nav class="nav-inner" :aria-label="t('nav.main')">
      <router-link to="/" class="navbar-brand">
        <span class="brand-icon"><Icon name="plane" /></span>
        <span class="brand-copy"><strong>{{ t('nav.brand') }}</strong></span>
      </router-link>
      <button ref="menuButton" class="mobile-toggle" :aria-label="menuOpen ? t('nav.closeMenu') : t('nav.openMenu')" :aria-expanded="menuOpen" aria-controls="navigation-actions" @click="menuOpen = !menuOpen"><span>{{ t('nav.menu') }}</span><Icon :name="menuOpen ? 'close' : 'menu'" /></button>
      <div id="navigation-actions" class="navbar-actions" :class="{ 'is-open': menuOpen }">
        <router-link to="/" class="nav-home" :aria-current="route.name === 'Home' ? 'page' : undefined"><Icon name="compass" />{{ t('nav.journeys') }}</router-link>
        <button class="nav-action" @click="openAnnouncement(); menuOpen = false"><Icon name="bell" /><span>{{ t('nav.announcement') }}</span></button>
        <button class="lang-switch nav-action" @click="toggleLocale" :aria-label="t('nav.switchLanguage')"><Icon name="globe" /><span>{{ locale === 'zh' ? 'EN' : '中文' }}</span></button>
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
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from '../i18n'
import { loggedIn, clearToken } from '../stores/auth'
import { openAnnouncement } from '../stores/announcement'
import Icon from './Icon.vue'
const { t, locale, setLocale } = useI18n()
const router = useRouter()
const route = useRoute()
const menuOpen = ref(false), header = ref(null), menuButton = ref(null)
function toggleLocale() { setLocale(locale.value === 'zh' ? 'en' : 'zh') }
function closeMenu() { if (menuOpen.value) { menuOpen.value = false; menuButton.value?.focus() } }
function onOutside(event) { if (!header.value?.contains(event.target)) menuOpen.value = false }
function handleLogout() { menuOpen.value = false; clearToken(); router.push('/') }
watch(() => route.fullPath, () => { menuOpen.value = false })
onMounted(() => document.addEventListener('pointerdown', onOutside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside))
</script>
<style scoped>
.navbar { position: sticky; top: 0; z-index: 100; background: var(--bg-primary); border-bottom: 1px solid var(--border); }
.nav-inner { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 24px; max-width: 1328px; min-height: 80px; margin: auto; padding: 14px 32px; }
.navbar-brand { display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
.brand-icon { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 12px; background: var(--accent); color: white; }
.brand-icon .icon { width: 23px; height: 23px; }
.brand-copy strong { font-family: var(--font-display); font-size: 1.2rem; letter-spacing: .04em; font-weight: 600; }
.navbar-actions { display: flex; align-items: center; gap: 10px; }
.nav-home, .nav-action { display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 44px; padding: 10px 14px; border-radius: var(--radius-sm); font-size: .875rem; transition: background .2s; }
.nav-home { color: var(--text-secondary); }
.nav-home[aria-current] { background: var(--accent-light); color: var(--accent); font-weight: 600; }
.nav-action { color: var(--text-secondary); }
.nav-action:hover, .nav-home:hover { background: var(--accent-light); }
.nav-home .icon, .nav-action .icon { width: 18px; height: 18px; }
.mobile-toggle { display: none; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 8px 12px; border: 1px solid var(--control-border); border-radius: var(--radius-sm); font-size: .875rem; }
@media (max-width: 1000px) {
  .nav-inner { gap: 16px; padding-inline: 24px; }
  .navbar-actions { gap: 6px; }
  .nav-home, .nav-action { padding-inline: 10px; }
  .nav-home .icon { display: none; }
}
@media (max-width: 800px) {
  .nav-inner { min-height: 72px; padding: 12px 20px; }
  .brand-icon { width: 38px; height: 38px; border-radius: 10px; }
  .brand-copy strong { font-size: 1.125rem; }
  .mobile-toggle { display: inline-flex; }
  .navbar-actions { display: none; position: absolute; top: 100%; left: 12px; right: 12px; max-height: calc(100dvh - 88px); overflow-y: auto; padding: 16px; border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--bg-card); box-shadow: var(--shadow-lg); grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .navbar-actions.is-open { display: grid; }
  .nav-home { grid-column: 1 / -1; justify-content: flex-start; }
  .nav-home .icon { display: block; }
  .nav-action { justify-content: flex-start; }
  .nav-login, .nav-create, .nav-logout { grid-column: 1 / -1; }
}
</style>
