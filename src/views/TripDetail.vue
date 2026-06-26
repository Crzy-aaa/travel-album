<template>
  <div class="trip-detail">
    <div v-if="loading" class="loading">{{ t('trip.loading') }}</div>
    <template v-else-if="trip">
      <!-- Header -->
      <div class="detail-header">
        <button class="btn btn-ghost back-btn" @click="$router.push('/')">
          ← {{ t('trip.back') }}
        </button>
        <div class="header-info">
          <h1 class="detail-title">{{ trip.title }}</h1>
          <div class="detail-meta">
            <span v-if="trip.location">📍 {{ trip.location }}</span>
            <span v-if="trip.date">📅 {{ trip.date }}</span>
            <span class="meta-count">{{ t('trip.photos', { n: trip.photos.length }) }}</span>
          </div>
          <p v-if="trip.description" class="detail-desc">{{ trip.description }}</p>
        </div>
        <button v-if="loggedIn" class="btn btn-primary" @click="showUpload = true">
          + {{ t('trip.addPhotos') }}
        </button>
      </div>

      <!-- Photo Grid -->
      <div v-if="trip.photos.length === 0" class="empty-state">
        <div class="empty-icon">📷</div>
        <h3>{{ t('trip.empty.title') }}</h3>
        <p>{{ t('trip.empty.desc') }}</p>
      </div>
      <div v-else class="photo-grid">
        <div
          v-for="(photo, index) in trip.photos"
          :key="photo.id"
          class="photo-item"
          @click="openLightbox(index)"
        >
          <img :src="cdnUrl(photo.src)" :alt="photo.caption" loading="lazy" />
          <div class="photo-overlay">
            <p v-if="photo.caption" class="photo-caption">{{ photo.caption }}</p>
            <div v-if="loggedIn" class="photo-actions" @click.stop>
              <button class="photo-action-btn" @click="openEditCaption(photo)">✎</button>
              <button
                class="photo-delete"
                :disabled="deletingId === photo.id"
                @click="handleDeletePhoto(photo.id)"
              >{{ deletingId === photo.id ? '…' : '✕' }}</button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <div v-else class="empty-state">
      <div class="empty-icon">🔍</div>
      <h3>{{ t('trip.notFound') }}</h3>
      <button class="btn btn-outline" style="margin-top:16px" @click="$router.push('/')">{{ t('trip.back') }}</button>
    </div>

    <!-- Edit Caption Modal -->
    <Modal :show="!!editCaptionPhoto" :title="t('trip.editCaption')" width="400px" @close="editCaptionPhoto = null">
      <div class="form-group">
        <input
          v-model="editCaptionText"
          type="text"
          placeholder="照片说明..."
          class="caption-edit-input"
          @keyup.enter="handleSaveCaption"
          autofocus
        />
      </div>
      <template #footer>
        <button class="btn btn-outline" @click="editCaptionPhoto = null">取消</button>
        <button class="btn btn-primary" @click="handleSaveCaption">保存</button>
      </template>
    </Modal>

    <!-- Upload Modal -->
    <Modal :show="showUpload" :title="t('trip.upload.title')" width="560px" @close="showUpload = false">
      <PhotoUploader
        ref="uploader"
        multiple
        :placeholder="t('trip.upload.placeholder')"
        @update="onPhotosSelect"
      />
      <div class="upload-captions" v-if="selectedFiles.length > 0">
        <p class="captions-hint">{{ t('trip.upload.captionsHint') }}</p>
        <div v-for="(file, i) in selectedFiles" :key="i" class="caption-row">
          <span class="caption-name">{{ file.name }}</span>
          <input
            v-model="captions[i]"
            type="text"
            :placeholder="t('trip.upload.captionPh')"
            class="caption-input"
          />
        </div>
      </div>
      <template #footer>
        <button class="btn btn-outline" @click="showUpload = false">{{ t('trip.upload.cancel') }}</button>
        <button
          class="btn btn-primary"
          :disabled="selectedFiles.length === 0 || uploading"
          @click="handleUpload"
        >
          {{ uploading ? t('trip.upload.uploading') : t('trip.upload.submit', { n: selectedFiles.length }) }}
        </button>
      </template>
    </Modal>

    <!-- Lightbox -->
    <Lightbox
      :show="lightbox.show"
      :src="lightbox.src"
      :caption="lightbox.caption"
      :current="lightbox.index"
      :total="trip?.photos.length || 0"
      @close="lightbox.show = false"
      @prev="navLightbox(-1)"
      @next="navLightbox(1)"
    />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { fetchTrip, uploadPhotos, updatePhoto, deletePhoto } from '../api'
import { useI18n } from '../i18n'
import { loggedIn } from '../stores/auth'
import { toastSuccess, toastError } from '../stores/toast'
import { showConfirm } from '../stores/confirm'
import { cdnUrl } from '../utils'
import Modal from '../components/Modal.vue'
import PhotoUploader from '../components/PhotoUploader.vue'
import Lightbox from '../components/Lightbox.vue'

const { t } = useI18n()
const route = useRoute()
const trip = ref(null)
const loading = ref(true)
const showUpload = ref(false)
const uploading = ref(false)
const uploader = ref(null)
const selectedFiles = ref([])
const captions = ref([])
const deletingId = ref(null)
const editCaptionPhoto = ref(null)
const editCaptionText = ref('')

const lightbox = reactive({ show: false, index: 0, src: '', caption: '' })

async function loadTrip() {
  loading.value = true
  try {
    trip.value = await fetchTrip(route.params.id)
  } catch {
    trip.value = null
  } finally {
    loading.value = false
  }
}

function onPhotosSelect(files) {
  selectedFiles.value = files
  captions.value = files.map(() => '')
}

async function handleUpload() {
  if (selectedFiles.value.length === 0) return
  uploading.value = true
  try {
    const fd = new FormData()
    selectedFiles.value.forEach(f => fd.append('photos', f))
    captions.value.forEach(c => fd.append('captions', c))
    const newPhotos = await uploadPhotos(route.params.id, fd)
    trip.value.photos.push(...newPhotos)
    selectedFiles.value = []
    captions.value = []
    uploader.value?.reset()
    showUpload.value = false
    toastSuccess(t('trip.upload.success'))
  } catch {
    toastError(t('trip.upload.fail'))
  } finally {
    uploading.value = false
  }
}

async function handleDeletePhoto(photoId) {
  const ok = await showConfirm(t('trip.confirmDeletePhoto'), t('home.delete'))
  if (!ok) return
  deletingId.value = photoId
  try {
    await deletePhoto(route.params.id, photoId)
    trip.value.photos = trip.value.photos.filter(p => p.id !== photoId)
  } catch {
    toastError(t('trip.photo.deleteFail'))
  } finally {
    deletingId.value = null
  }
}

function openEditCaption(photo) {
  editCaptionPhoto.value = photo
  editCaptionText.value = photo.caption
}

async function handleSaveCaption() {
  const photo = editCaptionPhoto.value
  try {
    await updatePhoto(route.params.id, photo.id, { caption: editCaptionText.value })
    photo.caption = editCaptionText.value
    editCaptionPhoto.value = null
    toastSuccess(t('trip.caption.updated'))
  } catch {
    toastError(t('trip.caption.updateFail'))
  }
}

function openLightbox(index) {
  lightbox.index = index
  lightbox.src = trip.value.photos[index].src
  lightbox.caption = trip.value.photos[index].caption
  lightbox.show = true
}

function navLightbox(dir) {
  const photos = trip.value.photos
  let next = (lightbox.index + dir + photos.length) % photos.length
  lightbox.index = next
  lightbox.src = photos[next].src
  lightbox.caption = photos[next].caption
}

onMounted(loadTrip)
</script>

<style scoped>
.detail-header {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 32px;
  flex-wrap: wrap;
}

.back-btn {
  color: var(--text-secondary);
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  flex-shrink: 0;
}

.header-info {
  flex: 1;
  min-width: 200px;
}

.detail-title {
  font-size: 1.8rem;
  font-weight: 750;
  margin-bottom: 8px;
  letter-spacing: -0.5px;
  color: var(--text-primary);
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  color: var(--text-secondary);
  font-size: 0.875rem;
  margin-bottom: 10px;
}

.meta-count {
  background: var(--border-light);
  padding: 2px 10px;
  border-radius: 20px;
  font-weight: 500;
  color: var(--text-secondary);
  font-size: 0.8rem;
}

.detail-desc {
  color: var(--text-secondary);
  font-size: 0.9rem;
  line-height: 1.65;
  max-width: 600px;
}

/* Photo Grid - Masonry */
.photo-grid {
  columns: 3;
  column-gap: 14px;
}

.photo-item {
  position: relative;
  break-inside: avoid;
  margin-bottom: 14px;
  border-radius: var(--radius-md);
  overflow: hidden;
  cursor: pointer;
}

.photo-item img {
  width: 100%;
  display: block;
  transition: transform 0.3s ease;
}

.photo-item:hover img {
  transform: scale(1.04);
}

.photo-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(transparent 45%, rgba(0, 0, 0, 0.55));
  opacity: 0;
  transition: opacity 0.2s ease;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 12px;
}

.photo-item:hover .photo-overlay {
  opacity: 1;
}

.photo-caption {
  color: #fff;
  font-size: 0.8rem;
  flex: 1;
  line-height: 1.4;
}

.photo-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.photo-action-btn {
  width: 26px;
  height: 26px;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border-radius: 50%;
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
  transition: background 0.15s;
}

.photo-action-btn:hover {
  background: rgba(255, 255, 255, 0.35);
}

.caption-edit-input {
  width: 100%;
  padding: 10px 12px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
  background: var(--bg-primary);
  color: var(--text-primary);
}

.caption-edit-input:focus {
  border-color: var(--accent);
  outline: none;
}

.photo-delete {
  width: 26px;
  height: 26px;
  background: rgba(239, 68, 68, 0.85);
  color: #fff;
  border-radius: 50%;
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 0.15s;
}

.photo-delete:hover:not(:disabled) {
  background: var(--danger);
}

.photo-delete:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Upload Captions */
.upload-captions {
  margin-top: 16px;
}

.captions-hint {
  font-size: 0.82rem;
  color: var(--text-secondary);
  margin-bottom: 10px;
  font-weight: 500;
}

.caption-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.caption-name {
  font-size: 0.8rem;
  color: var(--text-muted);
  min-width: 100px;
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.caption-input {
  flex: 1;
  padding: 6px 10px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 0.85rem;
  background: var(--bg-primary);
}

.caption-input:focus {
  border-color: var(--accent);
  outline: none;
}

/* Empty / Error State */
.empty-state {
  text-align: center;
  padding: 80px 20px;
  color: var(--text-secondary);
}

.empty-icon {
  font-size: 3rem;
  margin-bottom: 14px;
}

.empty-state h3 {
  font-size: 1.2rem;
  margin-bottom: 6px;
  color: var(--text-primary);
  font-weight: 600;
}

.loading {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-muted);
}

@media (max-width: 900px) {
  .photo-grid { columns: 2; }
}

@media (max-width: 540px) {
  .photo-grid { columns: 1; }
  .detail-title { font-size: 1.5rem; }
  .detail-header { flex-direction: column; }
}
</style>
