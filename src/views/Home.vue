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
      <div v-if="loading" class="loading">{{ t('home.loading') }}</div>
      <div v-else-if="trips.length === 0" class="empty-state">
        <div class="empty-icon">&#127757;</div>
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
            <img
              v-if="trip.cover"
              :src="trip.cover"
              :alt="trip.title"
            />
            <div v-else class="card-cover-placeholder">&#127748;</div>
          </div>
          <div class="card-body">
            <h3 class="card-title">{{ trip.title }}</h3>
            <div class="card-meta">
              <span v-if="trip.location" class="card-location">
                &#128205; {{ trip.location }}
              </span>
              <span v-if="trip.date" class="card-date">{{ trip.date }}</span>
            </div>
            <p v-if="trip.description" class="card-desc">{{ trip.description }}</p>
            <div class="card-footer">
              <span class="photo-count">{{ t('home.photos', { n: trip.photos?.length || 0 }) }}</span>
              <button v-if="loggedIn" class="btn-ghost" @click.stop="confirmDelete(trip)">{{ t('home.delete') }}</button>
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
            <input v-model="form.date" type="text" :placeholder="t('home.form.datePh')" />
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
  </div>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchTrips, createTrip, deleteTrip } from '../api'
import { useI18n } from '../i18n'
import { isLoggedIn } from '../stores/auth'
import Modal from '../components/Modal.vue'
import PhotoUploader from '../components/PhotoUploader.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const loggedIn = computed(() => isLoggedIn())

const trips = ref([])
const loading = ref(true)
const showCreate = ref(false)
const creating = ref(false)
const uploader = ref(null)
const coverFile = ref(null)

const form = ref({
  title: '',
  location: '',
  date: '',
  description: ''
})

async function loadTrips() {
  loading.value = true
  try {
    trips.value = await fetchTrips()
  } catch (e) {
    console.error('Failed to load trips:', e)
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
  } catch (e) {
    console.error('Failed to create trip:', e)
    alert(t('home.form.create') + ' failed')
  } finally {
    creating.value = false
  }
}

async function confirmDelete(trip) {
  if (confirm(t('home.confirmDelete', { title: trip.title }))) {
    await deleteTrip(trip.id)
    await loadTrips()
  }
}

onMounted(loadTrips)

// Open create modal when navigated from NavBar — only if logged in
watch(() => route.query.create, (val) => {
  if (val) {
    if (isLoggedIn()) {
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
  padding: 100px 20px 80px;
  margin: -24px -20px 0;
  background:
    linear-gradient(135deg, rgba(15, 23, 42, 0.55), rgba(30, 58, 95, 0.45)),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='400'%3E%3Cdefs%3E%3ClinearGradient id='sky' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230ea5e9'/%3E%3Cstop offset='50%25' stop-color='%2338bdf8'/%3E%3Cstop offset='100%25' stop-color='%237dd3fc'/%3E%3C/linearGradient%3E%3ClinearGradient id='sea' x1='0' y1='0' x2='1' y2='0'%3E%3Cstop offset='0%25' stop-color='%230284c7'/%3E%3Cstop offset='100%25' stop-color='%230ea5e9'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect fill='url(%23sky)' width='800' height='400'/%3E%3Ccircle cx='650' cy='80' r='50' fill='%23fbbf24' opacity='0.9'/%3E%3Ccircle cx='660' cy='75' r='46' fill='url(%23sky)'/%3E%3Ccircle cx='680' cy='85' r='50' fill='%23fbbf24' opacity='0.9'/%3E%3Cpath d='M0 280 Q200 220 400 260 Q600 300 800 240 L800 400 L0 400Z' fill='url(%23sea)' opacity='0.5'/%3E%3Cpath d='M0 300 Q200 260 400 290 Q600 320 800 270 L800 400 L0 400Z' fill='url(%23sea)' opacity='0.6'/%3E%3Cpath d='M0 320 Q150 290 350 310 Q550 340 800 300 L800 400 L0 400Z' fill='%230369a1' opacity='0.4'/%3E%3Cpath d='M200 250 L260 180 L320 250Z' fill='%2322c55e' opacity='0.6'/%3E%3Cpath d='M240 250 L290 160 L340 250Z' fill='%2316a34a' opacity='0.7'/%3E%3Cpath d='M500 260 L540 210 L580 260Z' fill='%2322c55e' opacity='0.5'/%3E%3Cpath d='M100 270 L130 230 L160 270Z' fill='%2316a34a' opacity='0.4'/%3E%3Ccircle cx='120' cy='100' r='20' fill='white' opacity='0.4'/%3E%3Ccircle cx='140' cy='95' r='25' fill='white' opacity='0.35'/%3E%3Ccircle cx='160' cy='100' r='18' fill='white' opacity='0.3'/%3E%3Ccircle cx='400' cy='60' r='22' fill='white' opacity='0.3'/%3E%3Ccircle cx='425' cy='55' r='28' fill='white' opacity='0.25'/%3E%3Ccircle cx='450' cy='62' r='20' fill='white' opacity='0.3'/%3E%3C/svg%3E");
  background-size: cover;
  background-position: center;
  overflow: hidden;
}

.hero-overlay {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 30% 50%, rgba(14, 165, 233, 0.15), transparent 70%);
  pointer-events: none;
}

.hero-content {
  position: relative;
  z-index: 2;
}

.hero-title {
  font-size: 2.75rem;
  font-weight: 800;
  margin-bottom: 12px;
  letter-spacing: -0.5px;
  color: #ffffff;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.25);
}

.hero-subtitle {
  color: rgba(255, 255, 255, 0.85);
  font-size: 1.15rem;
  margin-bottom: 32px;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.2);
}

.btn-hero {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 12px 28px;
  border-radius: 50px;
  font-size: 0.95rem;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.95);
  color: #0c4a6e;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  transition: all 0.25s ease;
}

.btn-hero:hover {
  background: #ffffff;
  transform: translateY(-2px);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.2);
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

.trips-section {
  padding: 20px 0 40px;
}

.trips-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 24px;
}

.trip-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: all 0.25s ease;
}

.trip-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.card-cover {
  width: 100%;
  height: 200px;
  overflow: hidden;
  background: var(--border-light);
}

.card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.trip-card:hover .card-cover img {
  transform: scale(1.05);
}

.card-cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 3rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.card-body {
  padding: 16px 20px 20px;
}

.card-title {
  font-size: 1.125rem;
  font-weight: 600;
  margin-bottom: 6px;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  color: var(--text-secondary);
  font-size: 0.85rem;
  margin-bottom: 8px;
}

.card-desc {
  color: var(--text-secondary);
  font-size: 0.875rem;
  line-height: 1.5;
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
  padding-top: 12px;
  border-top: 1px solid var(--border-light);
}

.photo-count {
  font-size: 0.8rem;
  color: var(--text-muted);
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 60px 20px;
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

/* Form */
.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  font-size: 0.85rem;
  font-weight: 500;
  margin-bottom: 6px;
  color: var(--text-primary);
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
  transition: border-color 0.15s;
  background: var(--bg-primary);
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: var(--accent);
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
    padding: 70px 20px 60px;
  }

  .hero-title {
    font-size: 1.85rem;
  }

  .trips-grid {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
