<template>
  <teleport :to="activeDialog || 'body'">
    <div class="toast-wrap" :class="{ 'in-lightbox': activeDialog?.classList.contains('lightbox') }" :aria-label="t('feedback.notifications')">
      <transition-group name="toast" tag="div" class="toast-list">
        <div v-for="item in toasts" :key="item.id" :class="['toast-item', `toast-${item.type}`]" :role="item.type === 'error' ? 'alert' : 'status'" @mouseenter="pauseToast(item.id)" @mouseleave="resumeToast(item.id)" @focusin="pauseToast(item.id)" @focusout="resumeToast(item.id)">
          <span class="toast-symbol" aria-hidden="true">{{ item.type === 'error' ? '!' : '✓' }}</span>
          <span class="toast-message">{{ item.message }}</span>
          <button type="button" class="toast-dismiss" :aria-label="t('common.close')" @click="dismissToast(item.id)"><Icon name="close" /></button>
        </div>
      </transition-group>
    </div>
  </teleport>
</template>

<script setup>
import { toasts, dismissToast, pauseToast, resumeToast } from '../stores/toast'
import { activeDialog } from '../stores/dialogs'
import { useI18n } from '../i18n'
import Icon from './Icon.vue'
const { t } = useI18n()
</script>

<style scoped>
.toast-wrap {
  position: fixed;
  bottom: max(20px, env(safe-area-inset-bottom));
  right: 20px;
  z-index: 9999;
  pointer-events: none;
  width: min(440px, calc(100vw - 40px));
  font-family: var(--font-sans);
  letter-spacing: normal;
  text-align: left;
}

.toast-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.toast-wrap.in-lightbox {
  top: max(76px, calc(env(safe-area-inset-top) + 64px));
  bottom: auto;
}

.toast-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px;
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  font-weight: 500;
  box-shadow: var(--shadow-lg);
  width: 100%;
  overflow-wrap: anywhere;
  pointer-events: auto;
}
.toast-message { flex: 1; min-width: 0; padding-top: 8px; line-height: 1.7; }
.toast-symbol { display: grid; place-items: center; width: 24px; height: 24px; border: 1px solid currentColor; border-radius: 50%; margin-top: 8px; flex-shrink: 0; }
.toast-dismiss { display: grid; place-items: center; width: 44px; height: 44px; flex-shrink: 0; border-radius: 8px; color: inherit; }
.toast-dismiss:hover { background: rgb(0 0 0 / 6%); }

.toast-success {
  background: #ecfdf5;
  color: #065f46;
  border-left: 3px solid var(--success);
}

.toast-error {
  background: #fef2f2;
  color: #991b1b;
  border-left: 3px solid var(--danger);
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.28s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(16px);
}
</style>
