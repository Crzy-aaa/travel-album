<template>
  <div
    class="drop-zone"
    :class="{ dragging }"
    @dragover.prevent="dragging = true"
    @dragleave="dragging = false"
    @drop.prevent="onDrop"
    @click="fileInput?.click()"
  >
    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      :multiple="multiple"
      hidden
      @change="onSelect"
    />
    <div v-if="previews.length === 0" class="drop-placeholder">
      <div class="drop-icon">&#128247;</div>
      <p class="drop-text">{{ placeholder || t('uploader.default') }}</p>
      <p class="drop-hint">{{ t('uploader.hint') }}</p>
    </div>
    <div v-else class="preview-grid">
      <div v-for="(src, i) in previews" :key="i" class="preview-item">
        <img :src="src" alt="preview" />
        <button class="preview-remove" @click.stop="remove(i)">&times;</button>
      </div>
      <div class="preview-add" @click.stop="fileInput?.click()">+</div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '../i18n'

const { t } = useI18n()

const props = defineProps({
  multiple: { type: Boolean, default: false },
  placeholder: { type: String, default: '' }
})

const emit = defineEmits(['update'])

const dragging = ref(false)
const fileInput = ref(null)
const files = ref([])
const previews = ref([])

function addFiles(newFiles) {
  const list = Array.from(newFiles).filter(f => f.type.startsWith('image/'))
  if (!props.multiple) {
    files.value = [list[0]]
  } else {
    files.value.push(...list)
  }
  refreshPreviews()
  emit('update', files.value)
}

function onDrop(e) {
  dragging.value = false
  addFiles(e.dataTransfer.files)
}

function onSelect(e) {
  addFiles(e.target.files)
  e.target.value = ''
}

function remove(index) {
  files.value.splice(index, 1)
  refreshPreviews()
  emit('update', files.value)
}

function refreshPreviews() {
  previews.value.forEach(url => URL.revokeObjectURL(url))
  previews.value = files.value.map(f => URL.createObjectURL(f))
}

function reset() {
  previews.value.forEach(url => URL.revokeObjectURL(url))
  files.value = []
  previews.value = []
}

defineExpose({ reset })
</script>

<style scoped>
.drop-zone {
  border: 2px dashed var(--border);
  border-radius: var(--radius-md);
  padding: 24px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 140px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.drop-zone:hover,
.drop-zone.dragging {
  border-color: var(--accent);
  background: var(--accent-light);
}

.drop-icon {
  font-size: 2rem;
  margin-bottom: 8px;
}

.drop-text {
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.drop-hint {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.preview-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  width: 100%;
}

.preview-item {
  position: relative;
  width: 80px;
  height: 80px;
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.preview-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-remove {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 20px;
  height: 20px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  border-radius: 50%;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.preview-add {
  width: 80px;
  height: 80px;
  border: 2px dashed var(--border);
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  color: var(--text-muted);
  cursor: pointer;
}

.preview-add:hover {
  border-color: var(--accent);
  color: var(--accent);
}
</style>
