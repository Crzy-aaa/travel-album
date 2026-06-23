import { ref, computed } from 'vue'

const TOKEN_KEY = 'travel_admin_token'
const tokenRef = ref(localStorage.getItem(TOKEN_KEY))

export function getToken() {
  return tokenRef.value
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
  tokenRef.value = token
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
  tokenRef.value = null
}

export function isLoggedIn() {
  const token = tokenRef.value
  if (!token) return false
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.exp * 1000 > Date.now()
  } catch {
    return false
  }
}

export const loggedIn = computed(isLoggedIn)
