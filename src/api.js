const BASE = '/api'
import { getToken, clearToken } from './stores/auth'
import { requestJson } from './http'

async function request(url, options = {}) {
  const token = getToken()
  const headers = { ...options.headers }
  if (token) headers.Authorization = `Bearer ${token}`
  try {
    return await requestJson(url, { ...options, headers })
  } catch (error) {
    if (error.status === 401) clearToken()
    throw error
  }
}

export function login(password) {
  return requestJson(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  })
}

export function fetchTrips() {
  return request(`${BASE}/trips`)
}

export function fetchTrip(id) {
  return request(`${BASE}/trips/${id}`)
}

export function createTrip(formData) {
  return request(`${BASE}/trips`, { method: 'POST', body: formData, timeoutMs: 180000 })
}

export function updateTrip(id, formData) {
  return request(`${BASE}/trips/${id}`, { method: 'PUT', body: formData, timeoutMs: 180000 })
}

export function deleteTrip(id) {
  return request(`${BASE}/trips/${id}`, { method: 'DELETE' })
}

export function uploadPhotos(tripId, formData) {
  return request(`${BASE}/trips/${tripId}/photos`, { method: 'POST', body: formData, timeoutMs: 180000 })
}

export function updatePhoto(tripId, photoId, data) {
  return request(`${BASE}/trips/${tripId}/photos/${photoId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
}

export function deletePhoto(tripId, photoId) {
  return request(`${BASE}/trips/${tripId}/photos/${photoId}`, { method: 'DELETE' })
}
