<template>
  <dialog
    ref="dialog"
    class="lightbox"
    :aria-label="t('lightbox.title')"
    @cancel.prevent="emit('close')"
    @click.self="emit('close')"
    @keydown="onKey"
  >
    <div class="lb-toolbar">
      <span>{{ String(current + 1).padStart(2, '0') }} <span class="lb-total">/ {{ String(total).padStart(2, '0') }}</span></span>
      <button type="button" class="lb-button" :aria-label="t('common.close')" @click="emit('close')"><Icon name="close" /></button>
    </div>
    <figure class="lb-content">
      <div
        ref="viewport"
        class="lb-viewport"
        :class="{ 'is-interactive': ready, 'is-zoomed': view.scale > 1, 'is-dragging': dragging }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="endPointer"
        @pointercancel="endPointer"
        @lostpointercapture="endPointer"
        @wheel="onWheel"
      >
        <p v-if="loading" class="lb-loading" role="status">{{ t('lightbox.loading') }}</p>
        <img
          v-if="!failed"
          v-show="ready"
          :key="`${src}-${attempt}`"
          ref="image"
          :src="src || undefined"
          fetchpriority="high"
          :alt="caption || t('trip.photoAlt', { n: current + 1 })"
          :style="{ transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})` }"
          draggable="false"
          @load="loading = false"
          @error="failed = true; loading = false"
        />
        <div v-else class="lb-error">
          <Icon name="photo" />
          <p>{{ t('trip.imageError') }}</p>
          <button type="button" class="btn btn-outline" @click="retry">{{ t('lightbox.retry') }}</button>
        </div>
      </div>
      <figcaption v-if="caption">{{ caption }}</figcaption>
    </figure>
    <button v-if="total > 1" type="button" class="lb-button lb-prev" :aria-label="t('lightbox.prev')" @click="emit('prev')"><Icon name="back" /></button>
    <button v-if="total > 1" type="button" class="lb-button lb-next" :aria-label="t('lightbox.next')" @click="emit('next')"><Icon name="arrow" /></button>
    <div class="lb-zoom" role="group" :aria-label="t('lightbox.zoom')">
      <button type="button" class="lb-button" :aria-label="t('lightbox.zoomOut')" :disabled="!ready" :aria-disabled="view.scale <= 1" @click="stepZoom(-zoomStep)"><Icon name="minus" /></button>
      <button type="button" class="lb-button lb-reset" :aria-label="t('lightbox.resetZoom', { percent: zoomPercent })" :disabled="!ready" @click="resetView">{{ zoomPercent }}%</button>
      <button type="button" class="lb-button" :aria-label="t('lightbox.zoomIn')" :disabled="!ready" :aria-disabled="view.scale >= maxScale" @click="stepZoom(zoomStep)"><Icon name="plus" /></button>
    </div>
    <p class="lb-hint">{{ t(view.scale > 1 ? 'lightbox.panHint' : total > 1 ? 'lightbox.hint' : 'lightbox.zoomHint') }}</p>
  </dialog>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useDialog } from '../composables/useDialog'
import { useI18n } from '../i18n'
import Icon from './Icon.vue'

const props = defineProps({ show: Boolean, src: String, caption: { type: String, default: '' }, current: { type: Number, default: 0 }, total: { type: Number, default: 0 } })
const emit = defineEmits(['close', 'prev', 'next', 'settled'])
const { t } = useI18n()

const maxScale = 4
const zoomStep = 0.25
const dialog = ref(null)
const viewport = ref(null)
const image = ref(null)
const loading = ref(true)
const failed = ref(false)
const attempt = ref(0)
const ready = computed(() => !loading.value && !failed.value)
const view = ref({ scale: 1, x: 0, y: 0 })
const zoomPercent = computed(() => Math.round(view.value.scale * 100))
const dragging = ref(false)
const pointers = new Map()
let swipeStart = null
let resizeObserver

useDialog(dialog, () => props.show, () => emit('close'))

watch(() => props.src, () => {
  loading.value = true
  failed.value = false
})
watch([() => props.show, () => props.src, () => props.current], resetView)
watch([() => props.show, () => props.src, () => props.current, loading, failed], () => {
  if (props.src && !loading.value) emit('settled', { src: props.src })
}, { flush: 'post' })

onMounted(() => {
  resizeObserver = new ResizeObserver(() => {
    const { scale, x, y } = view.value
    if (props.show && ready.value && scale > 1) setView(scale, x, y)
  })
  resizeObserver.observe(viewport.value)
})
onBeforeUnmount(() => {
  resizeObserver.disconnect()
  resetView()
})

function retry() {
  resetView()
  loading.value = true
  failed.value = false
  attempt.value++
}

function resetView() {
  view.value = { scale: 1, x: 0, y: 0 }
  swipeStart = null
  dragging.value = false
  const activeIds = [...pointers.keys()]
  pointers.clear()
  const element = viewport.value
  for (const id of activeIds) {
    if (element?.hasPointerCapture(id)) element.releasePointerCapture(id)
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function setView(scale, x, y) {
  const maxX = Math.max(0, (image.value.offsetWidth * scale - viewport.value.clientWidth) / 2)
  const maxY = Math.max(0, (image.value.offsetHeight * scale - viewport.value.clientHeight) / 2)
  view.value = { scale, x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) }
}

function stepZoom(delta) {
  if (!ready.value) return
  const { scale, x, y } = view.value
  const nextScale = clamp(scale + delta, 1, maxScale)
  if (nextScale === scale) return
  const ratio = nextScale / scale
  setView(nextScale, x * ratio, y * ratio)
}

function onWheel(event) {
  if (!ready.value) return
  const deltaMode = event.deltaMode
  const unit = deltaMode === 1 ? 16 : deltaMode === 2 ? viewport.value.clientHeight : 1
  const delta = event.deltaY * unit
  if (!delta) return

  event.preventDefault()
  const { scale, x, y } = view.value
  const nextScale = clamp(scale * Math.exp(-clamp(delta, -100, 100) * Math.log(1.25) / 100), 1, maxScale)
  if (nextScale === scale) return

  const rect = viewport.value.getBoundingClientRect()
  const anchorX = event.clientX - rect.left - rect.width / 2
  const anchorY = event.clientY - rect.top - rect.height / 2
  const ratio = nextScale / scale
  setView(nextScale, anchorX + (x - anchorX) * ratio, anchorY + (y - anchorY) * ratio)
  swipeStart = null
}

const panKeys = {
  ArrowLeft: [40, 0],
  ArrowRight: [-40, 0],
  ArrowUp: [0, 40],
  ArrowDown: [0, -40]
}

function onKey(event) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
  if (ready.value && ['+', '-', '−', '0'].includes(event.key)) {
    event.preventDefault()
    if (event.key === '0') resetView()
    else stepZoom(event.key === '+' ? zoomStep : -zoomStep)
    return
  }

  const { scale, x, y } = view.value
  const pan = panKeys[event.key]
  if (scale > 1 && pan) {
    event.preventDefault()
    setView(scale, x + pan[0], y + pan[1])
  } else if (props.total > 1 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    event.preventDefault()
    emit(event.key === 'ArrowLeft' ? 'prev' : 'next')
  }
}

function pointFrom(event) {
  return { x: event.clientX, y: event.clientY }
}

function pinchMetrics() {
  const [first, second] = pointers.values()
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
    distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y))
  }
}

function onPointerDown(event) {
  if (!ready.value || event.button !== 0 || pointers.size === 2) return
  if (pointers.size && event.pointerType !== 'touch') return

  const point = pointFrom(event)
  pointers.set(event.pointerId, point)
  event.currentTarget.setPointerCapture(event.pointerId)
  swipeStart = pointers.size === 1 && event.pointerType === 'touch' && view.value.scale === 1 ? point : null
  dragging.value = view.value.scale > 1 || pointers.size === 2
}

function onPointerMove(event) {
  const previous = pointers.get(event.pointerId)
  if (!previous) return

  const pinch = pointers.size === 2 ? pinchMetrics() : null
  const point = pointFrom(event)
  pointers.set(event.pointerId, point)

  const { scale, x, y } = view.value
  if (pinch) {
    const next = pinchMetrics()
    const nextScale = clamp(scale * next.distance / pinch.distance, 1, maxScale)
    const ratio = nextScale / scale
    const rect = viewport.value.getBoundingClientRect()
    const anchorX = pinch.x - rect.left - rect.width / 2
    const anchorY = pinch.y - rect.top - rect.height / 2
    setView(nextScale, anchorX + (x - anchorX) * ratio + next.x - pinch.x, anchorY + (y - anchorY) * ratio + next.y - pinch.y)
  } else if (scale > 1) {
    setView(scale, x + point.x - previous.x, y + point.y - previous.y)
  }
}

function endPointer(event) {
  if (!pointers.delete(event.pointerId)) return
  dragging.value = pointers.size > 0 && view.value.scale > 1
  const start = swipeStart
  swipeStart = null

  if (event.type !== 'pointerup' || !start || view.value.scale !== 1 || props.total < 2) return
  const dx = event.clientX - start.x
  const dy = event.clientY - start.y
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) emit(dx > 0 ? 'prev' : 'next')
}
</script>

<style scoped>
.lightbox {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: max(12px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
  border: 0;
  color: white;
  background: #12221e;
  overflow: auto;
  grid-template: "toolbar toolbar toolbar" auto "prev content next" minmax(0, 1fr) "zoom zoom zoom" auto "hint hint hint" auto / 44px minmax(0, 1fr) 44px;
  gap: 8px 12px;
}
.lightbox[open] { display: grid; }
.lightbox::backdrop { background: #12221e; }
.lb-toolbar { grid-area: toolbar; display: flex; align-items: center; justify-content: space-between; font-size: .85rem; letter-spacing: .1em; }
.lb-total { color: #8eaaa0; }
.lb-button { width: 44px; height: 44px; display: grid; place-items: center; color: white; background: rgb(255 255 255 / 8%); border: 1px solid rgb(255 255 255 / 14%); border-radius: 50%; }
.lb-button:focus-visible { outline: 2px solid #c6d6cd; outline-offset: 3px; }
.lb-button:enabled:not([aria-disabled="true"]):hover { background: rgb(255 255 255 / 18%); }
.lb-button[aria-disabled="true"] { opacity: .5; cursor: default; }
.lb-prev { grid-area: prev; place-self: center; }
.lb-next { grid-area: next; place-self: center; }
.lb-content { grid-area: content; display: grid; grid-template-rows: minmax(0, 1fr); gap: 8px; min-height: 0; }
.lb-viewport { display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); place-items: center; overflow: hidden; }
.lb-viewport.is-interactive { touch-action: none; user-select: none; }
.lb-viewport.is-zoomed { cursor: grab; }
.lb-viewport.is-zoomed.is-dragging { cursor: grabbing; }
.lb-viewport img { grid-area: 1 / 1; max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 4px; }
.lb-loading { grid-area: 1 / 1; color: #c6d6cd; font-size: .875rem; }
figcaption { justify-self: center; max-width: 720px; max-height: 12dvh; overflow: auto; text-align: center; font-size: .9rem; line-height: 1.8; overflow-wrap: anywhere; }
.lb-zoom { grid-area: zoom; place-self: center; display: flex; align-items: center; gap: 8px; }
.lb-reset { width: 64px; border-radius: 24px; font-size: .875rem; font-variant-numeric: tabular-nums; }
.lb-hint { grid-area: hint; text-align: center; color: #9db2a9; font-size: .75rem; }
.lb-error { max-height: 100%; overflow: auto; padding: 4px; color: #b9c9c0; text-align: center; }
.lb-error .icon { width: 36px; height: 36px; margin-bottom: 8px; }
.lb-error .btn { margin-top: 12px; border-color: #91aa9e; color: #fff; }
.lb-error .btn:hover { background: rgb(255 255 255 / 18%); }

@media (max-width: 600px), (max-height: 500px) {
  .lightbox {
    padding-inline: max(12px, env(safe-area-inset-left)) max(12px, env(safe-area-inset-right));
    grid-template-areas: "toolbar toolbar toolbar" "content content content" "prev zoom next" "hint hint hint";
    column-gap: 8px;
  }
}
@media (pointer: coarse) {
  .lb-hint { display: none; }
  .lightbox { grid-template-rows: auto minmax(0, 1fr) auto; }
}
</style>
