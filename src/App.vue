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
.main-content { width: min(1328px, 100%); margin: 0 auto; padding: 24px 32px 72px; flex: 1; }
.site-footer { width: min(1264px, calc(100% - 64px)); margin: 0 auto; padding: 24px 0 32px; border-top: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; gap: 16px 30px; color: var(--text-secondary); font-size: .875rem; }
.footer-brand { display: flex; align-items: center; gap: 9px; color: var(--text-primary); font-weight: 600; }
.footer-brand .icon { width: 17px; height: 17px; }
.skip-link { position: fixed; top: -80px; left: 20px; z-index: 3000; background: var(--accent); color: #fff; padding: 12px; border-radius: 8px; }
.skip-link:focus { top: 10px; }
@media (max-width: 760px) { .main-content { padding: 16px 16px 48px; } .site-footer { width: calc(100% - 32px); flex-wrap: wrap; } }
</style>
