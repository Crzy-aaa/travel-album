<template>
  <header ref="header" class="navbar" @keydown.esc="closeMenu">
    <nav class="nav-inner" :aria-label="t('nav.main')">
      <router-link to="/" class="navbar-brand">
        <span class="brand-icon"><Icon name="plane" /></span>
        <span class="brand-copy"><strong>{{ t('nav.brand') }}</strong><small>A PERSONAL TRAVEL JOURNAL</small></span>
      </router-link>
      <button ref="menuButton" class="mobile-toggle icon-btn" :aria-label="menuOpen ? t('nav.closeMenu') : t('nav.openMenu')" :aria-expanded="menuOpen" aria-controls="navigation-actions" @click="menuOpen = !menuOpen"><Icon :name="menuOpen ? 'close' : 'menu'" /></button>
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
.nav-inner { position: relative; max-width: 1280px; min-height: 88px; padding: 16px 40px; margin: auto; display: flex; align-items: center; justify-content: space-between; gap: 24px; }
.navbar-brand { display: flex; gap: 12px; align-items: center; flex-shrink: 0; }
.brand-icon { display: grid; place-items: center; width: 44px; height: 44px; background: var(--accent); color: #fff; border-radius: 13px; transform: rotate(-6deg); }
.brand-icon .icon { width: 23px; height: 23px; }
.brand-copy { display: flex; flex-direction: column; gap: 2px; }
.brand-copy strong { font-family: var(--font-display); font-size: 1.125rem; letter-spacing: .04em; font-weight: 600; }
.brand-copy small { font-size: .625rem; letter-spacing: .1em; color: var(--text-secondary); }
.navbar-actions { display: flex; align-items: center; gap: 12px; }
.nav-home, .nav-action { display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 44px; padding: 10px; font-size: .875rem; border-radius: 7px; }
.nav-home .icon { display: none; }
.nav-home[aria-current] { color: var(--accent); text-decoration: underline; text-underline-offset: 8px; text-decoration-color: var(--orange); }
.nav-action { color: var(--text-secondary); }
.nav-action:hover, .nav-home:hover { background: var(--accent-light); }
.nav-action .icon { width: 18px; height: 18px; }
.nav-login { font-size: .875rem; }
.mobile-toggle { display: none; }
@media (max-width: 1050px) { .nav-inner { gap: 16px; padding-inline: 24px; } .brand-copy small { display: none; } .navbar-actions { gap: 8px; } .nav-home, .nav-action { padding-inline: 8px; } }
@media (max-width: 760px) {
  .nav-inner { min-height: 76px; padding: 14px 20px; }
  .mobile-toggle { display: inline-flex; }
  .brand-icon { width: 38px; height: 38px; border-radius: 10px; }
  .navbar-actions { display: none; position: absolute; top: 100%; left: 0; right: 0; padding: 16px 20px 22px; background: var(--bg-primary); border-bottom: 1px solid var(--border); box-shadow: var(--shadow-md); grid-template-columns: 1fr 1fr; gap: 12px; }
  .navbar-actions.is-open { display: grid; }
  .nav-home { grid-column: 1 / -1; justify-content: flex-start; }
  .nav-home .icon { display: block; }
  .nav-action { justify-content: flex-start; }
  .nav-login, .nav-create { grid-column: 1 / -1; }
  .nav-logout { grid-column: 1 / -1; }
}
</style>
