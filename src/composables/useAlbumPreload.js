import { onBeforeUnmount, watch } from 'vue'

export function useAlbumPreload(getPhotos) {
  const attempted = new Set()
  const pending = new Map()
  let queue = []
  let started = false
  let waitingForCurrent = false
  let currentSrc = ''

  function rebuildQueue() {
    const photos = getPhotos()
    const index = Math.max(0, photos.findIndex(photo => photo.src === currentSrc))
    const nearby = new Set()
    for (let distance = 0; distance < photos.length; distance++) {
      nearby.add(photos[(index + distance + photos.length) % photos.length].src)
      nearby.add(photos[(index - distance + photos.length) % photos.length].src)
    }
    queue = [...nearby].filter(src => src && src !== currentSrc && !attempted.has(src))
  }

  function pump() {
    if (!started || waitingForCurrent) return
    while (pending.size < 2 && queue.length) {
      const src = queue.shift()
      const image = new Image()
      image.fetchPriority = 'low'
      image.decoding = 'async'
      attempted.add(src)

      function finish() {
        if (!pending.has(src)) return
        pending.get(src)()
        pending.delete(src)
        pump()
      }

      const timeout = setTimeout(finish, 30000)
      pending.set(src, () => {
        clearTimeout(timeout)
        image.onload = null
        image.onerror = null
        image.removeAttribute('src')
      })
      image.onload = finish
      image.onerror = finish
      image.src = src
    }
  }

  function prioritize(index) {
    started = true
    waitingForCurrent = true
    currentSrc = getPhotos()[index]?.src || ''
    rebuildQueue()
  }

  function settle({ src }) {
    if (!started || src !== currentSrc) return
    attempted.add(src)
    waitingForCurrent = false
    rebuildQueue()
    pump()
  }

  function reset() {
    started = false
    waitingForCurrent = false
    currentSrc = ''
    queue = []
    for (const cleanup of pending.values()) cleanup()
    pending.clear()
    attempted.clear()
  }

  watch(() => getPhotos().map(photo => photo.src), () => {
    if (!started) return
    rebuildQueue()
    pump()
  })
  onBeforeUnmount(reset)

  return { prioritize, settle, reset }
}
