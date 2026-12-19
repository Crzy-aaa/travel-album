<template>
  <div class="home">
    <section class="hero" :aria-label="t('home.title')">
      <TravelImage class="hero-image" :src="heroImage" :alt="featuredTrip?.title || t('home.heroImageAlt')" ratio="auto" sizes="100vw" eager />
      <div class="hero-content">
        <span class="eyebrow">{{ t('home.title') }}</span>
        <h1>{{ t('home.headline1') }}<br /><em>{{ t('home.headline2') }}</em></h1>
        <p class="hero-subtitle">{{ t('home.editorialNote') }}</p>
        <a href="#journeys" class="btn btn-primary hero-cta">{{ t('home.explore') }}<Icon name="arrow" /></a>
      </div>
      <router-link v-if="featuredTrip && !loading && !loadError" :to="`/trip/${featuredTrip.id}`" class="featured-caption">
        <span><span class="featured-label">{{ t('home.latestJourney') }}<span v-if="featuredTrip.date"> · {{ featuredTrip.date }}</span></span><strong>{{ featuredTrip.title }}</strong><span class="featured-location" v-if="featuredTrip.location"><Icon name="pin" />{{ featuredTrip.location }}</span></span>
        <span class="featured-arrow"><Icon name="arrow" /></span>
      </router-link>
    </section>

    <div class="journal-summary">
      <dl class="summary-numbers" v-if="!loading && !loadError">
        <div><dt><Icon name="compass" />{{ t('home.tripUnit') }}</dt><dd>{{ trips.length }}</dd></div>
        <div><dt><Icon name="photo" />{{ t('home.photoUnit') }}</dt><dd>{{ totalPhotos }}</dd></div>
        <div><dt><Icon name="pin" />{{ t('home.locationUnit') }}</dt><dd>{{ locationCount }}</dd></div>
      </dl>
      <div v-else-if="loading" class="summary-loading skeleton" aria-hidden="true"></div>
    </div>

    <section id="journeys" class="trips-section" :aria-busy="loading">
      <div class="section-heading">
        <h2>{{ t('home.collection') }}</h2>
        <button v-if="loggedIn" class="btn btn-primary" @click="showCreate = true"><Icon name="plus" />{{ t('home.createTrip') }}</button>
      </div>
      <div class="collection-toolbar">
        <div class="year-tabs" role="group" :aria-label="t('home.filterYear')">
          <button :class="{ selected: !selectedYear }" :aria-pressed="!selectedYear" @click="selectedYear = ''">{{ t('home.allTrips') }}<span>{{ trips.length }}</span></button>
          <button v-for="year in years" :key="year" :class="{ selected: selectedYear === year }" :aria-pressed="selectedYear === year" @click="selectedYear = year">{{ year }}</button>
        </div>
        <div class="collection-controls">
          <div class="search-control"><label for="journey-search">{{ t('home.searchLabel') }}</label><div class="search-field"><Icon name="search" /><input id="journey-search" ref="searchInput" v-model="search" type="search" :placeholder="t('home.search')" /></div></div>
          <div class="sort-control"><label for="journey-sort">{{ t('home.sort') }}</label><select id="journey-sort" v-model="sortOrder"><option value="newest">{{ t('home.newest') }}</option><option value="oldest">{{ t('home.oldest') }}</option><option value="photos">{{ t('home.mostPhotos') }}</option></select></div>
        </div>
      </div>
      <div v-if="!loading && !loadError" class="collection-status">
        <p role="status" aria-live="polite" aria-atomic="true">{{ t('home.results', { n: filteredTrips.length, total: trips.length }) }}</p>
        <button v-if="hasFilters" class="reset-filters" @click="resetFilters"><Icon name="close" />{{ t('home.resetFilters') }}</button>
      </div>

      <div v-if="loading" class="trips-grid" role="status" :aria-label="t('home.loading')">
        <div v-for="i in 3" :key="i" class="trip-card skeleton-card"><div class="skeleton card-cover-skeleton"></div><div class="card-body"><div class="skeleton" style="height:24px;width:65%;margin-bottom:16px"></div><div class="skeleton" style="height:16px;width:45%;margin-bottom:24px"></div><div class="skeleton" style="height:16px;width:80%"></div></div></div>
      </div>
      <div v-else-if="loadError" class="empty-state" role="alert">
        <div class="empty-icon"><Icon name="globe" /></div><h3>{{ t('common.loadError') }}</h3><p>{{ t('common.loadErrorNote') }}</p><button class="btn btn-primary" @click="loadTrips">{{ t('common.retry') }}</button>
      </div>
      <div v-else-if="trips.length === 0" class="empty-state">
        <div class="empty-icon"><Icon name="compass" /></div><h3>{{ t('home.empty.title') }}</h3><p>{{ loggedIn ? t('home.empty.desc') : t('home.empty.visitor') }}</p><button v-if="loggedIn" class="btn btn-primary" @click="showCreate = true"><Icon name="plus" />{{ t('home.createTrip') }}</button>
      </div>
      <div v-else-if="filteredTrips.length === 0" class="empty-state">
        <div class="empty-icon"><Icon name="search" /></div><h3>{{ t('home.noResults') }}</h3><p>{{ t('home.noResultsNote') }}</p><button class="btn btn-outline" @click="resetFilters">{{ t('home.clearFilters') }}</button>
      </div>
      <div v-else class="trips-grid" :class="{ 'single-journey': filteredTrips.length === 1 }">
        <article v-for="trip in filteredTrips" :key="trip.id" class="trip-card">
          <router-link :to="`/trip/${trip.id}`" class="card-link" :aria-label="t('home.viewTrip', { title: trip.title })">
            <div class="card-cover">
              <TravelImage :src="trip.cover" :alt="trip.title" ratio="3 / 2" :sizes="filteredTrips.length === 1 ? '(max-width: 760px) 100vw, 55vw' : '(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw'" />
              <span v-if="trip.date" class="card-date"><Icon name="calendar" />{{ trip.date }}</span>
            </div>
            <div class="card-body">
              <h3 class="card-title">{{ trip.title }}</h3>
              <span v-if="trip.location" class="card-location"><Icon name="pin" />{{ trip.location }}</span>
              <p v-if="trip.description" class="card-desc">{{ trip.description }}</p>
              <span class="card-discover">{{ t('home.view') }}<Icon name="arrow" /></span>
            </div>
          </router-link>
          <div class="card-footer">
            <span class="photo-count"><Icon name="photo" />{{ t('home.photos', { n: trip.photosCount ?? 0 }) }}</span>
            <div v-if="loggedIn" class="card-actions">
              <button class="icon-btn" @click="openEdit(trip)" :title="t('home.edit')" :aria-label="t('home.edit')"><Icon name="edit" /></button>
              <button class="icon-btn btn-icon-danger" @click="confirmDelete(trip)" :disabled="deletingTripId === trip.id" :title="t('home.delete')" :aria-label="t('home.delete')"><Icon name="trash" /></button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- Create Trip Modal -->
    <Modal :show="showCreate" :busy="creating" :error="createError" :title="t('home.form.title')" @close="showCreate = false">
      <form @submit.prevent="handleCreate">
        <div class="form-group">
          <label for="create-title">{{ t('home.form.name') }}</label>
          <input id="create-title" v-model="form.title" :disabled="creating" type="text" :placeholder="t('home.form.namePh')" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="create-location">{{ t('home.form.location') }}</label>
            <input id="create-location" v-model="form.location" :disabled="creating" type="text" :placeholder="t('home.form.locationPh')" />
          </div>
          <div class="form-group">
            <label for="create-date">{{ t('home.form.date') }}</label>
            <input id="create-date" v-model="form.date" :disabled="creating" type="month" />
          </div>
        </div>
        <div class="form-group">
          <label for="create-description">{{ t('home.form.desc') }}</label>
          <textarea id="create-description" v-model="form.description" :disabled="creating" rows="3" :placeholder="t('home.form.descPh')" />
        </div>
        <div class="form-group">
          <label>{{ t('home.form.cover') }}</label>
          <PhotoUploader :disabled="creating" ref="uploader" :placeholder="t('home.form.coverPh')" @update="onCoverSelect" />
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-outline" @click="showCreate = false" :disabled="creating">{{ t('home.form.cancel') }}</button>
          <button type="submit" class="btn btn-primary" :disabled="creating">
            {{ creating ? t('home.form.creating') : t('home.form.create') }}
          </button>
        </div>
      </form>
    </Modal>

    <!-- Edit Trip Modal -->
    <Modal :show="showEdit" :busy="editing" :error="editError" :title="t('home.form.editTitle')" @close="showEdit = false">
      <form @submit.prevent="handleEdit">
        <div class="form-group">
          <label for="edit-title">{{ t('home.form.name') }}</label>
          <input id="edit-title" v-model="editForm.title" :disabled="editing" type="text" :placeholder="t('home.form.namePh')" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="edit-location">{{ t('home.form.location') }}</label>
            <input id="edit-location" v-model="editForm.location" :disabled="editing" type="text" :placeholder="t('home.form.locationPh')" />
          </div>
          <div class="form-group">
            <label for="edit-date">{{ t('home.form.date') }}</label>
            <input id="edit-date" v-model="editForm.date" :disabled="editing" type="month" />
          </div>
        </div>
        <div class="form-group">
          <label for="edit-description">{{ t('home.form.desc') }}</label>
          <textarea id="edit-description" v-model="editForm.description" :disabled="editing" rows="3" :placeholder="t('home.form.descPh')" />
        </div>
        <div class="form-group">
          <label>{{ t('home.form.cover') }}</label>
          <PhotoUploader :disabled="editing" ref="editUploader" :placeholder="t('home.form.coverPh')" @update="f => editCoverFile = f[0] || null" />
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-outline" @click="showEdit = false" :disabled="editing">{{ t('home.form.cancel') }}</button>
          <button type="submit" class="btn btn-primary" :disabled="editing">
            {{ editing ? t('home.form.saving') : t('home.form.save') }}
          </button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchTrips, createTrip, updateTrip, deleteTrip } from '../api'
import { useI18n } from '../i18n'
import { errorMessage } from '../feedback'
import { loggedIn } from '../stores/auth'
import { toastSuccess, toastError } from '../stores/toast'
import { showConfirm } from '../stores/confirm'
import Modal from '../components/Modal.vue'
import PhotoUploader from '../components/PhotoUploader.vue'
import Icon from '../components/Icon.vue'
import TravelImage from '../components/TravelImage.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const trips = ref([])
const loading = ref(true)
const loadError = ref(false)
const search = ref('')
const selectedYear = ref('')
const sortOrder = ref('newest')
const searchInput = ref(null)
const hasFilters = computed(() => Boolean(search.value.trim() || selectedYear.value))
const featuredTrip = computed(() => [...trips.value].sort((a, b) =>
  (b.date || b.createdAt || '').localeCompare(a.date || a.createdAt || ''))[0])
const heroImage = computed(() => featuredTrip.value?.cover || '/hero-bg.jpg')
async function resetFilters() {
  search.value = ''
  selectedYear.value = ''
  await nextTick()
  searchInput.value?.focus()
}
const years = computed(() => [...new Set(trips.value.map(trip => trip.date?.match(/^\d{4}/)?.[0]).filter(Boolean))].sort().reverse())
const totalPhotos = computed(() => trips.value.reduce((sum, trip) => sum + (trip.photosCount || 0), 0))
const locationCount = computed(() => new Set(trips.value.map(trip => trip.location?.trim()).filter(Boolean)).size)
const filteredTrips = computed(() => {
  const query = search.value.trim().toLocaleLowerCase()
  return trips.value.filter(trip => (!selectedYear.value || trip.date?.startsWith(selectedYear.value)) &&
    (!query || [trip.title, trip.location, trip.description].some(value => value?.toLocaleLowerCase().includes(query))))
    .sort((a, b) => {
      if (sortOrder.value === 'photos') return (b.photosCount || 0) - (a.photosCount || 0)
      const compared = (a.date || a.createdAt || '').localeCompare(b.date || b.createdAt || '')
      return sortOrder.value === 'oldest' ? compared : -compared
    })
})
const showCreate = ref(false)
const creating = ref(false)
const createError = ref('')
watch(showCreate, open => { if (open) createError.value = '' })
const uploader = ref(null)
const coverFile = ref(null)

const form = ref({ title: '', location: '', date: '', description: '' })

// Edit state
const showEdit = ref(false)
const editing = ref(false)
const editError = ref('')
const editingId = ref(null)
const editForm = ref({ title: '', location: '', date: '', description: '' })
const editUploader = ref(null)
const editCoverFile = ref(null)
const deletingTripId = ref(null)

async function loadTrips() {
  loading.value = true
  loadError.value = false
  try {
    trips.value = await fetchTrips()
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

function onCoverSelect(files) {
  coverFile.value = files[0] || null
}

async function handleCreate() {
  if (creating.value) return
  createError.value = ''
  if (!form.value.title.trim()) { createError.value = t('feedback.title'); return }
  creating.value = true
  try {
    const fd = new FormData()
    fd.append('title', form.value.title.trim())
    fd.append('location', form.value.location)
    fd.append('date', form.value.date)
    fd.append('description', form.value.description)
    if (coverFile.value) fd.append('cover', coverFile.value)

    const created = await createTrip(fd)
    trips.value = [{ ...created, photosCount: created.photos?.length ?? 0 }, ...trips.value.filter(trip => trip.id !== created.id)]
    search.value = ''
    selectedYear.value = ''
    sortOrder.value = 'newest'
    loadError.value = false
    form.value = { title: '', location: '', date: '', description: '' }
    coverFile.value = null
    uploader.value?.reset()
    showCreate.value = false
    toastSuccess(t('home.form.createSuccess'))
  } catch (error) {
    createError.value = errorMessage(error, t, 'home.form.createFail')
  } finally {
    creating.value = false
  }
}

function openEdit(trip) {
  editError.value = ''
  editingId.value = trip.id
  editForm.value = { title: trip.title, location: trip.location, date: trip.date, description: trip.description }
  editCoverFile.value = null
  editUploader.value?.reset()
  showEdit.value = true
}

async function handleEdit() {
  if (editing.value) return
  editError.value = ''
  if (!editForm.value.title.trim()) { editError.value = t('feedback.title'); return }
  editing.value = true
  try {
    const fd = new FormData()
    fd.append('title', editForm.value.title.trim())
    fd.append('location', editForm.value.location)
    fd.append('date', editForm.value.date)
    fd.append('description', editForm.value.description)
    if (editCoverFile.value) fd.append('cover', editCoverFile.value)
    const updated = await updateTrip(editingId.value, fd)
    trips.value = trips.value.map(trip => trip.id === updated.id ? { ...updated, photosCount: updated.photos?.length ?? trip.photosCount } : trip)
    showEdit.value = false
    toastSuccess(t('home.form.saveSuccess'))
  } catch (error) {
    editError.value = errorMessage(error, t, 'home.form.saveFail')
  } finally {
    editing.value = false
  }
}

async function confirmDelete(trip) {
  const ok = await showConfirm(t('home.confirmDelete', { title: trip.title }), t('home.delete'))
  if (!ok) return
  deletingTripId.value = trip.id
  try {
    await deleteTrip(trip.id)
    trips.value = trips.value.filter(item => item.id !== trip.id)
    toastSuccess(t('feedback.tripDeleted'))
  } catch (error) {
    toastError(errorMessage(error, t, 'feedback.deleteFail'))
  } finally {
    deletingTripId.value = null
  }
}

onMounted(loadTrips)

watch(() => route.query.create, (val) => {
  if (val) {
    if (loggedIn.value) {
      showCreate.value = true
    } else {
      router.push('/login?redirect=/?create=1')
    }
    if (loggedIn.value) router.replace({ query: {} })
  }
}, { immediate: true })
</script>

<style scoped>
.hero {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  align-items: end;
  gap: 40px;
  min-height: 520px;
  padding: clamp(28px, 4vw, 56px);
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: var(--hero-bg);
  color: var(--on-dark);
}
.hero-image { position: absolute; inset: 0; z-index: -2; height: 100%; }
.hero-image :deep(img) { height: 100%; }
.hero-image :deep(.image-fallback) { background: var(--hero-bg); }
.hero-image :deep(.image-fallback > *) { visibility: hidden; }
.hero::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(90deg, rgb(13 34 29 / 94%), rgb(13 34 29 / 64%) 65%, rgb(13 34 29 / 62%));
}
.hero-content { min-width: 0; }
.hero-content > .eyebrow { color: var(--on-dark-muted); font-size: .875rem; letter-spacing: .12em; }
.hero h1 {
  margin: 22px 0;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 3.8vw, 3.5rem);
  font-weight: 500;
  line-height: 1.5;
  letter-spacing: -.035em;
  text-wrap: balance;
}
.hero h1 em { color: #f2d3a3; font-style: normal; }
.hero-subtitle { max-width: 30em; font-size: 1rem; color: var(--on-dark-muted); line-height: 1.9; text-wrap: pretty; }
.hero-cta { margin-top: 28px; min-height: 48px; gap: 24px; padding-inline: 22px; background: var(--on-dark); color: var(--hero-bg); }
.hero-cta:hover:not(:disabled) { background: #f2d3a3; color: var(--hero-bg); }
.hero :focus-visible { outline-color: #f2d3a3; }
.featured-caption {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  min-width: 0;
  padding: 24px 0 4px;
  border-top: 1px solid rgb(255 255 255 / 40%);
  align-self: end;
}
.featured-caption > span:first-child { min-width: 0; }
.featured-label { display: block; color: var(--on-dark-muted); font-size: .8125rem; margin-bottom: 8px; }
.featured-caption strong { display: block; font-family: var(--font-display); font-weight: 500; font-size: 1.5rem; line-height: 1.6; overflow-wrap: anywhere; }
.featured-location { display: flex; gap: 6px; align-items: center; margin-top: 8px; font-size: .875rem; color: var(--on-dark-muted); overflow-wrap: anywhere; }
.featured-location .icon { width: 16px; height: 16px; }
.featured-arrow { display: grid; place-items: center; width: 46px; height: 46px; flex-shrink: 0; border: 1px solid rgb(255 255 255 / 55%); border-radius: 50%; transition: background .2s, color .2s; }
.featured-caption:hover .featured-arrow { background: var(--on-dark); color: var(--hero-bg); }
.journal-summary { padding: 28px 0; border-bottom: 1px solid var(--border); }
.journal-summary:empty { display: none; }
.summary-numbers { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.summary-numbers > div { display: flex; align-items: baseline; justify-content: center; gap: 16px; padding: 0 20px; }
.summary-numbers > div + div { border-left: 1px solid var(--border); }
.summary-numbers dt { display: flex; align-items: center; gap: 8px; font-size: .875rem; color: var(--text-secondary); }
.summary-numbers dt .icon { width: 18px; height: 18px; align-self: center; }
.summary-numbers dd { order: -1; font-family: var(--font-display); font-size: 2rem; line-height: 1.4; font-variant-numeric: tabular-nums; }
.summary-loading { height: 44px; max-width: 100%; }
.trips-section { padding-top: 48px; scroll-margin-top: 104px; }
.section-heading { display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; margin-bottom: 24px; }
.section-heading h2 { font-family: var(--font-display); font-size: 1.875rem; font-weight: 500; letter-spacing: -.025em; }
.collection-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  padding: 20px 24px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--bg-card);
}
.year-tabs { display: flex; flex-wrap: wrap; gap: 8px; max-width: 46%; }
.year-tabs button { display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 44px; padding: 10px 15px; font-size: .875rem; color: var(--text-secondary); border: 1px solid transparent; border-radius: var(--radius-sm); transition: background .2s, color .2s; }
.year-tabs button:hover { background: var(--surface-muted); }
.year-tabs button.selected { color: white; background: var(--accent); }
.year-tabs button > span { min-width: 22px; border-radius: 4px; padding: 0 5px; font-size: .75rem; background: rgb(255 255 255 / 18%); }
.collection-controls { display: flex; gap: 12px; min-width: 0; }
.collection-controls label { display: block; margin-bottom: 7px; font-size: .8125rem; color: var(--text-secondary); }
.search-control, .sort-control { min-width: 0; }
.search-field { display: flex; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid var(--control-border); border-radius: var(--radius-sm); background: var(--bg-card); }
.search-field:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
.search-field .icon { width: 18px; height: 18px; color: var(--text-secondary); }
.search-field input { width: 184px; min-width: 0; border: 0; outline: none; background: transparent; min-height: 46px; padding: 10px 0; font-size: 1rem; }
.collection-controls select { min-height: 48px; max-width: 190px; padding: 9px 12px; border: 1px solid var(--control-border); border-radius: var(--radius-sm); background: var(--bg-card); font-size: .9375rem; }
.collection-status { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 4px 12px; min-height: 60px; padding: 8px 2px; font-size: .875rem; color: var(--text-secondary); }
.reset-filters { display: flex; align-items: center; gap: 6px; min-height: 44px; padding-inline: 8px; color: var(--accent); text-decoration: underline; text-underline-offset: 4px; }
.reset-filters .icon { width: 16px; height: 16px; }
.trips-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: stretch; gap: 24px; }
.trip-card { display: flex; flex-direction: column; min-width: 0; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--bg-card); transition: border-color .2s, box-shadow .2s; }
.trip-card:hover { border-color: var(--control-border); box-shadow: var(--shadow-md); }
.card-link { display: flex; flex-direction: column; flex: 1; }
.card-link:focus-visible { outline-offset: -4px; }
.card-cover { position: relative; overflow: hidden; }
.card-cover :deep(img) { transition: transform .3s; }
@media (hover: hover) { .card-link:hover .card-cover :deep(img) { transform: scale(1.025); } }
.card-date { position: absolute; top: 14px; left: 14px; display: flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 6px; background: #fffdf8; color: var(--text-primary); font-size: .8125rem; }
.card-date .icon { width: 15px; height: 15px; }
.card-body { display: flex; flex-direction: column; align-items: flex-start; flex: 1; padding: 22px 24px; }
.card-title { font-family: var(--font-display); font-size: 1.4rem; font-weight: 500; line-height: 1.6; overflow-wrap: anywhere; }
.card-location { display: flex; align-items: center; gap: 6px; margin-top: 8px; font-size: .875rem; color: var(--text-secondary); overflow-wrap: anywhere; }
.card-location .icon { width: 16px; height: 16px; }
.card-desc { margin: 14px 0 0; font-size: .9375rem; line-height: 1.8; color: var(--text-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.card-discover { display: flex; align-items: center; gap: 12px; margin-top: auto; padding-top: 20px; color: var(--accent); font-size: .875rem; font-weight: 600; }
.card-discover .icon { width: 16px; height: 16px; transition: transform .2s; }
.card-link:hover .card-discover .icon { transform: translateX(4px); }
.card-footer { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; min-height: 64px; margin: 0 24px; padding: 8px 0; border-top: 1px solid var(--border-light); }
.photo-count { display: flex; align-items: center; gap: 8px; color: var(--text-secondary); font-size: .875rem; }
.photo-count .icon { width: 17px; height: 17px; }
.card-actions { display: flex; gap: 8px; }
.card-actions .icon-btn { border-radius: var(--radius-sm); }
.card-actions .icon { width: 18px; height: 18px; }
.btn-icon-danger:hover { background: #fff0ec; color: var(--danger); }
.single-journey { grid-template-columns: 1fr; }
.single-journey .trip-card { display: grid; grid-template-columns: 1.15fr 1fr; }
.single-journey .card-link { display: contents; }
.single-journey .card-cover { grid-column: 1; grid-row: 1 / 3; }
.single-journey .card-cover > .travel-image { height: 100%; min-height: 300px; }
.single-journey .card-body { grid-column: 2; padding: 32px; }
.single-journey .card-footer { grid-column: 2; margin: 0 32px; }
.single-journey .card-title { font-size: 1.8rem; }
.single-journey .card-desc { -webkit-line-clamp: 4; }
.single-journey .trip-card:focus-within { outline: 3px solid var(--accent); outline-offset: 4px; }
.skeleton-card { pointer-events: none; }
.card-cover-skeleton { aspect-ratio: 3 / 2; border-radius: 0; }
@media (max-width: 1100px) {
  .hero { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 28px; }
  .hero h1 { font-size: 2.6rem; }
  .trips-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .single-journey { grid-template-columns: 1fr; }
  .collection-toolbar { flex-direction: column; align-items: stretch; gap: 16px; }
  .year-tabs { max-width: 100%; }
  .collection-controls { display: grid; grid-template-columns: minmax(0, 1fr) auto; }
  .search-field input { width: 100%; }
}
@media (max-width: 760px) {
  .hero { grid-template-columns: 1fr; min-height: 0; padding: 32px; gap: 32px; }
  .hero h1 { font-size: clamp(1.8rem, 5.2vw, 2.6rem); line-height: 1.55; }
  .hero-subtitle { max-width: 34em; }
  .hero::after { background: linear-gradient(90deg, rgb(13 34 29 / 88%), rgb(13 34 29 / 62%)); }
  .featured-caption { padding-top: 20px; }
  .featured-caption strong { font-size: 1.25rem; }
  .summary-numbers > div { flex-direction: column; align-items: center; gap: 4px; padding: 0 12px; }
  .summary-numbers dd { font-size: 1.75rem; }
  .trips-section { padding-top: 32px; }
  .section-heading h2 { font-size: 1.625rem; }
  .single-journey .trip-card { display: flex; }
  .single-journey .card-link { display: flex; }
  .single-journey .card-cover > .travel-image { min-height: 0; height: auto; }
  .single-journey .card-body { padding: 24px; }
  .single-journey .card-footer { margin: 0 24px; }
}
@media (max-width: 600px) {
  .hero { padding: 28px 24px; border-radius: 18px; }
  .hero h1 { font-size: clamp(1.65rem, 6.5vw, 2.2rem); margin: 18px 0; }
  .hero-subtitle { font-size: .9375rem; }
  .hero-cta { margin-top: 22px; }
  .featured-caption { gap: 14px; }
  .featured-label { font-size: .8125rem; }
  .journal-summary { padding: 22px 0; }
  .summary-numbers dt { font-size: .8125rem; gap: 5px; }
  .summary-numbers dt .icon { display: none; }
  .section-heading { gap: 16px; }
  .collection-toolbar { padding: 16px; }
  .collection-controls { grid-template-columns: minmax(0, 1fr); }
  .collection-controls select { width: 100%; max-width: none; font-size: 1rem; }
  .year-tabs { gap: 6px; }
  .year-tabs button { padding-inline: 12px; }
  .trips-grid { grid-template-columns: 1fr; gap: 20px; }
  .card-body { padding: 20px; }
  .card-footer { margin-inline: 20px; }
}
</style>
