import { ref } from 'vue'

export const announcementVisible = ref(false)
export function openAnnouncement() { announcementVisible.value = true }
