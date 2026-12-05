<template>
  <div class="home">
    <section class="hero" :aria-label="t('home.title')">
      <div class="hero-content">
        <span class="hero-kicker"><span></span> {{ t('home.kicker') }}</span>
        <h1>{{ t('home.headline1') }}<br /><em>{{ t('home.headline2') }}</em></h1>
        <p class="hero-subtitle">{{ t('home.subtitle') }}</p>
        <a href="#journeys" class="btn btn-hero">{{ t('home.explore') }}<Icon name="arrow" /></a>
      </div>
      <div class="hero-stamp" aria-hidden="true"><Icon name="compass" /><span>GO SOMEWHERE<br />FEEL SOMETHING</span></div>
      <div class="hero-bottom"><span><Icon name="pin" /> {{ t('home.heroNote') }}</span><span class="hero-index">THE TRAVEL JOURNAL — 01</span></div>
    </section>

    <div class="journal-summary">
      <span class="summary-note"><Icon name="heart" /> {{ t('home.summaryNote') }}</span>
      <div class="summary-numbers" v-if="!loading && !loadError">
        <span><strong>{{ trips.length }}</strong> {{ t('home.tripUnit') }}</span>
        <span><strong>{{ totalPhotos }}</strong> {{ t('home.photoUnit') }}</span>
        <span><strong>{{ locationCount }}</strong> {{ t('home.locationUnit') }}</span>
      </div>
    </div>

    <section id="journeys" class="trips-section" :aria-busy="loading">
      <div class="section-heading">
        <div><span class="eyebrow">COLLECTING MOMENTS</span><h2>{{ t('home.collection') }}<span v-if="!loading && !loadError" class="section-count">{{ String(trips.length).padStart(2, '0') }}</span></h2><p>{{ t('home.collectionNote') }}</p></div>
        <button v-if="loggedIn" class="btn btn-primary" @click="showCreate = true"><Icon name="plus" />{{ t('home.createTrip') }}</button>
      </div>
      <div class="collection-toolbar">
        <div class="year-tabs" :aria-label="t('home.filterYear')">
          <button :class="{ selected: !selectedYear }" :aria-pressed="!selectedYear" @click="selectedYear = ''">{{ t('home.allTrips') }}</button>
          <button v-for="year in years" :key="year" :class="{ selected: selectedYear === year }" :aria-pressed="selectedYear === year" @click="selectedYear = year">{{ year }}</button>
        </div>
        <div class="collection-controls">
          <div class="search-field"><Icon name="search" /><input v-model="search" type="search" :aria-label="t('home.search')" :placeholder="t('home.search')" /></div>
          <select v-model="sortOrder" :aria-label="t('home.sort')"><option value="newest">{{ t('home.newest') }}</option><option value="oldest">{{ t('home.oldest') }}</option><option value="photos">{{ t('home.mostPhotos') }}</option></select>
        </div>
      </div>

      <div v-if="loading" class="trips-grid" role="status" :aria-label="t('home.loading')">
        <div v-for="i in 6" :key="i" class="trip-card skeleton-card"><div class="skeleton card-cover-skeleton"></div><div class="card-body"><div class="skeleton" style="height:22px;width:65%;margin-bottom:14px"></div><div class="skeleton" style="height:14px;width:45%;margin-bottom:20px"></div><div class="skeleton" style="height:14px;width:80%"></div></div></div>
      </div>
      <div v-else-if="loadError" class="empty-state" role="alert">
        <div class="empty-icon"><Icon name="globe" /></div><h3>{{ t('common.loadError') }}</h3><p>{{ t('common.loadErrorNote') }}</p><button class="btn btn-primary" @click="loadTrips">{{ t('common.retry') }}</button>
      </div>
      <div v-else-if="trips.length === 0" class="empty-state">
        <div class="empty-icon"><Icon name="compass" /></div><h3>{{ t('home.empty.title') }}</h3><p>{{ loggedIn ? t('home.empty.desc') : t('home.empty.visitor') }}</p><button v-if="loggedIn" class="btn btn-primary" @click="showCreate = true"><Icon name="plus" />{{ t('home.createTrip') }}</button>
      </div>
      <div v-else-if="filteredTrips.length === 0" class="empty-state">
        <div class="empty-icon"><Icon name="search" /></div><h3>{{ t('home.noResults') }}</h3><p>{{ t('home.noResultsNote') }}</p><button class="btn btn-outline" @click="search = ''; selectedYear = ''">{{ t('home.clearFilters') }}</button>
      </div>
      <div v-else class="trips-grid">
        <article v-for="(trip, index) in filteredTrips" :key="trip.id" class="trip-card">
          <router-link :to="`/trip/${trip.id}`" class="card-link" :aria-label="t('home.viewTrip', { title: trip.title })">
            <div class="card-cover">
              <img v-if="trip.cover && !failedCovers.has(trip.id)" :src="cdnUrl(trip.cover, 'f_auto,q_auto,w_800')" :alt="trip.title" loading="lazy" @error="failedCovers.add(trip.id)" />
              <div v-else class="card-cover-placeholder"><Icon name="compass" /><span>{{ t('home.coverPlaceholder') }}</span></div>
              <span v-if="trip.date" class="card-date"><Icon name="calendar" />{{ trip.date }}</span>
              <span class="card-open"><Icon name="arrow" /></span>
            </div>
            <div class="card-body">
              <div class="card-number">JOURNEY {{ String(index + 1).padStart(2, '0') }}</div>
              <h3 class="card-title">{{ trip.title }}</h3>
              <span class="card-location"><Icon name="pin" />{{ trip.location || t('home.locationUnknown') }}</span>
              <p class="card-desc">{{ trip.description || t('home.descriptionEmpty') }}</p>
            </div>
          </router-link>
          <div class="card-footer">
            <span class="photo-count"><Icon name="photo" />{{ t('home.photos', { n: trip.photosCount ?? 0 }) }}</span>
            <div v-if="loggedIn" class="card-actions">
              <button class="icon-btn" @click="openEdit(trip)" :title="t('home.edit')" :aria-label="t('home.edit')"><Icon name="edit" /></button>
              <button class="icon-btn btn-icon-danger" @click="confirmDelete(trip)" :disabled="deletingTripId === trip.id" :title="t('home.delete')" :aria-label="t('home.delete')"><Icon name="trash" /></button>
            </div>
            <router-link v-else :to="`/trip/${trip.id}`" class="card-view">{{ t('home.view') }} <Icon name="arrow" /></router-link>
          </div>
        </article>
      </div>
      <p v-if="!loading && !loadError && filteredTrips.length" class="collection-end"><span></span><Icon name="plane" />{{ t('home.moreToCome') }}<span></span></p>
    </section>

    <!-- Create Trip Modal -->
    <Modal :show="showCreate" :busy="creating" :title="t('home.form.title')" @close="showCreate = false">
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
    <Modal :show="showEdit" :busy="editing" :title="t('home.form.editTitle')" @close="showEdit = false">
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
import { ref, computed, reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchTrips, createTrip, updateTrip, deleteTrip } from '../api'
import { useI18n } from '../i18n'
import { loggedIn } from '../stores/auth'
import { toastSuccess, toastError } from '../stores/toast'
import { showConfirm } from '../stores/confirm'
import Modal from '../components/Modal.vue'
import PhotoUploader from '../components/PhotoUploader.vue'
import Icon from '../components/Icon.vue'
import { cdnUrl } from '../utils'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const trips = ref([])
const loading = ref(true)
const loadError = ref(false)
const search = ref('')
const selectedYear = ref('')
const sortOrder = ref('newest')
const failedCovers = reactive(new Set())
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
const uploader = ref(null)
const coverFile = ref(null)

const form = ref({ title: '', location: '', date: '', description: '' })

// Edit state
const showEdit = ref(false)
const editing = ref(false)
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
  if (creating.value || !form.value.title.trim()) return
  creating.value = true
  try {
    const fd = new FormData()
    fd.append('title', form.value.title)
    fd.append('location', form.value.location)
    fd.append('date', form.value.date)
    fd.append('description', form.value.description)
    if (coverFile.value) fd.append('cover', coverFile.value)

    await createTrip(fd)
    form.value = { title: '', location: '', date: '', description: '' }
    coverFile.value = null
    uploader.value?.reset()
    showCreate.value = false
    await loadTrips()
    toastSuccess(t('home.form.createSuccess'))
  } catch {
    toastError(t('home.form.createFail'))
  } finally {
    creating.value = false
  }
}

function openEdit(trip) {
  editingId.value = trip.id
  editForm.value = { title: trip.title, location: trip.location, date: trip.date, description: trip.description }
  editCoverFile.value = null
  editUploader.value?.reset()
  showEdit.value = true
}

async function handleEdit() {
  if (editing.value || !editForm.value.title.trim()) return
  editing.value = true
  try {
    const fd = new FormData()
    fd.append('title', editForm.value.title)
    fd.append('location', editForm.value.location)
    fd.append('date', editForm.value.date)
    fd.append('description', editForm.value.description)
    if (editCoverFile.value) fd.append('cover', editCoverFile.value)
    await updateTrip(editingId.value, fd)
    showEdit.value = false
    await loadTrips()
    toastSuccess(t('home.form.saveSuccess'))
  } catch {
    toastError(t('home.form.saveFail'))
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
    await loadTrips()
  } catch {
    toastError(t('home.form.saveFail'))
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
.hero { position: relative; min-height: 464px; overflow: hidden; border-radius: 18px; background: linear-gradient(90deg, rgb(12 35 31 / 80%), rgb(15 39 35 / 25%)), url('https://res.cloudinary.com/dftnxiudm/image/upload/f_auto,q_auto,w_1920/v1782477980/hero-bg_jiqzas.jpg') center 55% / cover; color: white; }
.hero { background-color: #274438; }
.hero-content { position: relative; z-index: 1; padding: 54px 56px 86px; max-width: 740px; }
.hero-kicker { display: flex; gap: 9px; align-items: center; font-size: .65rem; letter-spacing: .19em; color: #eceee5; }
.hero-kicker > span { width: 6px; height: 6px; border-radius: 50%; background: #e6b875; }
.hero h1 { font-family: var(--font-display); font-size: clamp(2.2rem, 3.5vw, 3.4rem); font-weight: 500; line-height: 1.6; letter-spacing: .04em; margin: 20px 0 16px; }
.hero h1 em { color: #f0d3a7; font-style: normal; }
.hero-subtitle { font-size: .88rem; color: #e1e8df; letter-spacing: .06em; margin-bottom: 28px; }
.btn-hero { background: #f5f4e9; color: #284438; min-height: 46px; padding: 12px 22px; gap: 24px; }
.btn-hero:hover { background: #fff; transform: translateY(-2px); }
.hero-stamp { position: absolute; right: 58px; top: 58px; width: 112px; height: 112px; border: 1px solid rgb(255 255 255 / 50%); border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 9px; transform: rotate(12deg); color: #f5f0da; }
.hero-stamp .icon { width: 31px; height: 31px; }
.hero-stamp span { font-size: .49rem; letter-spacing: .15em; line-height: 1.7; text-align: center; }
.hero-bottom { position: absolute; bottom: 0; left: 0; right: 0; display: flex; align-items: center; justify-content: space-between; padding: 20px 32px; border-top: 1px solid rgb(255 255 255 / 20%); color: #e2e6dc; font-size: .7rem; letter-spacing: .05em; }
.hero-bottom > span:first-child { display: flex; align-items: center; gap: 8px; }
.hero-bottom .icon { width: 14px; height: 14px; }
.hero-index { font-size: .58rem; letter-spacing: .16em; }
.journal-summary { display: flex; justify-content: space-between; align-items: center; gap: 20px; padding: 25px 4px; border-bottom: 1px solid var(--border); color: var(--text-secondary); font-size: .76rem; }
.summary-note, .summary-numbers { display: flex; align-items: center; gap: 12px; }
.summary-note .icon { color: var(--orange); width: 16px; height: 16px; }
.summary-numbers { gap: 26px; }
.summary-numbers strong { color: var(--text-primary); margin-right: 5px; font-size: 1rem; font-weight: 500; }
.trips-section { padding-top: 49px; }
.section-heading { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 28px; }
.section-heading h2 { display: flex; align-items: center; gap: 13px; font-family: var(--font-display); font-size: 1.8rem; font-weight: 600; margin: 8px 0; }
.section-count { display: inline-grid; place-items: center; font-family: var(--font-sans); font-size: .72rem; background: #e9eee3; color: var(--accent); min-width: 28px; height: 25px; border-radius: 5px; }
.section-heading p { font-size: .8rem; color: var(--text-secondary); }
.collection-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 26px; padding-bottom: 20px; border-bottom: 1px solid var(--border); }
.year-tabs { display: flex; gap: 6px; overflow: auto; max-width: 50%; padding: 5px; margin: -5px; }
.year-tabs button { padding: 9px 15px; border-radius: 6px; font-size: .77rem; white-space: nowrap; color: var(--text-secondary); min-height: 40px; }
.year-tabs button:hover { background: var(--border-light); }
.year-tabs button.selected { background: var(--accent); color: #fff; }
.collection-controls { display: flex; gap: 12px; align-items: center; }
.search-field { display: flex; align-items: center; gap: 9px; padding: 0 12px; border: 1px solid var(--border); border-radius: 7px; background: #fff; }
.search-field:focus-within { border-color: var(--accent); }
.search-field .icon { width: 16px; height: 16px; color: var(--text-muted); }
.search-field input { width: 165px; min-width: 0; border: none; outline: none; background: transparent; padding: 11px 0; font-size: .75rem; }
.collection-controls select { border: 1px solid var(--border); background: transparent; border-radius: 7px; padding: 10px 24px 10px 11px; font-size: .75rem; max-width: 165px; }
.trips-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 26px; }
.trip-card { background: #fff; border: 1px solid #e5e5db; border-radius: 12px; overflow: hidden; box-shadow: var(--shadow-sm); transition: transform .25s, box-shadow .25s; min-width: 0; }
.trip-card:hover { transform: translateY(-5px); box-shadow: var(--shadow-md); }
.card-link { display: block; }
.card-link:focus-visible { outline-offset: -4px; }
.card-cover { position: relative; aspect-ratio: 1.55; overflow: hidden; background: #e1e8dc; }
.card-cover img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s; }
.trip-card:hover .card-cover img { transform: scale(1.045); }
.card-cover-placeholder { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; background: linear-gradient(145deg, #e8e9db, #d1dfd0); color: #658069; }
.card-cover-placeholder .icon { width: 40px; height: 40px; }
.card-cover-placeholder span { font-size: .63rem; letter-spacing: .16em; }
.card-date { position: absolute; left: 14px; top: 14px; padding: 5px 9px; display: flex; gap: 6px; align-items: center; background: rgb(255 255 251 / 92%); border-radius: 5px; font-size: .65rem; }
.card-date .icon { width: 12px; height: 12px; }
.card-open { position: absolute; right: 14px; bottom: 14px; width: 34px; height: 34px; border-radius: 50%; background: #fff; display: grid; place-items: center; opacity: 0; transform: translateX(-6px); transition: opacity .2s, transform .2s; }
.trip-card:hover .card-open, .trip-card:focus-within .card-open { opacity: 1; transform: none; }
.card-body { padding: 23px 23px 18px; }
.card-number { font-size: .57rem; letter-spacing: .17em; color: var(--orange); margin-bottom: 8px; }
.card-title { font-family: var(--font-display); font-size: 1.2rem; font-weight: 600; line-height: 1.6; margin-bottom: 7px; overflow-wrap: anywhere; }
.card-location { display: flex; align-items: center; gap: 5px; color: var(--text-secondary); font-size: .72rem; }
.card-location .icon { width: 13px; height: 13px; }
.card-desc { color: var(--text-secondary); font-size: .78rem; line-height: 1.8; margin-top: 14px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 2.8em; overflow-wrap: anywhere; }
.card-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 23px; padding: 12px 0 16px; border-top: 1px solid var(--border-light); min-height: 58px; }
.photo-count, .card-view { display: flex; align-items: center; gap: 7px; font-size: .7rem; color: var(--text-secondary); }
.photo-count .icon, .card-view .icon { width: 14px; height: 14px; }
.card-view { color: var(--accent); }
.card-actions { display: flex; gap: 3px; }
.card-actions .icon-btn { width: 34px; height: 34px; border-radius: 7px; }
.card-actions .icon { width: 15px; height: 15px; }
.btn-icon-danger:hover { background: #fff0ec; color: var(--danger); }
.skeleton-card { pointer-events: none; }
.card-cover-skeleton { aspect-ratio: 1.55; border-radius: 0; }
.collection-end { display: flex; align-items: center; justify-content: center; gap: 13px; color: var(--text-muted); margin-top: 50px; font-size: .7rem; letter-spacing: .04em; }
.collection-end > span { width: 45px; height: 1px; background: var(--border); }
.collection-end .icon { width: 15px; height: 15px; color: var(--orange); }
@media (max-width: 1000px) { .trips-grid { gap: 20px; grid-template-columns: repeat(2, minmax(0, 1fr)); } .hero-content { padding-left: 38px; } .hero-stamp { right: 35px; width: 92px; height: 92px; } .summary-numbers { gap: 16px; } }
@media (max-width: 760px) { .hero { min-height: 420px; } .hero-content { padding: 40px 28px 95px; } .hero h1 { font-size: 2.3rem; } .hero-stamp { display: none; } .hero-bottom { padding: 18px 24px; } .hero-index { display: none; } .journal-summary { flex-direction: column; align-items: flex-start; gap: 14px; padding: 20px 4px; } .summary-numbers { gap: 24px; } .trips-section { padding-top: 32px; } .collection-toolbar { flex-direction: column; align-items: stretch; } .year-tabs { max-width: 100%; } .collection-controls { width: 100%; } .search-field { flex: 1; min-width: 0; } .search-field input { width: 100%; } .section-heading h2 { font-size: 1.55rem; } }
@media (max-width: 520px) { .trips-grid { grid-template-columns: 1fr; } .hero { min-height: 412px; border-radius: 12px; } .hero h1 { font-size: 1.95rem; } .hero-subtitle { font-size: .79rem; line-height: 1.9; } .hero-content { padding: 35px 23px 90px; } .hero-kicker { font-size: .54rem; } .section-heading { align-items: flex-start; flex-wrap: wrap; } .card-cover { aspect-ratio: 1.6; } .collection-end { gap: 8px; font-size: .62rem; } .collection-end > span { width: 20px; } .collection-controls select { max-width: 125px; padding-right: 5px; } }
</style>
