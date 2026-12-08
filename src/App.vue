<template>
  <div class="app">
    <a class="skip-link" href="#main-content">{{ t('common.skip') }}</a>
    <NavBar />
    <main id="main-content" class="main-content" tabindex="-1">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in"><component :is="Component" /></transition>
      </router-view>
    </main>
    <footer class="site-footer">
      <router-link to="/" class="footer-brand"><Icon name="plane" /> {{ t('nav.brand') }}</router-link>
      <p>{{ t('footer.note') }}</p>
      <span class="footer-sign">MADE OF LITTLE MOMENTS</span>
    </footer>
    <Announcement />
    <Toast />
    <ConfirmDialog />
  </div>
</template>
<script setup>
import NavBar from './components/NavBar.vue'
import Toast from './components/Toast.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import Announcement from './components/Announcement.vue'
import Icon from './components/Icon.vue'
import { useI18n } from './i18n'
const { t } = useI18n()
</script>
<style scoped>
.app { min-height: 100vh; display: flex; flex-direction: column; }
.main-content { width: min(1280px, 100%); margin: 0 auto; padding: 32px 40px 80px; flex: 1; }
.site-footer { width: min(1200px, calc(100% - 80px)); margin: 0 auto; padding: 28px 0 32px; border-top: 1px solid var(--border); display: flex; align-items: center; gap: 30px; color: var(--text-secondary); font-size: 0.8125rem; }
.footer-brand { display: flex; align-items: center; gap: 9px; color: var(--text-primary); font-weight: 600; }
.footer-brand .icon { width: 17px; height: 17px; }
.footer-sign { margin-left: auto; letter-spacing: .12em; font-size: 0.75rem; }
.skip-link { position: fixed; top: -80px; left: 20px; z-index: 3000; background: var(--accent); color: #fff; padding: 12px; border-radius: 8px; }
.skip-link:focus { top: 10px; }
@media (max-width: 760px) { .main-content { padding: 20px 20px 48px; } .site-footer { width: calc(100% - 40px); flex-wrap: wrap; gap: 12px 24px; } .footer-sign { width: 100%; margin: 0; } }
</style>
