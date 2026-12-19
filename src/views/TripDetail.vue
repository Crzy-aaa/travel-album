<template>
  <div class="trip-detail" :aria-busy="loading">
    <div v-if="loading" class="detail-skeleton" role="status" :aria-label="t('trip.loading')"><div class="skeleton" style="height:340px"></div><div class="skeleton" style="height:28px;width:40%;margin:32px 0"></div><div class="skeleton" style="height:280px"></div></div>
    <template v-else-if="trip">
      <router-link to="/" class="back-link"><Icon name="back" />{{ t('home.allTrips') }}</router-link>
      <section class="detail-hero">
        <TravelImage v-if="trip.cover" class="detail-cover" :src="trip.cover" alt="" ratio="auto" sizes="100vw" eager />
        <div class="detail-shade"></div>
        <div class="header-info"><h1>{{ trip.title }}</h1><div class="detail-meta"><span v-if="trip.location"><Icon name="pin" />{{ trip.location }}</span><span v-if="trip.date"><Icon name="calendar" />{{ trip.date }}</span><span><Icon name="photo" />{{ t('trip.photos', { n: trip.photos.length }) }}</span></div></div>
      </section>
      <div v-if="trip.description" class="trip-intro"><p>{{ trip.description }}</p></div>
      <div class="album-heading">
        <h2>{{ t('trip.collection') }}</h2>
        <div class="album-controls">
          <div v-if="trip.photos.length" class="view-switch" role="group" :aria-label="t('trip.layoutLabel')">
            <button :class="{ active: layout === 'masonry' }" :aria-pressed="layout === 'masonry'" :aria-label="t('trip.masonry')" @click="layout = 'masonry'">
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="2" y="2" width="6" height="10" rx="1" /><rect x="12" y="2" width="6" height="5" rx="1" /><rect x="2" y="15" width="6" height="3" rx="1" /><rect x="12" y="10" width="6" height="8" rx="1" /></svg>
              <span>{{ t('trip.masonry') }}</span>
            </button>
            <button :class="{ active: layout === 'grid' }" :aria-pressed="layout === 'grid'" :aria-label="t('trip.grid')" @click="layout = 'grid'">
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="2" y="2" width="6" height="6" rx="1" /><rect x="12" y="2" width="6" height="6" rx="1" /><rect x="2" y="12" width="6" height="6" rx="1" /><rect x="12" y="12" width="6" height="6" rx="1" /></svg>
              <span>{{ t('trip.grid') }}</span>
            </button>
          </div>
          <button v-if="loggedIn" class="btn btn-primary" @click="showUpload = true"><Icon name="plus" />{{ t('trip.addPhotos') }}</button>
        </div>
      </div>
      <div v-if="trip.photos.length === 0" class="empty-state">
        <div class="empty-icon"><Icon name="camera" /></div><h3>{{ t('trip.empty.title') }}</h3><p>{{ loggedIn ? t('trip.empty.desc') : t('trip.empty.visitor') }}</p><button v-if="loggedIn" class="btn btn-primary" @click="showUpload = true">{{ t('trip.addPhotos') }}</button>
      </div>
      <div v-else class="photo-grid" :class="{ 'uniform-grid': layout === 'grid' }">
        <figure v-for="(photo, index) in trip.photos" :key="photo.id" class="photo-item">
          <button class="photo-open" :aria-label="t('trip.viewPhoto', { n: index + 1 })" @click="openLightbox(index)">
            <TravelImage
              :src="photo.src"
              :alt="photo.caption || t('trip.photoAlt', { n: index + 1 })"
              :ratio="layout === 'grid' ? '1 / 1' : 'auto'"
              :sizes="layout === 'grid' ? '(max-width: 380px) 100vw, (max-width: 900px) 50vw, 33vw' : '(max-width: 600px) 100vw, (max-width: 900px) 50vw, 33vw'"
            />
            <span class="photo-zoom"><Icon name="search" /></span>
          </button>
          <figcaption v-if="photo.caption || loggedIn" class="photo-caption-row">
            <p>{{ photo.caption }}</p>
            <div v-if="loggedIn" class="photo-actions"><button class="icon-btn" :aria-label="t('trip.editCaption')" @click="openEditCaption(photo)"><Icon name="edit" /></button><button class="icon-btn photo-delete" :disabled="deletingId === photo.id" :aria-label="t('home.delete')" @click="handleDeletePhoto(photo.id)"><Icon name="trash" /></button></div>
          </figcaption>
        </figure>
      </div>
    </template>
    <div v-else class="empty-state" role="status">
      <div class="empty-icon"><Icon name="compass" /></div><h3>{{ loadError ? t('trip.loadError') : t('trip.notFound') }}</h3><p v-if="loadError">{{ t('common.loadErrorNote') }}</p><button v-if="loadError" class="btn btn-primary" @click="loadTrip">{{ t('common.retry') }}</button><router-link to="/" class="btn btn-outline">{{ t('trip.back') }}</router-link>
    </div>

    <!-- Edit Caption Modal -->
    <Modal :show="!!editCaptionPhoto" :busy="savingCaption" :error="captionError" :title="t('trip.editCaption')" width="400px" @close="editCaptionPhoto = null">
      <div class="form-group">
        <input
          v-model="editCaptionText"
          :disabled="savingCaption"
          type="text"
          :placeholder="t('trip.upload.captionPh')" :aria-label="t('trip.editCaption')"
          class="caption-edit-input"
          @keydown.enter="onCaptionEnter"
          autofocus
        />
      </div>
      <template #footer>
        <button class="btn btn-outline" @click="editCaptionPhoto = null" :disabled="savingCaption">{{ t('common.cancel') }}</button>
        <button class="btn btn-primary" :disabled="savingCaption" @click="handleSaveCaption">{{ savingCaption ? t('trip.caption.saving') : t('common.save') }}</button>
      </template>
    </Modal>

    <!-- Upload Modal -->
    <Modal :show="showUpload" :busy="uploading" :error="uploadError" :title="t('trip.upload.title')" width="560px" @close="showUpload = false">
      <p class="upload-limit">{{ t('trip.upload.limit') }}</p>
      <PhotoUploader
        :disabled="uploading"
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
            :disabled="uploading"
            :aria-label="file.name"
            type="text"
            :placeholder="t('trip.upload.captionPh')"
            class="caption-input"
          />
        </div>
      </div>
      <template #footer>
        <button class="btn btn-outline" @click="showUpload = false" :disabled="uploading">{{ t('trip.upload.cancel') }}</button>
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
      @settled="albumPreload.settle"
    />
  </div>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { useRoute } from 'vue-router'
import { fetchTrip, uploadPhotos, updatePhoto, deletePhoto } from '../api'
import { useI18n } from '../i18n'
import { errorMessage } from '../feedback'
import { useAlbumPreload } from '../composables/useAlbumPreload'
import { loggedIn } from '../stores/auth'
import { toastSuccess, toastError } from '../stores/toast'
import { showConfirm } from '../stores/confirm'
import TravelImage from '../components/TravelImage.vue'
import Modal from '../components/Modal.vue'
import PhotoUploader from '../components/PhotoUploader.vue'
import Lightbox from '../components/Lightbox.vue'
import Icon from '../components/Icon.vue'

const { t } = useI18n()
const route = useRoute()
const trip = ref(null)
const loading = ref(true)
const loadError = ref(false)
const layout = ref(localStorage.getItem('travel_photo_layout') === 'grid' ? 'grid' : 'masonry')
watch(layout, value => localStorage.setItem('travel_photo_layout', value))
const savingCaption = ref(false)
const showUpload = ref(false)
const uploading = ref(false)
const uploadError = ref('')
const captionError = ref('')
watch(showUpload, open => { if (open) uploadError.value = '' })
const uploader = ref(null)
const selectedFiles = ref([])
const captions = ref([])
const deletingId = ref(null)
const editCaptionPhoto = ref(null)
const editCaptionText = ref('')

const lightbox = reactive({ show: false, index: 0, src: '', caption: '' })
const albumPreload = useAlbumPreload(() => trip.value?.photos || [])

async function loadTrip() {
  loading.value = true
  loadError.value = false
  lightbox.show = false
  lightbox.src = ''
  albumPreload.reset()
  try {
    trip.value = await fetchTrip(route.params.id)
  } catch (error) {
    loadError.value = error.status !== 404
    trip.value = null
  } finally {
    loading.value = false
  }
}

function onPhotosSelect(files) {
  const oldFiles = selectedFiles.value
  const oldCaptions = captions.value
  selectedFiles.value = [...files]
  captions.value = files.map(file => {
    const index = oldFiles.indexOf(file)
    return index >= 0 ? oldCaptions[index] || '' : ''
  })
}

async function handleUpload() {
  if (uploading.value || selectedFiles.value.length === 0) return
  uploadError.value = ''
  uploading.value = true
  try {
    const fd = new FormData()
    selectedFiles.value.forEach(f => fd.append('photos', f))
    captions.value.forEach(c => fd.append('captions', c))
    const newPhotos = await uploadPhotos(route.params.id, fd)
    trip.value.photos.push(...newPhotos)
    if (!trip.value.cover && newPhotos.length) {
      trip.value.cover = newPhotos[0].src
      trip.value.coverPublicId = newPhotos[0].publicId
    }
    selectedFiles.value = []
    captions.value = []
    uploader.value?.reset()
    showUpload.value = false
    toastSuccess(t('trip.upload.success'))
  } catch (error) {
    uploadError.value = errorMessage(error, t, 'trip.upload.fail')
  } finally {
    uploading.value = false
  }
}

async function handleDeletePhoto(photoId) {
  const ok = await showConfirm(t('trip.confirmDeletePhoto'), t('home.delete'))
  if (!ok) return
  deletingId.value = photoId
  try {
    const deleted = trip.value.photos.find(photo => photo.id === photoId)
    await deletePhoto(route.params.id, photoId)
    trip.value.photos = trip.value.photos.filter(p => p.id !== photoId)
    if (deleted?.src === trip.value.cover) {
      trip.value.cover = trip.value.photos[0]?.src || ''
      trip.value.coverPublicId = trip.value.photos[0]?.publicId || ''
    }
    toastSuccess(t('feedback.photoDeleted'))
  } catch (error) {
    toastError(errorMessage(error, t, 'trip.photo.deleteFail'))
  } finally {
    deletingId.value = null
  }
}

function openEditCaption(photo) {
  captionError.value = ''
  editCaptionPhoto.value = photo
  editCaptionText.value = photo.caption
}

function onCaptionEnter(event) {
  event.preventDefault()
  if (event.isComposing || event.keyCode === 229) return
  handleSaveCaption()
}

async function handleSaveCaption() {
  const photo = editCaptionPhoto.value
  if (!photo || savingCaption.value) return
  captionError.value = ''
  savingCaption.value = true
  try {
    await updatePhoto(route.params.id, photo.id, { caption: editCaptionText.value })
    photo.caption = editCaptionText.value
    editCaptionPhoto.value = null
    toastSuccess(t('trip.caption.updated'))
  } catch (error) {
    captionError.value = errorMessage(error, t, 'trip.caption.updateFail')
  } finally {
    savingCaption.value = false
  }
}

function openLightbox(index) {
  albumPreload.prioritize(index)
  lightbox.index = index
  lightbox.src = trip.value.photos[index].src
  lightbox.caption = trip.value.photos[index].caption
  lightbox.show = true
}

function navLightbox(dir) {
  const photos = trip.value?.photos
  if (!photos?.length) return
  let next = (lightbox.index + dir + photos.length) % photos.length
  albumPreload.prioritize(next)
  lightbox.index = next
  lightbox.src = photos[next].src
  lightbox.caption = photos[next].caption
}

watch(() => route.params.id, loadTrip, { immediate: true })
</script>

<style scoped>
.back-link { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; margin-bottom: 12px; padding: 8px 0; color: var(--text-secondary); font-size: .9375rem; }
.back-link:hover { color: var(--accent); }
.back-link .icon { width: 18px; height: 18px; }
.detail-hero { position: relative; display: flex; align-items: flex-end; min-height: 400px; isolation: isolate; overflow: hidden; border-radius: var(--radius-lg); background: var(--hero-bg); color: var(--on-dark); }
.detail-cover, .detail-shade { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1; }
.detail-shade { background: linear-gradient(0deg, rgb(12 31 23 / 96%), rgb(12 31 23 / 58%) 55%, rgb(12 31 23 / 14%)); }
.header-info { padding: clamp(24px, 4vw, 48px); width: 100%; }
.header-info h1 { font-family: var(--font-display); font-size: clamp(2rem, 4vw, 3.2rem); font-weight: 500; line-height: 1.5; letter-spacing: -.025em; overflow-wrap: anywhere; text-wrap: balance; }
.detail-meta { display: flex; flex-wrap: wrap; gap: 10px 24px; margin-top: 18px; font-size: .9375rem; color: var(--on-dark-muted); }
.detail-meta span { display: flex; align-items: center; gap: 8px; min-width: 0; overflow-wrap: anywhere; }
.detail-meta .icon { width: 18px; height: 18px; }
.trip-intro { max-width: 820px; margin: 28px 0; padding-left: 20px; border-left: 2px solid var(--control-border); }
.trip-intro p { font-size: 1rem; color: var(--text-secondary); line-height: 1.9; white-space: pre-line; overflow-wrap: anywhere; }
.album-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 20px; margin: 36px 0 24px; padding-bottom: 22px; border-bottom: 1px solid var(--border); }
.album-heading h2 { font-family: var(--font-display); font-weight: 500; font-size: 1.75rem; letter-spacing: -.025em; }
.album-controls { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }
.view-switch { display: flex; gap: 8px; padding: 4px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-card); }
.view-switch button { display: flex; align-items: center; justify-content: center; gap: 8px; min-width: 44px; min-height: 44px; padding: 8px 12px; border-radius: 8px; color: var(--text-secondary); font-size: .875rem; transition: color .2s, background .2s; }
.view-switch button:hover { background: var(--accent-light); color: var(--accent); }
.view-switch button.active { background: var(--accent); color: white; }
.view-switch svg { width: 18px; height: 18px; flex-shrink: 0; }
.photo-grid { columns: 3; column-gap: 24px; }
.photo-item { break-inside: avoid; min-width: 0; margin-bottom: 24px; border: 1px solid var(--border); border-radius: 12px; overflow: hidden; background: var(--bg-card); }
.photo-open { display: block; position: relative; width: 100%; overflow: hidden; background: var(--accent-light); }
.photo-open:focus-visible { outline-offset: -5px; }
.photo-open :deep(img) { width: 100%; height: auto; min-height: 90px; transition: transform .25s; }
.photo-open :deep(.image-fallback) { min-height: 240px; }
.photo-zoom { position: absolute; inset: 0; display: grid; place-items: center; opacity: 0; color: white; background: rgb(12 35 25 / 22%); pointer-events: none; transition: opacity .2s; }
.photo-zoom .icon { width: 32px; height: 32px; filter: drop-shadow(0 1px 4px #333); }
.photo-open:focus-visible .photo-zoom { opacity: 1; }
@media (hover: hover) {
  .photo-open:hover :deep(img) { transform: scale(1.025); }
  .photo-open:hover .photo-zoom { opacity: 1; }
}
.photo-caption-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 60px; padding: 8px 14px; }
.photo-caption-row p { flex: 1; min-width: 0; font-size: .9375rem; color: var(--text-secondary); line-height: 1.7; overflow-wrap: anywhere; }
.photo-actions { display: flex; flex-shrink: 0; gap: 8px; }
.photo-actions .icon-btn { border-radius: 8px; }
.photo-actions .icon { width: 17px; height: 17px; }
.photo-delete:hover { color: var(--danger); background: #fff0ec; }
.uniform-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; columns: auto; }
.uniform-grid .photo-item { margin: 0; }
.uniform-grid .photo-open { aspect-ratio: 1; }
.uniform-grid .photo-open > .travel-image { height: 100%; }
.uniform-grid .photo-open :deep(img) { height: 100%; object-fit: cover; }
.upload-captions { margin-top: 20px; }
.captions-hint { margin-bottom: 16px; font-size: .875rem; color: var(--text-secondary); }
.caption-row { display: flex; align-items: center; gap: 14px; margin-bottom: 12px; }
.caption-name { width: 120px; flex-shrink: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .8125rem; color: var(--text-secondary); }
.caption-input { font-size: 1rem; }
.upload-limit { margin-bottom: 16px; font-size: .875rem; color: var(--text-secondary); }
.empty-state .btn { margin-inline: 5px; }
@media (max-width: 900px) {
  .photo-grid { columns: 2; }
  .uniform-grid { columns: auto; grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 600px) {
  .detail-hero { min-height: 300px; border-radius: 18px; }
  .header-info { padding: 24px; }
  .detail-meta { font-size: .875rem; gap: 10px 16px; }
  .album-heading { align-items: flex-start; margin-top: 28px; gap: 16px; }
  .album-heading h2 { font-size: 1.5rem; }
  .album-controls { width: 100%; justify-content: space-between; }
  .view-switch button span { display: none; }
  .photo-grid { columns: 1; }
  .photo-caption-row { padding: 8px 12px; }
  .uniform-grid { columns: auto; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .uniform-grid .photo-caption-row { flex-wrap: wrap; }
  .uniform-grid .photo-caption-row p { flex-basis: 100%; }
  .caption-row { flex-direction: column; align-items: flex-start; gap: 6px; }
  .caption-name { width: 100%; }
}
@media (max-width: 380px) { .uniform-grid { grid-template-columns: 1fr; } }
</style>
