<template>
  <dialog ref="dialog" class="lightbox" :aria-label="t('lightbox.title')" @cancel.prevent="$emit('close')" @click.self="$emit('close')" @keydown="onKey" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
    <div class="lb-toolbar"><span>{{ String(current + 1).padStart(2, '0') }} <span class="lb-total">/ {{ String(total).padStart(2, '0') }}</span></span><button class="lb-button" :aria-label="t('common.close')" @click="$emit('close')"><Icon name="close" /></button></div>
    <button v-if="total > 1" class="lb-button lb-prev" :aria-label="t('lightbox.prev')" @click="$emit('prev')"><Icon name="back" /></button>
    <figure class="lb-content">
      <p v-if="loading && !failed" class="lb-loading" role="status">{{ t('lightbox.loading') }}</p>
      <img v-if="!failed" :key="`${src}-${attempt}`" :src="src" :alt="caption || t('trip.photoAlt', { n: current + 1 })" @load="loading = false" @error="failed = true; loading = false" />
      <div v-else class="lb-error"><Icon name="photo" /><p>{{ t('trip.imageError') }}</p><button class="btn btn-outline" @click="retry">{{ t('lightbox.retry') }}</button></div>
      <figcaption v-if="caption">{{ caption }}</figcaption>
    </figure>
    <button v-if="total > 1" class="lb-button lb-next" :aria-label="t('lightbox.next')" @click="$emit('next')"><Icon name="arrow" /></button>
    <p class="lb-hint">{{ t('lightbox.hint') }}</p>
  </dialog>
</template>
<script setup>
import { ref, watch } from 'vue'
import { useDialog } from '../composables/useDialog'
import { useI18n } from '../i18n'
import Icon from './Icon.vue'
const props = defineProps({ show: Boolean, src: String, caption: { type: String, default: '' }, current: { type: Number, default: 0 }, total: { type: Number, default: 0 } })
const emit = defineEmits(['close', 'prev', 'next'])
const { t } = useI18n()
const dialog = ref(null), failed = ref(false), loading = ref(true), attempt = ref(0)
useDialog(dialog, () => props.show, () => emit('close'))
watch(() => props.src, () => { failed.value = false; loading.value = true })
function retry() { failed.value = false; loading.value = true; attempt.value++ }
function onKey(event) {
  if (props.total < 2) return
  if (event.key === 'ArrowLeft') { event.preventDefault(); emit('prev') }
  if (event.key === 'ArrowRight') { event.preventDefault(); emit('next') }
}
let touchStart = null
function onTouchStart(event) { touchStart = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null }
function onTouchEnd(event) {
  if (!touchStart || props.total < 2 || !event.changedTouches.length) return
  const dx = event.changedTouches[0].clientX - touchStart.x
  const dy = event.changedTouches[0].clientY - touchStart.y
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) emit(dx > 0 ? 'prev' : 'next')
  touchStart = null
}
</script>
<style scoped>
.lightbox { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 70px 80px; border: 0; color: white; background: #12221e; overflow: auto; }
.lightbox[open] { display: flex; align-items: center; justify-content: center; }
.lightbox::backdrop { background: #12221e; }
.lb-toolbar { position: absolute; top: 16px; left: 30px; right: 22px; display: flex; align-items: center; justify-content: space-between; font-size: 0.85rem; letter-spacing: .1em; }
.lb-total { color: #8eaaa0; }
.lb-button { width: 46px; height: 46px; display: grid; place-items: center; color: white; background: rgb(255 255 255 / 8%); border: 1px solid rgb(255 255 255 / 14%); border-radius: 50%; }
.lb-button:hover { background: rgb(255 255 255 / 18%); }
.lb-prev, .lb-next { position: absolute; top: 48%; }
.lb-prev { left: 20px; } .lb-next { right: 20px; }
.lb-content { display: flex; flex-direction: column; align-items: center; gap: 16px; max-width: 100%; }
.lb-loading { position: absolute; top: 78px; color: #c6d6cd; font-size: 0.875rem; }
.lb-error .btn { margin-top: 20px; border-color: #91aa9e; color: #fff; }
.lb-content img { max-height: calc(100dvh - 190px); max-width: 100%; object-fit: contain; border-radius: 4px; }
figcaption { max-width: 720px; max-height: 12dvh; overflow: auto; text-align: center; font-size: 0.9rem; line-height: 1.8; overflow-wrap: anywhere; }
.lb-hint { position: absolute; bottom: 20px; left: 0; width: 100%; text-align: center; color: #9db2a9; font-size: 0.75rem; letter-spacing: .06em; }
.lb-error { color: #b9c9c0; text-align: center; }
.lb-error .icon { width: 50px; height: 50px; margin-bottom: 16px; }
@media (max-width: 600px) { .lightbox { padding: 75px 12px 115px; } .lb-prev, .lb-next { top: auto; bottom: 49px; width: 44px; height: 44px; } .lb-prev { left: calc(50% - 56px); } .lb-next { right: calc(50% - 56px); } .lb-hint { bottom: 15px; } .lb-content img { max-height: calc(100dvh - 250px); } .lb-toolbar { left: 20px; } }
</style>
