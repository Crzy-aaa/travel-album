<template>
  <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path v-for="(path, index) in paths[name] || paths.compass" :key="index" :d="path" />
  </svg>
</template>
<script setup>
defineProps({ name: { type: String, default: 'compass' } })
const paths = {
  menu: ['M4 6h16M4 12h16M4 18h16'],
  eye: ['M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z', 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
  eyeOff: ['M3 3l18 18', 'M10.6 5.1A12 12 0 0 1 12 5c6 0 10 7 10 7a22 22 0 0 1-3.1 3.9M6.1 6.1A22 22 0 0 0 2 12s4 7 10 7a13 13 0 0 0 5.9-1.9', 'M9.9 9.9a3 3 0 0 0 4.2 4.2'],
  plane: ['m22 2-7 20-4-9-9-4 20-7Z', 'M22 2 11 13'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  arrow: ['M4 12h16', 'm14 6 6 6-6 6'],
  back: ['M20 12H4', 'm10 6-6 6 6 6'],
  pin: ['M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z', 'M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
  calendar: ['M5 5h14a2 2 0 0 1 2 2v13H3V7a2 2 0 0 1 2-2Z', 'M7 3v4M17 3v4M3 11h18'],
  photo: ['M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z', 'm3 16 5-5 5 5 3-3 5 5', 'M17 7h.01'],
  camera: ['M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v11H2V8a2 2 0 0 1 2-2Z', 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z'],
  search: ['M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z', 'm16 16 6 6'],
  edit: ['m16 3 5 5-12 12-6 1 1-6L16 3Z', 'm13 6 5 5'],
  trash: ['M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7'],
  close: ['m6 6 12 12M6 18 18 6'],
  bell: ['M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8', 'M10 20h4'],
  globe: ['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z', 'M2 12h20', 'M12 2c6 6 6 14 0 20-6-6-6-14 0-20Z'],
  lock: ['M5 10h14v11H5V10Z', 'M8 10V6a4 4 0 1 1 8 0v4M12 14v3'],
  compass: ['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z', 'm16 8-2 6-6 2 2-6 6-2Z'],
  upload: ['M12 16V3m-5 5 5-5 5 5', 'M3 15v6h18v-6'],
  chevron: ['m9 5 7 7-7 7'],
  heart: ['M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z'],
}
</script>
