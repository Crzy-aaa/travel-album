<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-icon">✈️</div>
      <h1 class="login-title">{{ t('nav.brand') }}</h1>
      <p class="login-subtitle">{{ t('login.subtitle') }}</p>
      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <input
            v-model="password"
            type="password"
            :placeholder="t('login.placeholder')"
            class="login-input"
            autofocus
          />
        </div>
        <p v-if="error" class="login-error">{{ error }}</p>
        <button type="submit" class="btn-login" :disabled="loading">
          {{ loading ? t('login.loading') : t('login.submit') }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { login } from '../api'
import { setToken } from '../stores/auth'
import { useI18n } from '../i18n'

const { t } = useI18n()
const router = useRouter()
const route = useRoute()

const password = ref('')
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  if (!password.value.trim()) return
  loading.value = true
  error.value = ''
  try {
    const { token } = await login(password.value)
    setToken(token)
    const redirect = route.query.redirect || '/'
    router.push(redirect)
  } catch (e) {
    error.value = t('login.error')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    linear-gradient(135deg, rgba(15, 23, 42, 0.6), rgba(30, 58, 95, 0.5)),
    linear-gradient(135deg, #0ea5e9, #0284c7, #0369a1);
  padding: 20px;
}

.login-card {
  background: #fff;
  border-radius: var(--radius-lg);
  padding: 40px 36px;
  width: 100%;
  max-width: 380px;
  box-shadow: var(--shadow-lg);
  text-align: center;
}

.login-icon {
  font-size: 2.5rem;
  margin-bottom: 12px;
}

.login-title {
  font-size: 1.5rem;
  font-weight: 700;
  margin-bottom: 6px;
}

.login-subtitle {
  color: var(--text-secondary);
  font-size: 0.9rem;
  margin-bottom: 28px;
}

.form-group {
  margin-bottom: 12px;
}

.login-input {
  width: 100%;
  padding: 12px 16px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-md);
  font-size: 1rem;
  text-align: center;
  letter-spacing: 2px;
  transition: border-color 0.15s;
  background: var(--bg-primary);
}

.login-input:focus {
  border-color: var(--accent);
  outline: none;
}

.login-error {
  color: var(--danger);
  font-size: 0.85rem;
  margin-bottom: 10px;
}

.btn-login {
  width: 100%;
  padding: 12px;
  background: var(--accent);
  color: #fff;
  border-radius: var(--radius-md);
  font-size: 0.95rem;
  font-weight: 600;
  transition: all 0.2s ease;
}

.btn-login:hover:not(:disabled) {
  background: var(--accent-hover);
  box-shadow: var(--shadow-md);
}

.btn-login:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
