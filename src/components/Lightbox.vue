<template>
  <teleport to="body">
    <transition name="lightbox">
      <div v-if="show" class="lightbox" @click.self="$emit('close')">
        <button class="lb-close" @click="$emit('close')">&times;</button>
        <button
          v-if="total > 1"
          class="lb-nav lb-prev"
          @click="$emit('prev')"
        >&#8249;</button>
        <div class="lb-content">
          <img :src="src" :alt="caption" />
          <p v-if="caption" class="lb-caption">{{ caption }}</p>
        </div>
        <button
          v-if="total > 1"
          class="lb-nav lb-next"
          @click="$emit('next')"
        >&#8250;</button>
        <div v-if="total > 1" class="lb-counter">
          {{ current + 1 }} / {{ total }}
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'

const props = defineProps({
  show: Boolean,
  src: String,
  caption: { type: String, default: '' },
  current: { type: Number, default: 0 },
  total: { type: Number, default: 0 }
})

const emit = defineEmits(['close', 'prev', 'next'])

function onKey(e) {
  if (!props.show) return
  if (e.key === 'Escape') emit('close')
  if (e.key === 'ArrowLeft') emit('prev')
  if (e.key === 'ArrowRight') emit('next')
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
.lightbox {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.92);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.lb-close {
  position: absolute;
  top: 16px;
  right: 20px;
  font-size: 2rem;
  color: rgba(255, 255, 255, 0.7);
  background: none;
  z-index: 10;
}

.lb-close:hover {
  color: #fff;
}

.lb-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  font-size: 3rem;
  color: rgba(255, 255, 255, 0.6);
  background: none;
  padding: 0 16px;
  z-index: 10;
}

.lb-nav:hover {
  color: #fff;
}

.lb-prev { left: 8px; }
.lb-next { right: 8px; }

.lb-content {
  max-width: 90vw;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.lb-content img {
  max-width: 90vw;
  max-height: 80vh;
  object-fit: contain;
  border-radius: var(--radius-sm);
}

.lb-caption {
  margin-top: 12px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 0.9rem;
  text-align: center;
}

.lb-counter {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  color: rgba(255, 255, 255, 0.5);
  font-size: 0.85rem;
}

.lightbox-enter-active,
.lightbox-leave-active {
  transition: opacity 0.2s ease;
}

.lightbox-enter-from,
.lightbox-leave-to {
  opacity: 0;
}
</style>
