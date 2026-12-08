<template>
  <div class="login-page">
    <section class="login-story" :aria-label="t('login.title')">
      <div class="story-overlay"></div><span class="story-kicker">THE WORLD IS A BEAUTIFUL PLACE</span>
      <div class="story-copy"><Icon name="compass" /><h1>{{ t('login.title') }}</h1><p>{{ t('footer.note') }}</p><span class="story-line"></span><small>TAKE A BREATH. MAKE A MEMORY.</small></div>
    </section>
    <section class="login-card">
      <span class="login-icon"><Icon name="lock" /></span><span class="eyebrow">{{ t('login.kicker') }}</span>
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
.login-page { display: grid; grid-template-columns: 1fr 1fr; min-height: 570px; margin: 16px 0 20px; border: 1px solid var(--border); border-radius: 18px; overflow: hidden; background: white; }
.login-story { position: relative; background: #355646 url('https://res.cloudinary.com/dftnxiudm/image/upload/f_auto,q_auto,w_1000/v1782477980/hero-bg_jiqzas.jpg') center / cover; color: white; display: flex; flex-direction: column; justify-content: space-between; padding: 40px; }
.story-overlay { position: absolute; inset: 0; background: linear-gradient(0deg, rgb(16 42 28 / 85%), rgb(16 42 28 / 22%)); }
.story-kicker, .story-copy { position: relative; }
.story-kicker { font-size: 0.75rem; letter-spacing: .19em; color: #e2e9db; }
.story-copy > .icon { width: 42px; height: 42px; margin-bottom: 23px; color: #e8c79a; }
.story-copy h1 { font-family: var(--font-display); font-size: 2.1rem; line-height: 1.8; font-weight: 500; max-width: 380px; text-wrap: balance; margin-bottom: 16px; }
.story-copy p { font-size: .875rem; color: #d7dfd0; }
.story-line { display: block; width: 40px; height: 1px; background: #c6b68e; margin: 28px 0; }
.story-copy small { font-size: 0.75rem; letter-spacing: .15em; color: #d7dfd0; }
.login-card { display: flex; flex-direction: column; justify-content: center; padding: 48px 60px; }
.login-icon { display: grid; place-items: center; background: var(--accent-light); color: var(--accent); border-radius: 14px; width: 52px; height: 52px; margin-bottom: 28px; }
.login-card .eyebrow { font-size: 0.75rem; }
.login-card h2 { font-family: var(--font-display); font-size: 1.65rem; font-weight: 600; margin: 9px 0 12px; }
.login-note { font-size: .9375rem; color: var(--text-secondary); line-height: 1.85; margin-bottom: 30px; }
.btn-login { width: 100%; justify-content: space-between; padding-inline: 18px; margin-top: 4px; }
.login-error { color: var(--danger); font-size: 0.78rem; margin: -7px 0 12px; }
.login-back { display: inline-flex; gap: 8px; align-items: center; align-self: flex-start; margin-top: 30px; font-size: 0.75rem; color: var(--text-secondary); }
.login-back:hover { color: var(--accent); }
.login-back .icon { width: 15px; height: 15px; }
@media (max-width: 1000px) { .login-card { padding: 40px 32px; } .login-story { padding: 32px; } }
@media (max-width: 650px) { .login-page { grid-template-columns: 1fr; margin-top: 0; } .login-story { min-height: 230px; padding: 25px; } .story-copy > .icon, .story-line, .story-copy small, .story-copy p { display: none; } .story-copy h1 { font-size: 1.6rem; max-width: 100%; margin: 24px 0 0; } .login-card { padding: 30px 25px; } .login-icon { display: none; } }
</style>
