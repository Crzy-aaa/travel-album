<template>
  <div class="home">
    <!-- Hero Section -->
    <section class="hero">
      <div class="hero-overlay"></div>
      <div class="hero-content">
        <h1 class="hero-title">{{ t('home.title') }}</h1>
        <p class="hero-subtitle">{{ t('home.subtitle') }}</p>
        <button v-if="loggedIn" class="btn btn-hero" @click="showCreate = true">
          <span>+</span> {{ t('home.createTrip') }}
        </button>
      </div>
      <div class="hero-wave">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path d="M0,64 C360,120 720,0 1080,64 C1260,96 1380,80 1440,64 L1440,120 L0,120Z" fill="var(--bg-primary)" />
        </svg>
      </div>
    </section>

    <!-- Trip Cards -->
    <section class="trips-section">
      <!-- Skeleton loading -->
      <div v-if="loading" class="trips-grid">
        <div v-for="i in 6" :key="i" class="trip-card skeleton-card">
          <div class="skeleton card-cover-skeleton"></div>
          <div class="card-body">
            <div class="skeleton" style="height:18px;width:65%;margin-bottom:10px;"></div>
            <div class="skeleton" style="height:13px;width:45%;margin-bottom:8px;"></div>
            <div class="skeleton" style="height:13px;width:80%;"></div>
          </div>
        </div>
      </div>

      <div v-else-if="trips.length === 0" class="empty-state">
        <div class="empty-icon">🗺️</div>
        <h3>{{ t('home.empty.title') }}</h3>
        <p>{{ t('home.empty.desc') }}</p>
      </div>

      <div v-else class="trips-grid">
        <div
          v-for="trip in trips"
          :key="trip.id"
          class="trip-card"
          @click="$router.push(`/trip/${trip.id}`)"
        >
          <div class="card-cover">
            <img v-if="trip.cover" :src="trip.cover" :alt="trip.title" />
            <div v-else class="card-cover-placeholder">🏔</div>
            <div class="card-cover-gradient"></div>
          </div>
          <div class="card-body">
            <h3 class="card-title">{{ trip.title }}</h3>
            <div class="card-meta">
              <span v-if="trip.location" class="card-location">📍 {{ trip.location }}</span>
              <span v-if="trip.date" class="card-date">{{ trip.date }}</span>
            </div>
            <p v-if="trip.description" class="card-desc">{{ trip.description }}</p>
            <div class="card-footer">
              <span class="photo-count">{{ t('home.photos', { n: trip.photosCount ?? 0 }) }}</span>
              <div v-if="loggedIn" class="card-actions" @click.stop>
                <button class="btn-ghost btn-icon" @click="openEdit(trip)" :title="t('home.edit')">✎</button>
                <button class="btn-ghost btn-icon btn-icon-danger" @click="confirmDelete(trip)" :disabled="deletingTripId === trip.id" :title="t('home.delete')">{{ deletingTripId === trip.id ? '…' : '✕' }}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Create Trip Modal -->
    <Modal :show="showCreate" :title="t('home.form.title')" @close="showCreate = false">
      <form @submit.prevent="handleCreate">
        <div class="form-group">
          <label>{{ t('home.form.name') }}</label>
          <input v-model="form.title" type="text" :placeholder="t('home.form.namePh')" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>{{ t('home.form.location') }}</label>
            <input v-model="form.location" type="text" :placeholder="t('home.form.locationPh')" />
          </div>
          <div class="form-group">
            <label>{{ t('home.form.date') }}</label>
            <input v-model="form.date" type="month" />
          </div>
        </div>
        <div class="form-group">
          <label>{{ t('home.form.desc') }}</label>
          <textarea v-model="form.description" rows="3" :placeholder="t('home.form.descPh')" />
        </div>
        <div class="form-group">
          <label>{{ t('home.form.cover') }}</label>
          <PhotoUploader ref="uploader" :placeholder="t('home.form.coverPh')" @update="onCoverSelect" />
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-outline" @click="showCreate = false">{{ t('home.form.cancel') }}</button>
          <button type="submit" class="btn btn-primary" :disabled="creating">
            {{ creating ? t('home.form.creating') : t('home.form.create') }}
          </button>
        </div>
      </form>
    </Modal>

    <!-- Edit Trip Modal -->
    <Modal :show="showEdit" :title="t('home.form.editTitle')" @close="showEdit = false">
      <form @submit.prevent="handleEdit">
        <div class="form-group">
          <label>{{ t('home.form.name') }}</label>
          <input v-model="editForm.title" type="text" :placeholder="t('home.form.namePh')" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>{{ t('home.form.location') }}</label>
            <input v-model="editForm.location" type="text" :placeholder="t('home.form.locationPh')" />
          </div>
          <div class="form-group">
            <label>{{ t('home.form.date') }}</label>
            <input v-model="editForm.date" type="month" />
          </div>
        </div>
        <div class="form-group">
          <label>{{ t('home.form.desc') }}</label>
          <textarea v-model="editForm.description" rows="3" :placeholder="t('home.form.descPh')" />
        </div>
        <div class="form-group">
          <label>{{ t('home.form.cover') }}</label>
          <PhotoUploader ref="editUploader" :placeholder="t('home.form.coverPh')" @update="f => editCoverFile = f[0] || null" />
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-outline" @click="showEdit = false">{{ t('home.form.cancel') }}</button>
          <button type="submit" class="btn btn-primary" :disabled="editing">
            {{ editing ? t('home.form.saving') : t('home.form.save') }}
          </button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchTrips, createTrip, updateTrip, deleteTrip } from '../api'
import { useI18n } from '../i18n'
import { loggedIn } from '../stores/auth'
import { toastSuccess, toastError } from '../stores/toast'
import { showConfirm } from '../stores/confirm'
import Modal from '../components/Modal.vue'
import PhotoUploader from '../components/PhotoUploader.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const trips = ref([])
const loading = ref(true)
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
  try {
    trips.value = await fetchTrips()
  } catch {
    toastError('加载失败')
  } finally {
    loading.value = false
  }
}

function onCoverSelect(files) {
  coverFile.value = files[0] || null
}

async function handleCreate() {
  if (!form.value.title.trim()) return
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
  if (!editForm.value.title.trim()) return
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
    router.replace({ query: {} })
  }
}, { immediate: true })
</script>

<style scoped>
.hero {
  position: relative;
  text-align: center;
  padding: 110px 20px 88px;
  margin: -24px -20px 0;
  background:
    linear-gradient(160deg, rgba(10, 20, 40, 0.5), rgba(20, 50, 90, 0.4)),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='400'%3E%3Cdefs%3E%3ClinearGradient id='sky' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230ea5e9'/%3E%3Cstop offset='50%25' stop-color='%2338bdf8'/%3E%3Cstop offset='100%25' stop-color='%237dd3fc'/%3E%3C/linearGradient%3E%3ClinearGradient id='sea' x1='0' y1='0' x2='1' y2='0'%3E%3Cstop offset='0%25' stop-color='%230284c7'/%3E%3Cstop offset='100%25' stop-color='%230ea5e9'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect fill='url(%23sky)' width='800' height='400'/%3E%3Ccircle cx='650' cy='80' r='50' fill='%23fbbf24' opacity='0.9'/%3E%3Ccircle cx='660' cy='75' r='46' fill='url(%23sky)'/%3E%3Ccircle cx='680' cy='85' r='50' fill='%23fbbf24' opacity='0.9'/%3E%3Cpath d='M0 280 Q200 220 400 260 Q600 300 800 240 L800 400 L0 400Z' fill='url(%23sea)' opacity='0.5'/%3E%3Cpath d='M0 300 Q200 260 400 290 Q600 320 800 270 L800 400 L0 400Z' fill='url(%23sea)' opacity='0.6'/%3E%3Cpath d='M0 320 Q150 290 350 310 Q550 340 800 300 L800 400 L0 400Z' fill='%230369a1' opacity='0.4'/%3E%3Cpath d='M200 250 L260 180 L320 250Z' fill='%2322c55e' opacity='0.6'/%3E%3Cpath d='M240 250 L290 160 L340 250Z' fill='%2316a34a' opacity='0.7'/%3E%3Cpath d='M500 260 L540 210 L580 260Z' fill='%2322c55e' opacity='0.5'/%3E%3Cpath d='M100 270 L130 230 L160 270Z' fill='%2316a34a' opacity='0.4'/%3E%3Ccircle cx='120' cy='100' r='20' fill='white' opacity='0.4'/%3E%3Ccircle cx='140' cy='95' r='25' fill='white' opacity='0.35'/%3E%3Ccircle cx='160' cy='100' r='18' fill='white' opacity='0.3'/%3E%3Ccircle cx='400' cy='60' r='22' fill='white' opacity='0.3'/%3E%3Ccircle cx='425' cy='55' r='28' fill='white' opacity='0.25'/%3E%3Ccircle cx='450' cy='62' r='20' fill='white' opacity='0.3'/%3E%3C/svg%3E");
  background-size: cover;
  background-position: center;
  overflow: hidden;
}

.hero-overlay {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 30% 60%, rgba(99, 102, 241, 0.18), transparent 65%);
  pointer-events: none;
}

.hero-content {
  position: relative;
  z-index: 2;
}

.hero-title {
  font-size: 2.9rem;
  font-weight: 800;
  margin-bottom: 12px;
  letter-spacing: -0.8px;
  color: #ffffff;
  text-shadow: 0 2px 16px rgba(0, 0, 0, 0.22);
}

.hero-subtitle {
  color: rgba(255, 255, 255, 0.82);
  font-size: 1.1rem;
  margin-bottom: 32px;
  font-weight: 400;
  letter-spacing: 0.1px;
}

.btn-hero {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 12px 28px;
  border-radius: 50px;
  font-size: 0.9rem;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.96);
  color: #0c4a6e;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.18);
  transition: all 0.22s ease;
  letter-spacing: 0.1px;
}

.btn-hero:hover {
  background: #ffffff;
  transform: translateY(-2px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.22);
}

.hero-wave {
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 100%;
  z-index: 1;
}

.hero-wave svg {
  display: block;
  width: 100%;
  height: 60px;
}

/* Section */
.trips-section {
  padding: 24px 0 40px;
}

/* Grid */
.trips-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 22px;
}

/* Card */
.trip-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  border: 1px solid rgba(0, 0, 0, 0.05);
  cursor: pointer;
  transition: all 0.22s ease;
}

.trip-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-3px);
}

.card-cover {
  position: relative;
  width: 100%;
  height: 196px;
  overflow: hidden;
  background: var(--border-light);
}

.card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.35s ease;
}

.trip-card:hover .card-cover img {
  transform: scale(1.06);
}

.card-cover-gradient {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(0,0,0,0.18) 0%, transparent 55%);
  pointer-events: none;
}

.card-cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2.8rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.card-body {
  padding: 16px 18px 18px;
}

.card-title {
  font-size: 1.05rem;
  font-weight: 650;
  margin-bottom: 6px;
  letter-spacing: -0.2px;
  color: var(--text-primary);
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--text-secondary);
  font-size: 0.82rem;
  margin-bottom: 8px;
}

.card-desc {
  color: var(--text-secondary);
  font-size: 0.85rem;
  line-height: 1.55;
  margin-bottom: 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 10px;
  border-top: 1px solid var(--border-light);
}

.photo-count {
  font-size: 0.78rem;
  color: var(--text-muted);
  font-weight: 500;
}

.card-actions {
  display: flex;
  gap: 2px;
}

.btn-icon {
  width: 28px;
  height: 28px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  font-size: 0.85rem;
  color: var(--text-muted);
}

.btn-icon:hover {
  background: var(--border-light);
  color: var(--text-secondary);
}

.btn-icon-danger:hover {
  background: #fef2f2;
  color: var(--danger);
}

/* Skeleton card */
.skeleton-card {
  cursor: default;
  pointer-events: none;
}

.card-cover-skeleton {
  width: 100%;
  height: 196px;
  border-radius: 0;
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 70px 20px;
  color: var(--text-secondary);
}

.empty-icon {
  font-size: 3.2rem;
  margin-bottom: 14px;
}

.empty-state h3 {
  font-size: 1.2rem;
  margin-bottom: 6px;
  color: var(--text-primary);
  font-weight: 600;
}

/* Form */
.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  font-size: 0.82rem;
  font-weight: 600;
  margin-bottom: 6px;
  color: var(--text-secondary);
  letter-spacing: 0.2px;
  text-transform: uppercase;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
  transition: border-color 0.15s;
  background: var(--bg-primary);
  color: var(--text-primary);
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: var(--accent);
  background: #fff;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
}

@media (max-width: 640px) {
  .hero {
    padding: 72px 20px 64px;
  }

  .hero-title {
    font-size: 2rem;
  }

  .trips-grid {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
