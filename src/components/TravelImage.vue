<template>
  <span class="travel-image" :class="{ 'is-loading': loading && src && !failed }" :style="{ aspectRatio: ratio }">
    <img
      v-if="src && !failed"
      :src="cdnUrl(src, 'f_auto,q_auto,w_1200')"
      :srcset="srcset"
      :sizes="sizes"
      :alt="alt"
      :loading="eager ? 'eager' : 'lazy'"
      :fetchpriority="eager ? 'high' : 'auto'"
      decoding="async"
      @load="loading = false"
      @error="failed = true; loading = false"
    />
    <span v-else class="image-fallback" :role="alt ? 'img' : undefined" :aria-label="alt || undefined">
      <Icon name="compass" />
      <span>{{ t('home.coverPlaceholder') }}</span>
    </span>
  </span>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { cdnUrl } from '../utils'
import { useI18n } from '../i18n'
import Icon from './Icon.vue'

const props = defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
  ratio: { type: String, default: '3 / 2' },
  sizes: { type: String, default: '(max-width: 600px) 100vw, 50vw' },
  eager: Boolean
})
const { t } = useI18n()
const loading = ref(true)
const failed = ref(false)
const srcset = computed(() => props.src.includes('res.cloudinary.com/')
  ? [480, 800, 1200, 1600].map(width => `${cdnUrl(props.src, `f_auto,q_auto,w_${width}`)} ${width}w`).join(', ')
  : undefined)

watch(() => props.src, () => { loading.value = true; failed.value = false })
</script>

<style scoped>
.travel-image { position: relative; display: block; width: 100%; overflow: hidden; background: var(--accent-light); }
.travel-image img { width: 100%; height: 100%; object-fit: cover; }
.is-loading::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(100deg, transparent 35%, rgb(255 255 255 / 18%) 50%, transparent 65%); background-size: 200% 100%; animation: image-shimmer 1.8s linear infinite; }
.image-fallback { height: 100%; min-height: 180px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; background: radial-gradient(ellipse at 50% 110%, #b4c5aa 0 40%, transparent 41%), radial-gradient(ellipse at 5% 100%, #ced8be 0 55%, transparent 56%), #e8ecdf; color: var(--accent); }
.image-fallback > .icon { width: 42px; height: 42px; }
.image-fallback > span { font-size: .75rem; letter-spacing: .1em; }
@keyframes image-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
</style>
