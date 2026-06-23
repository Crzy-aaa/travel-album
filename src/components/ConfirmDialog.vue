<template>
  <teleport to="body">
    <transition name="modal">
      <div v-if="confirmState" class="confirm-overlay" @click.self="handle(false)">
        <div class="confirm-box">
          <p class="confirm-msg">{{ confirmState.message }}</p>
          <div class="confirm-actions">
            <button class="btn btn-outline" @click="handle(false)">取消</button>
            <button class="btn btn-danger" @click="handle(true)">{{ confirmState.okText }}</button>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script setup>
import { confirmState } from '../stores/confirm'

function handle(ok) {
  const resolve = confirmState.value?.resolve
  confirmState.value = null
  resolve?.(ok)
}
</script>

<style scoped>
.confirm-overlay {
  position: fixed;
  inset: 0;
  background: var(--bg-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1100;
  padding: 20px;
}

.confirm-box {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 28px 28px 24px;
  width: 100%;
  max-width: 380px;
  box-shadow: var(--shadow-lg);
}

.confirm-msg {
  font-size: 0.95rem;
  line-height: 1.6;
  color: var(--text-primary);
  margin-bottom: 20px;
}

.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.18s ease;
}

.modal-enter-active .confirm-box,
.modal-leave-active .confirm-box {
  transition: transform 0.18s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .confirm-box {
  transform: scale(0.95) translateY(8px);
}
</style>
