<template>
  <div class="trip-detail">
    <div v-if="loading" class="loading">{{ t('trip.loading') }}</div>
    <template v-else-if="trip">
      <!-- Header -->
      <div class="detail-header">
        <button class="btn btn-ghost" @click="$router.push('/')">
          &#8592; {{ t('trip.back') }}
        </button>
        <div class="header-info">
          <h1 class="detail-title">{{ trip.title }}</h1>
          <div class="detail-meta">
            <span v-if="trip.location">&#128205; {{ trip.location }}</span>
            <span v-if="trip.date">&#128197; {{ trip.date }}</span>
            <span>{{ t('trip.photos', { n: trip.photos.length }) }}</span>
          </div>
          <p v-if="trip.description" class="detail-desc">{{ trip.description }}</p>
        </div>
        <button v-if="loggedIn" class="btn btn-primary" @click="showUpload = true">
          <span>+</span> {{ t('trip.addPhotos') }}
        </button>
      </div>

      <!-- Photo Grid -->
      <div v-if="trip.photos.length === 0" class="empty-state">
        <div class="empty-icon">&#128247;</div>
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
          <img :src="photo.src" :alt="photo.caption" loading="lazy" />
          <div class="photo-overlay">
            <p v-if="photo.caption" class="photo-caption">{{ photo.caption }}</p>
            <button
              v-if="loggedIn"
              class="photo-delete"
              @click.stop="handleDeletePhoto(photo.id)"
            >&times;</button>
          </div>
        </div>
      </div>
    </template>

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
import { ref, reactive, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { fetchTrip, uploadPhotos, deletePhoto } from '../api'
import { useI18n } from '../i18n'
import { isLoggedIn } from '../stores/auth'
import Modal from '../components/Modal.vue'
import PhotoUploader from '../components/PhotoUploader.vue'
import Lightbox from '../components/Lightbox.vue'

const { t } = useI18n()
const route = useRoute()
const loggedIn = computed(() => isLoggedIn())
const trip = ref(null)
const loading = ref(true)
const showUpload = ref(false)
const uploading = ref(false)
const uploader = ref(null)
const selectedFiles = ref([])
const captions = ref([])

const lightbox = reactive({
  show: false,
  index: 0,
  src: '',
  caption: ''
})

async function loadTrip() {
  loading.value = true
  try {
    trip.value = await fetchTrip(route.params.id)
  } catch (e) {
    console.error('Failed to load trip:', e)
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

    await uploadPhotos(route.params.id, fd)

    selectedFiles.value = []
    captions.value = []
    uploader.value?.reset()
    showUpload.value = false
    await loadTrip()
  } catch (e) {
    console.error('Failed to upload photos:', e)
  } finally {
    uploading.value = false
  }
}

async function handleDeletePhoto(photoId) {
  if (confirm(t('trip.confirmDeletePhoto'))) {
    try {
      await deletePhoto(route.params.id, photoId)
      await loadTrip()
    } catch (e) {
      console.error('Failed to delete photo:', e)
    }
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
  let next = lightbox.index + dir
  if (next < 0) next = photos.length - 1
  if (next >= photos.length) next = 0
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

.header-info {
  flex: 1;
  min-width: 200px;
}

.detail-title {
  font-size: 1.75rem;
  font-weight: 700;
  margin-bottom: 6px;
  letter-spacing: -0.3px;
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  color: var(--text-secondary);
  font-size: 0.875rem;
  margin-bottom: 8px;
}

.detail-desc {
  color: var(--text-secondary);
  font-size: 0.9rem;
  line-height: 1.6;
  max-width: 600px;
}

/* Photo Grid - Masonry-like */
.photo-grid {
  columns: 3;
  column-gap: 16px;
}

.photo-item {
  position: relative;
  break-inside: avoid;
  margin-bottom: 16px;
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
  transform: scale(1.03);
}

.photo-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(transparent 50%, rgba(0, 0, 0, 0.5));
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
}

.photo-delete {
  width: 28px;
  height: 28px;
  background: rgba(239, 68, 68, 0.8);
  color: #fff;
  border-radius: 50%;
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.photo-delete:hover {
  background: var(--danger);
}

/* Upload Captions */
.upload-captions {
  margin-top: 16px;
}

.captions-hint {
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin-bottom: 10px;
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
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 0.85rem;
  background: var(--bg-primary);
}

.caption-input:focus {
  border-color: var(--accent);
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 80px 20px;
  color: var(--text-secondary);
}

.empty-icon {
  font-size: 3rem;
  margin-bottom: 12px;
}

.empty-state h3 {
  font-size: 1.25rem;
  margin-bottom: 6px;
  color: var(--text-primary);
}

.loading {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-muted);
}

@media (max-width: 900px) {
  .photo-grid {
    columns: 2;
  }
}

@media (max-width: 540px) {
  .photo-grid {
    columns: 1;
  }

  .detail-title {
    font-size: 1.4rem;
  }

  .detail-header {
    flex-direction: column;
  }
}
</style>
