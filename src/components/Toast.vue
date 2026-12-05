<template>
  <teleport to="body">
    <div class="toast-wrap" role="status" aria-live="polite" aria-atomic="false">
      <transition-group name="toast" tag="div" class="toast-list">
        <div v-for="t in toasts" :key="t.id" :class="['toast-item', `toast-${t.type}`]">
          {{ t.message }}
        </div>
      </transition-group>
    </div>
  </teleport>
</template>

<script setup>
import { toasts } from '../stores/toast'
</script>

<style scoped>
.toast-wrap {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 9999;
  pointer-events: none;
  max-width: calc(100vw - 32px);
}

.toast-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.toast-item {
  padding: 12px 18px;
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  font-weight: 500;
  box-shadow: var(--shadow-lg);
  max-width: 320px;
  word-break: break-word;
}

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
