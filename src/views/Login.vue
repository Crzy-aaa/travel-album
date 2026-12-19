<template>
  <div class="login-page">
    <section class="login-story" :aria-label="t('login.title')">
      <div class="story-overlay"></div>
      <div class="story-copy"><h1>{{ t('login.titleStart') }}<br />{{ t('login.titleEnd') }}</h1><p>{{ t('footer.note') }}</p></div>
    </section>
    <section class="login-card">
      <span class="login-icon"><Icon name="lock" /></span>
      <h2>{{ t('login.subtitle') }}</h2><p class="login-note">{{ t('login.note') }}</p>
      <form @submit.prevent="handleLogin">
        <div class="form-group"><label for="admin-password">{{ t('login.password') }}</label><div class="password-field"><input id="admin-password" v-model="password" :type="showPassword ? 'text' : 'password'" :placeholder="t('login.placeholder')" required autocomplete="current-password" :disabled="loading" :aria-invalid="!!error" :aria-describedby="error ? 'login-error' : undefined" /><button type="button" class="icon-btn password-toggle" :aria-label="showPassword ? t('login.hidePassword') : t('login.showPassword')" :aria-pressed="showPassword" @click="showPassword = !showPassword"><Icon :name="showPassword ? 'eyeOff' : 'eye'" /></button></div></div>
        <p v-if="error" id="login-error" class="login-error" role="alert">{{ error }}</p>
        <button type="submit" class="btn btn-primary btn-login" :disabled="loading || !password.trim()"><span>{{ loading ? t('login.loading') : t('login.submit') }}</span><Icon name="arrow" /></button>
      </form>
      <router-link to="/" class="login-back"><Icon name="back" />{{ t('login.back') }}</router-link>
    </section>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { login } from '../api'
import { setToken } from '../stores/auth'
import { useI18n } from '../i18n'
import Icon from '../components/Icon.vue'
const { t } = useI18n()
const router = useRouter(), route = useRoute()
const password = ref(''), loading = ref(false), error = ref(''), showPassword = ref(false)
async function handleLogin() {
  if (!password.value.trim() || loading.value) return
  showPassword.value = false
  loading.value = true
  error.value = ''
  try {
    const { token } = await login(password.value)
    setToken(token)
    const redirect = route.query.redirect
    router.push(typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/')
  } catch (e) {
    error.value = t(e.status === 401 ? 'login.error' : e.status === 429 ? 'login.rateLimit' : 'login.networkError')
  } finally { loading.value = false }
}
</script>
<style scoped>
.password-field { position: relative; }
.password-field input { padding-right: 58px; }
.password-toggle { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); color: var(--text-secondary); }
.login-page { display: grid; grid-template-columns: 1.05fr 1fr; min-height: 550px; max-width: 1120px; margin: 16px auto 20px; border: 1px solid var(--border); border-radius: var(--radius-lg); overflow: hidden; background: var(--bg-card); }
.login-story { position: relative; display: flex; align-items: flex-end; padding: 48px; background: var(--hero-bg) url('/hero-bg.jpg') center / cover; color: var(--on-dark); }
.story-overlay { position: absolute; inset: 0; background: linear-gradient(0deg, rgb(16 42 28 / 94%), rgb(16 42 28 / 40%)); }
.story-copy { position: relative; }
.story-copy h1 { max-width: 380px; font-family: var(--font-display); font-size: 2.4rem; line-height: 1.65; font-weight: 500; text-wrap: balance; margin-bottom: 20px; }
.story-copy p { font-size: 1rem; color: var(--on-dark-muted); }
.login-card { display: flex; flex-direction: column; justify-content: center; padding: 48px clamp(28px, 4vw, 60px); min-width: 0; }
.login-icon { display: grid; place-items: center; width: 52px; height: 52px; margin-bottom: 24px; border-radius: 14px; background: var(--accent-light); color: var(--accent); }
.login-card h2 { font-family: var(--font-display); font-size: 1.75rem; font-weight: 500; margin-bottom: 12px; }
.login-note { margin-bottom: 28px; font-size: 1rem; line-height: 1.85; color: var(--text-secondary); }
.btn-login { width: 100%; min-height: 48px; justify-content: space-between; margin-top: 4px; padding-inline: 18px; }
.login-error { margin: -4px 0 16px; padding: 12px; border-radius: 8px; background: #fff0ec; color: var(--danger); font-size: .875rem; }
.login-back { display: inline-flex; align-items: center; align-self: flex-start; gap: 8px; min-height: 44px; margin-top: 20px; font-size: .875rem; color: var(--text-secondary); }
.login-back:hover { color: var(--accent); }
.login-back .icon { width: 17px; height: 17px; }
@media (max-width: 760px) {
  .login-page { grid-template-columns: 1fr; margin-top: 0; border-radius: 18px; }
  .login-story { min-height: 190px; padding: 28px; }
  .story-copy h1 { max-width: none; margin-bottom: 0; font-size: 1.65rem; }
  .story-copy p { display: none; }
  .login-card { padding: 28px; }
  .login-icon { display: none; }
}
</style>
