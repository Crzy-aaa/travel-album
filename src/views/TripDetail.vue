<template>
  <div class="trip-detail" :aria-busy="loading">
    <div v-if="loading" class="detail-skeleton" role="status" :aria-label="t('trip.loading')"><div class="skeleton" style="height:340px"></div><div class="skeleton" style="height:28px;width:40%;margin:32px 0"></div><div class="skeleton" style="height:280px"></div></div>
    <template v-else-if="trip">
      <router-link to="/" class="back-link"><Icon name="back" />{{ t('trip.back') }}</router-link>
      <section class="detail-hero">
        <TravelImage v-if="trip.cover" class="detail-cover" :src="trip.cover" alt="" ratio="auto" sizes="100vw" eager />
        <div class="detail-shade"></div>
        <div class="header-info"><span class="eyebrow">{{ t('trip.kicker') }}</span><h1>{{ trip.title }}</h1><div class="detail-meta"><span v-if="trip.location"><Icon name="pin" />{{ trip.location }}</span><span v-if="trip.date"><Icon name="calendar" />{{ trip.date }}</span><span><Icon name="photo" />{{ t('trip.photos', { n: trip.photos.length }) }}</span></div></div>
      </section>
      <div v-if="trip.description" class="trip-intro"><span class="intro-mark" aria-hidden="true">“</span><p>{{ trip.description }}</p></div>
      <div class="album-heading">
        <div><span class="eyebrow">THE PHOTO DIARY</span><h2>{{ t('trip.collection') }}</h2><p>{{ t('trip.collectionNote') }}</p></div>
        <div class="album-controls">
          <div class="view-switch" v-if="trip.photos.length" role="group" :aria-label="t('trip.layoutLabel')"><button :class="{ active: layout === 'masonry' }" :aria-pressed="layout === 'masonry'" :aria-label="t('trip.masonry')" :title="t('trip.masonry')" @click="layout = 'masonry'"><svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="2" y="2" width="6" height="10" rx="1" /><rect x="12" y="2" width="6" height="5" rx="1" /><rect x="2" y="15" width="6" height="3" rx="1" /><rect x="12" y="10" width="6" height="8" rx="1" /></svg></button><button :class="{ active: layout === 'grid' }" :aria-pressed="layout === 'grid'" :aria-label="t('trip.grid')" :title="t('trip.grid')" @click="layout = 'grid'"><svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="2" y="2" width="6" height="6" rx="1" /><rect x="12" y="2" width="6" height="6" rx="1" /><rect x="2" y="12" width="6" height="6" rx="1" /><rect x="12" y="12" width="6" height="6" rx="1" /></svg></button></div>
          <button v-if="loggedIn" class="btn btn-primary" @click="showUpload = true"><Icon name="plus" />{{ t('trip.addPhotos') }}</button>
        </div>
      </div>
      <div v-if="trip.photos.length === 0" class="empty-state">
        <div class="empty-icon"><Icon name="camera" /></div><h3>{{ t('trip.empty.title') }}</h3><p>{{ loggedIn ? t('trip.empty.desc') : t('trip.empty.visitor') }}</p><button v-if="loggedIn" class="btn btn-primary" @click="showUpload = true">{{ t('trip.addPhotos') }}</button>
      </div>
      <div v-else class="photo-grid" :class="{ 'uniform-grid': layout === 'grid' }">
        <figure v-for="(photo, index) in trip.photos" :key="photo.id" class="photo-item">
          <button class="photo-open" :aria-label="t('trip.viewPhoto', { n: index + 1 })" @click="openLightbox(index)">
            <TravelImage :src="photo.src" :alt="photo.caption || t('trip.photoAlt', { n: index + 1 })" :ratio="layout === 'grid' ? '1 / 1' : 'auto'" sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 33vw" />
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
.back-link { display: inline-flex; align-items: center; gap: 9px; margin-bottom: 22px; color: var(--text-secondary); font-size: 0.8rem; }
.back-link:hover { color: var(--accent); }
.back-link .icon { width: 16px; height: 16px; }
.detail-hero { position: relative; min-height: 340px; display: flex; align-items: flex-end; background: #385847; border-radius: 16px; overflow: hidden; color: #fff; }
.detail-cover, .detail-shade { position: absolute; inset: 0; width: 100%; height: 100%; }
.detail-cover { object-fit: cover; }
.detail-shade { background: linear-gradient(0deg, rgb(12 31 23 / 83%), rgb(12 31 23 / 10%) 100%); }
.header-info { position: relative; padding: 40px 44px; width: 100%; }
.header-info .eyebrow { color: #eed5ad; font-size: 0.75rem; }
.header-info h1 { font-family: var(--font-display); font-size: clamp(2rem, 4vw, 3rem); font-weight: 500; margin: 14px 0 18px; line-height: 1.5; overflow-wrap: anywhere; }
.detail-meta { display: flex; flex-wrap: wrap; gap: 12px 26px; font-size: 0.78rem; color: #e3e9dc; }
.detail-meta span { display: flex; align-items: center; gap: 7px; }
.detail-meta .icon { width: 15px; height: 15px; }
.trip-intro { display: flex; gap: 20px; align-items: flex-start; margin: 26px 0; padding: 10px 28px; border-left: 2px solid #c7cfba; }
.intro-mark { font-family: Georgia, serif; color: #a1b096; font-size: 3.5rem; line-height: 1; }
.trip-intro p { font-size: 0.9rem; color: var(--text-secondary); line-height: 1.95; padding-top: 6px; white-space: pre-line; overflow-wrap: anywhere; }
.album-heading { display: flex; justify-content: space-between; align-items: center; gap: 20px; margin: 42px 0 25px; padding-bottom: 24px; border-bottom: 1px solid var(--border); }
.album-heading h2 { font-family: var(--font-display); font-weight: 600; font-size: 1.55rem; margin: 6px 0 8px; }
.album-heading p { font-size: 0.8rem; color: var(--text-secondary); }
.album-controls { display: flex; align-items: center; gap: 14px; flex-shrink: 0; }
.view-switch { display: flex; padding: 4px; gap: 8px; border: 1px solid var(--border); border-radius: 8px; }
.view-switch button { width: 44px; height: 44px; border-radius: 5px; display: grid; place-items: center; color: var(--text-muted); }
.view-switch button.active { background: var(--accent); color: white; }
.view-switch svg { width: 17px; height: 17px; }
.photo-grid { columns: 3; column-gap: 22px; }
.photo-item { break-inside: avoid; margin-bottom: 22px; background: white; border: 1px solid #e3e4d9; border-radius: 10px; overflow: hidden; box-shadow: var(--shadow-sm); }
.photo-open { display: block; position: relative; width: 100%; overflow: hidden; background: var(--accent-light); }
.photo-open:focus-visible { outline-offset: -5px; }
.photo-open :deep(img) { width: 100%; height: auto; transition: transform .4s; min-height: 90px; }
.photo-open :deep(.image-fallback) { min-height: 240px; }
.photo-open:hover :deep(img) { transform: scale(1.025); }
.photo-zoom { position: absolute; inset: 0; display: grid; place-items: center; background: rgb(12 35 25 / 15%); opacity: 0; transition: opacity .2s; color: white; pointer-events: none; }
.photo-zoom .icon { width: 32px; height: 32px; filter: drop-shadow(0 1px 4px #333); }
.photo-open:hover .photo-zoom, .photo-open:focus-visible .photo-zoom { opacity: 1; }
.photo-caption-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; gap: 8px; min-height: 53px; }
.photo-caption-row p { flex: 1; color: var(--text-secondary); font-size: 0.9375rem; line-height: 1.7; overflow-wrap: anywhere; min-width: 0; }
.photo-actions { display: flex; flex-shrink: 0; gap: 8px; }
.photo-actions .icon-btn { width: 44px; height: 44px; border-radius: 6px; }
.photo-actions .icon { width: 14px; height: 14px; }
.photo-delete:hover { color: var(--danger); background: #fff0ec; }
.uniform-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px; columns: auto; }
.uniform-grid .photo-item { margin: 0; }
.uniform-grid .photo-open { aspect-ratio: 1; }
.uniform-grid .photo-open > .travel-image { height: 100%; }
.uniform-grid .photo-open :deep(img) { height: 100%; object-fit: cover; }
.photo-error { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; min-height: 220px; font-size: 0.8rem; color: var(--text-secondary); }
.photo-error .icon { width: 32px; height: 32px; }
.upload-captions { margin-top: 20px; }
.captions-hint { color: var(--text-secondary); font-size: 0.78rem; margin-bottom: 15px; }
.caption-row { display: flex; align-items: center; gap: 14px; margin-bottom: 10px; }
.caption-name { width: 120px; flex-shrink: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; color: var(--text-secondary); }
.caption-input { font-size: 1rem; }
.upload-limit { font-size: 0.75rem; color: var(--text-secondary); margin-bottom: 16px; }
.empty-state .btn { margin-inline: 5px; }
@media (max-width: 900px) { .photo-grid { columns: 2; } .uniform-grid { columns: auto; grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 600px) { .detail-hero { min-height: 290px; } .header-info { padding: 30px 24px; } .header-info h1 { font-size: 2rem; } .detail-meta { gap: 12px 18px; font-size: 0.75rem; } .trip-intro { padding: 8px 15px; gap: 10px; } .album-heading { align-items: flex-start; flex-direction: column; margin-top: 30px; } .album-controls { width: 100%; justify-content: space-between; } .photo-grid { columns: 1; } .uniform-grid { columns: auto; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .uniform-grid .photo-caption-row { flex-wrap: wrap; padding: 12px; } .uniform-grid .photo-caption-row p { flex-basis: 100%; } .caption-row { flex-direction: column; align-items: flex-start; gap: 4px; } .caption-name { width: 100%; } }
</style>
