<template>
  <div class="uploader">
    <div class="drop-zone" :class="{ dragging, disabled }" @dragover.prevent="dragging = !disabled" @dragleave.self="dragging = false" @drop.prevent="onDrop">
      <input ref="fileInput" type="file" accept="image/*" :multiple="multiple" :disabled="disabled" hidden @change="onSelect" />
      <button v-if="!files.length" type="button" class="drop-placeholder" :disabled="disabled" @click="fileInput?.click()">
        <span class="drop-icon"><Icon name="upload" /></span><strong>{{ placeholder || t('uploader.default') }}</strong><span class="drop-hint">{{ t('uploader.hint') }}</span><small>{{ t('uploader.limit') }}</small>
      </button>
      <div v-else class="preview-grid">
        <div v-for="(src, i) in previews" :key="src" class="preview-item"><img :src="src" :alt="files[i].name" /><button type="button" class="preview-remove" :disabled="disabled" :aria-label="t('uploader.remove')" @click="remove(i)"><Icon name="close" /></button></div>
        <button type="button" class="preview-add" :disabled="disabled" :aria-label="multiple ? t('uploader.add') : t('uploader.replace')" @click="fileInput?.click()"><Icon :name="multiple ? 'plus' : 'edit'" /></button>
      </div>
    </div>
    <p v-if="error" class="upload-error" role="alert">{{ error }}</p>
    <p v-if="multiple && files.length" class="selection-count">{{ files.length }} / 20</p>
  </div>
</template>
<script setup>
import { ref, onBeforeUnmount } from 'vue'
import { useI18n } from '../i18n'
import Icon from './Icon.vue'
const { t } = useI18n()
const props = defineProps({ multiple: Boolean, disabled: Boolean, placeholder: { type: String, default: '' } })
const emit = defineEmits(['update'])
const dragging = ref(false), fileInput = ref(null), files = ref([]), previews = ref([]), error = ref('')
function revokePreviews() { previews.value.forEach(url => URL.revokeObjectURL(url)) }
function refresh() { revokePreviews(); previews.value = files.value.map(file => URL.createObjectURL(file)); emit('update', [...files.value]) }
function addFiles(newFiles) {
  if (props.disabled) return
  error.value = ''
  const incoming = Array.from(newFiles)
  const valid = incoming.filter(file => file.type.startsWith('image/') && file.size <= 20 * 1024 * 1024)
  if (valid.length !== incoming.length) error.value = t('uploader.invalid')
  if (!valid.length) return
  if (props.multiple) {
    const available = 20 - files.value.length
    if (valid.length > available) error.value = t('uploader.tooMany')
    files.value.push(...valid.slice(0, available))
  } else files.value = [valid[0]]
  refresh()
}
function onDrop(event) { dragging.value = false; addFiles(event.dataTransfer.files) }
function onSelect(event) { addFiles(event.target.files); event.target.value = '' }
function remove(index) { files.value.splice(index, 1); error.value = ''; refresh() }
function reset() { revokePreviews(); files.value = []; previews.value = []; error.value = ''; emit('update', []) }
onBeforeUnmount(revokePreviews)
defineExpose({ reset })
</script>
<style scoped>
.drop-zone { border: 1px dashed #b8c5b3; border-radius: 12px; background: #f8faf5; transition: background .2s, border-color .2s; }
.drop-zone.dragging { border-color: var(--accent); background: var(--accent-light); }
.drop-zone.disabled { opacity: .65; }
.drop-placeholder { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%; padding: 28px 15px; border-radius: 12px; }
.drop-placeholder:hover { background: var(--accent-light); }
.drop-icon { width: 46px; height: 46px; display: grid; place-items: center; background: #e6eddf; color: var(--accent); border-radius: 12px; margin-bottom: 6px; }
.drop-placeholder strong { font-size: 0.86rem; font-weight: 600; }
.drop-hint { font-size: 0.76rem; color: var(--text-secondary); }
.drop-placeholder small { font-size: 0.75rem; color: var(--text-muted); }
.preview-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(88px, 1fr)); gap: 12px; padding: 16px; }
.preview-item { position: relative; aspect-ratio: 1; }
.preview-item img { width: 100%; height: 100%; object-fit: cover; border-radius: 7px; }
.preview-remove { position: absolute; right: 2px; top: 2px; display: grid; place-items: center; width: 44px; height: 44px; background: var(--accent); color: white; border-radius: 50%; border: 2px solid #fff; }
.preview-remove .icon { width: 14px; height: 14px; }
.preview-add { min-height: 88px; display: grid; place-items: center; border: 1px dashed var(--border); border-radius: 7px; color: var(--accent); }
.preview-add:hover { background: var(--accent-light); }
.upload-error { margin-top: 10px; color: var(--danger); font-size: 0.75rem; }
.selection-count { text-align: right; font-size: 0.75rem; color: var(--text-secondary); margin-top: 6px; }
</style>
