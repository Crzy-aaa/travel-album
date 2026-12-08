<template>
  <div class="home">
    <section class="hero" :aria-label="t('home.title')">
      <div class="hero-content">
        <span class="eyebrow"><span class="kicker-line"></span>{{ t('home.kicker') }}</span>
        <h1>{{ t('home.headline1') }}<br /><em>{{ t('home.headline2') }}</em></h1>
        <p class="hero-subtitle">{{ t('home.editorialNote') }}</p>
        <a href="#journeys" class="btn btn-primary hero-cta">{{ t('home.explore') }}<Icon name="arrow" /></a>
        <div class="hero-footnote"><Icon name="compass" /><span>{{ t('home.heroNote') }}</span></div>
      </div>
      <div class="hero-visual">
        <TravelImage :src="heroImage" :alt="featuredTrip?.title || t('home.heroImageAlt')" ratio="5 / 4" sizes="(max-width: 760px) 100vw, 55vw" eager />
        <span class="visual-label" aria-hidden="true">POSTCARDS FROM THE ROAD</span>
        <router-link v-if="featuredTrip && !loading && !loadError" :to="`/trip/${featuredTrip.id}`" class="featured-caption">
          <span><span class="featured-label">{{ t('home.latestJourney') }}<span v-if="featuredTrip.date"> · {{ featuredTrip.date }}</span></span><strong>{{ featuredTrip.title }}</strong><span class="featured-location" v-if="featuredTrip.location"><Icon name="pin" />{{ featuredTrip.location }}</span></span>
          <span class="featured-arrow"><Icon name="arrow" /></span>
        </router-link>
        <div v-else class="visual-note"><Icon name="plane" />{{ t('home.summaryNote') }}</div>
      </div>
    </section>

    <div class="journal-summary">
      <div class="summary-note"><span class="eyebrow">A LITTLE COLLECTION OF LIFE</span><p>{{ t('home.summaryNote') }}</p></div>
      <dl class="summary-numbers" v-if="!loading && !loadError">
        <div><dt>{{ t('home.tripUnit') }}</dt><dd>{{ String(trips.length).padStart(2, '0') }}</dd></div>
        <div><dt>{{ t('home.photoUnit') }}</dt><dd>{{ String(totalPhotos).padStart(2, '0') }}</dd></div>
        <div><dt>{{ t('home.locationUnit') }}</dt><dd>{{ String(locationCount).padStart(2, '0') }}</dd></div>
      </dl>
      <div v-else-if="loading" class="summary-loading skeleton" aria-hidden="true"></div>
    </div>

    <section id="journeys" class="trips-section" :aria-busy="loading">
      <div class="section-heading">
        <div><span class="eyebrow">01 / THE JOURNAL</span><h2>{{ t('home.collection') }}</h2><p>{{ t('home.collectionNote') }}</p></div>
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
              <span class="card-number">{{ t('home.journeyLabel') }} / {{ trip.date?.slice(0, 4) || '—' }}</span>
              <h3 class="card-title">{{ trip.title }}</h3>
              <span class="card-location"><Icon name="pin" />{{ trip.location || t('home.locationUnknown') }}</span>
              <p class="card-desc">{{ trip.description || t('home.descriptionEmpty') }}</p>
              <span class="card-discover">{{ t('home.view') }}<Icon name="arrow" /></span>
            </div>
          </router-link>
          <div class="card-footer">
            <span class="photo-count"><Icon name="photo" />{{ t('home.photos', { n: trip.photosCount ?? 0 }) }}</span>
            <div v-if="loggedIn" class="card-actions">
              <button class="icon-btn" @click="openEdit(trip)" :title="t('home.edit')" :aria-label="t('home.edit')"><Icon name="edit" /></button>
              <button class="icon-btn btn-icon-danger" @click="confirmDelete(trip)" :disabled="deletingTripId === trip.id" :title="t('home.delete')" :aria-label="t('home.delete')"><Icon name="trash" /></button>
            </div>
            <Icon v-else name="compass" class="footer-compass" />
          </div>
        </article>
      </div>
      <p v-if="!loading && !loadError && filteredTrips.length" class="collection-end"><span></span><Icon name="plane" />{{ t('home.moreToCome') }}<span></span></p>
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
const heroImage = computed(() => featuredTrip.value?.cover || 'https://res.cloudinary.com/dftnxiudm/image/upload/v1782477980/hero-bg_jiqzas.jpg')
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
.hero { display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr); align-items: center; gap: 56px; padding: 28px 0 48px; }
.hero-content { min-width: 0; padding: 12px 0; }
.hero-content > .eyebrow { display: flex; align-items: center; gap: 12px; font-weight: 500; }
.kicker-line { width: 28px; height: 1px; background: var(--orange); }
.hero h1 { font-family: var(--font-display); font-size: clamp(2.25rem, 3.5vw, 3.2rem); font-weight: 500; line-height: 1.65; letter-spacing: -.035em; margin: 24px 0 20px; text-wrap: balance; }
.hero h1 em { font-style: normal; color: var(--orange); }
.hero-subtitle { color: var(--text-secondary); font-size: 1rem; line-height: 1.9; max-width: 32em; text-wrap: pretty; }
.hero-cta { margin-top: 28px; min-height: 50px; gap: 26px; padding-inline: 24px; }
.hero-footnote { display: flex; gap: 9px; align-items: center; margin-top: 32px; font-size: .8125rem; color: var(--text-secondary); }
.hero-footnote .icon { width: 17px; height: 17px; color: var(--orange); }
.hero-visual { position: relative; min-width: 0; align-self: center; padding-bottom: 55px; }
.hero-visual > .travel-image { height: auto; border-radius: 120px 12px 12px 12px; }
.visual-label { position: absolute; top: 26px; right: 22px; font-size: .75rem; letter-spacing: .1em; color: white; padding: 6px 10px; border-radius: 4px; background: rgb(20 45 35 / 75%); }
.featured-caption { position: absolute; bottom: 14px; left: -24px; right: 24px; display: flex; justify-content: space-between; align-items: center; gap: 18px; padding: 24px; background: var(--bg-card); border: 1px solid var(--border); border-radius: 10px; box-shadow: var(--shadow-md); }
.featured-caption > span:first-child { min-width: 0; }
.featured-label { display: block; color: var(--orange); font-size: .75rem; margin-bottom: 8px; }
.featured-caption strong { display: block; font-family: var(--font-display); font-weight: 500; font-size: 1.35rem; overflow-wrap: anywhere; line-height: 1.6; }
.featured-location { display: flex; gap: 6px; align-items: center; color: var(--text-secondary); margin-top: 9px; font-size: .8125rem; }
.featured-location .icon { width: 14px; height: 14px; }
.featured-arrow { width: 44px; height: 44px; display: grid; place-items: center; border: 1px solid var(--border); border-radius: 50%; flex-shrink: 0; transition: background .2s, color .2s; }
.featured-caption:hover .featured-arrow { background: var(--accent); color: #fff; }
.visual-note { position: absolute; left: 20px; bottom: 16px; right: 0; display: flex; gap: 10px; align-items: center; font-size: .8125rem; color: var(--text-secondary); }
.visual-note .icon { color: var(--orange); }
.journal-summary { display: flex; align-items: center; justify-content: space-between; gap: 28px; padding: 30px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.summary-note .eyebrow { font-size: .75rem; letter-spacing: .13em; }
.summary-note p { margin-top: 10px; font-size: .875rem; color: var(--text-secondary); }
.summary-numbers { display: flex; gap: 42px; }
.summary-numbers > div { display: flex; flex-direction: column-reverse; gap: 2px; min-width: 64px; }
.summary-numbers dt { font-size: .8125rem; color: var(--text-secondary); }
.summary-numbers dd { font-size: 2rem; font-weight: 500; line-height: 1.4; font-variant-numeric: tabular-nums; }
.summary-loading { width: 240px; height: 65px; }
.trips-section { padding-top: 60px; }
.section-heading { display: flex; align-items: center; justify-content: space-between; gap: 24px; margin-bottom: 28px; }
.section-heading h2 { font-family: var(--font-display); font-weight: 500; font-size: 2rem; margin: 9px 0 10px; }
.section-heading p { font-size: .9375rem; color: var(--text-secondary); }
.collection-toolbar { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; padding-bottom: 24px; border-bottom: 1px solid var(--border); }
.year-tabs { display: flex; flex-wrap: wrap; gap: 8px; max-width: 48%; }
.year-tabs button { display: flex; gap: 10px; align-items: center; min-height: 44px; padding: 10px 16px; font-size: .875rem; color: var(--text-secondary); border: 1px solid transparent; border-radius: 7px; }
.year-tabs button:hover { background: var(--border-light); }
.year-tabs button.selected { background: var(--accent-light); border-color: var(--accent); color: var(--accent); }
.year-tabs button > span { font-size: .75rem; background: var(--bg-card); border-radius: 4px; padding: 0 6px; }
.collection-controls { display: flex; gap: 12px; }
.collection-controls label { display: block; font-size: .75rem; color: var(--text-secondary); margin-bottom: 6px; }
.search-field { display: flex; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid var(--control-border); border-radius: 7px; background: var(--bg-card); }
.search-field:focus-within { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-light); }
.search-field .icon { width: 17px; height: 17px; color: var(--text-secondary); }
.search-field input { width: 176px; min-width: 0; border: none; outline: none; background: transparent; padding: 11px 0; font-size: .875rem; }
.collection-controls select { min-height: 46px; max-width: 190px; border: 1px solid var(--control-border); border-radius: 7px; background: var(--bg-card); padding: 9px 10px; font-size: .875rem; }
.collection-status { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 64px; font-size: .8125rem; color: var(--text-secondary); }
.reset-filters { min-height: 44px; display: flex; align-items: center; gap: 5px; color: var(--accent); padding-inline: 8px; text-decoration: underline; text-underline-offset: 4px; }
.reset-filters .icon { width: 14px; height: 14px; }
.trips-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
.trip-card { min-width: 0; border: 1px solid var(--border); border-radius: 12px; overflow: hidden; background: var(--bg-card); transition: box-shadow .22s, border-color .22s; }
.trip-card:hover { border-color: #a6b39e; box-shadow: var(--shadow-md); }
.card-link { display: block; }
.card-link:focus-visible { outline-offset: -4px; }
.card-cover { position: relative; overflow: hidden; }
.card-date { position: absolute; top: 16px; left: 16px; display: flex; align-items: center; gap: 6px; border-radius: 5px; background: #fffdf5; font-size: .75rem; padding: 5px 9px; }
.card-date .icon { width: 14px; height: 14px; }
.card-body { padding: 26px 24px 20px; }
.card-number { font-size: .75rem; letter-spacing: .08em; color: var(--orange); }
.card-title { margin: 10px 0 9px; font-size: 1.4rem; font-family: var(--font-display); font-weight: 500; line-height: 1.6; overflow-wrap: anywhere; }
.card-location { display: flex; align-items: center; gap: 6px; color: var(--text-secondary); font-size: .8125rem; }
.card-location .icon { width: 15px; height: 15px; }
.card-desc { font-size: .9375rem; color: var(--text-secondary); line-height: 1.85; margin: 18px 0; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.card-discover { display: flex; align-items: center; gap: 12px; font-size: .875rem; font-weight: 500; }
.card-discover .icon { width: 16px; height: 16px; transition: transform .2s; }
.card-link:hover .card-discover .icon { transform: translateX(5px); }
.card-footer { display: flex; align-items: center; justify-content: space-between; min-height: 66px; gap: 12px; margin: 0 24px; padding: 10px 0; border-top: 1px solid var(--border-light); }
.photo-count { display: flex; gap: 8px; align-items: center; font-size: .8125rem; color: var(--text-secondary); }
.photo-count .icon, .footer-compass { width: 17px; height: 17px; }
.footer-compass { color: var(--text-secondary); }
.card-actions { display: flex; gap: 8px; }
.card-actions .icon-btn { border-radius: 8px; }
.card-actions .icon { width: 17px; height: 17px; }
.btn-icon-danger:hover { background: #fff0ec; color: var(--danger); }
.single-journey { grid-template-columns: 1fr; }
.single-journey .trip-card { display: grid; grid-template-columns: 1.15fr 1fr; }
.single-journey .card-link { display: contents; }
.single-journey .card-cover { grid-column: 1; grid-row: 1 / 3; }
.single-journey .card-cover > .travel-image { height: 100%; min-height: 320px; }
.single-journey .card-body { grid-column: 2; padding: 34px 32px 22px; }
.single-journey .card-footer { grid-column: 2; margin: 0 32px; }
.single-journey .card-title { font-size: 1.8rem; }
.single-journey .card-desc { -webkit-line-clamp: 5; }
.single-journey .trip-card:focus-within { outline: 3px solid var(--accent); outline-offset: 4px; }
.skeleton-card { pointer-events: none; }
.card-cover-skeleton { aspect-ratio: 3 / 2; border-radius: 0; }
.collection-end { display: flex; align-items: center; justify-content: center; gap: 12px; color: var(--text-secondary); margin-top: 48px; font-size: .8125rem; text-align: center; }
.collection-end > span { width: 44px; height: 1px; background: var(--border); flex-shrink: 0; }
.collection-end .icon { width: 16px; height: 16px; color: var(--orange); }
@media (max-width: 1100px) { .hero { gap: 32px; } .hero h1 { font-size: 2.5rem; } .trips-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .single-journey { grid-template-columns: 1fr; } .summary-numbers { gap: 24px; } .collection-toolbar { align-items: stretch; flex-direction: column; } .year-tabs { max-width: 100%; } }
@media (max-width: 900px) { .hero { grid-template-columns: 1fr; gap: 30px; padding: 10px 0 32px; } .hero-content { padding: 0; } .hero h1 { font-size: clamp(2rem, 6.5vw, 2.8rem); margin-top: 20px; } .hero-footnote { margin-top: 22px; } .hero-visual { min-height: 0; padding-bottom: 55px; } .hero-visual > .travel-image { max-height: 430px; border-top-left-radius: 72px; } .featured-caption { left: 16px; right: 16px; bottom: 0; padding: 20px; } .journal-summary { flex-direction: column; align-items: stretch; gap: 24px; } .summary-numbers { justify-content: space-between; gap: 16px; } .summary-numbers > div { flex: 1; border-left: 1px solid var(--border); padding-left: 18px; } .summary-numbers > div:first-child { border: 0; padding-left: 0; } .summary-numbers dd { font-size: 1.75rem; } .trips-section { padding-top: 38px; } .section-heading { align-items: flex-start; flex-wrap: wrap; } .section-heading h2 { font-size: 1.7rem; } .single-journey .trip-card { display: block; } .single-journey .card-link { display: block; } .single-journey .card-cover > .travel-image { min-height: 0; height: auto; } .single-journey .card-body { padding: 24px; } .single-journey .card-footer { margin: 0 24px; } }
@media (max-width: 600px) { .trips-grid { grid-template-columns: 1fr; } .collection-controls { flex-wrap: wrap; } .search-control { flex: 1 1 100%; } .sort-control { flex: 1; } .search-field input { width: 100%; font-size: 1rem; } .collection-controls select { width: 100%; max-width: none; font-size: 1rem; } .collection-end > span { width: 16px; } .collection-end { font-size: .75rem; gap: 8px; } .hero-subtitle { font-size: .9375rem; } .hero .eyebrow { font-size: .75rem; letter-spacing: .07em; } .featured-caption strong { font-size: 1.15rem; } }
</style>