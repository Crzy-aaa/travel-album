import { reactive, computed } from 'vue'

const messages = {
  zh: {
    'nav.brand': '旅行相册',
    'nav.newTrip': '新建旅行',

    'home.title': '我的旅行相册',
    'home.subtitle': '记录每段旅程，珍藏每个瞬间',
    'home.createTrip': '创建新旅行',

    'home.loading': '加载中...',
    'home.empty.title': '还没有旅行',
    'home.empty.desc': '创建你的第一次旅行吧！',
    'home.photos': '{n} 张照片',
    'home.delete': '删除',
    'home.edit': '编辑',
    'home.confirmDelete': '确定删除「{title}」吗？此操作不可撤销。',

    'home.form.title': '创建新旅行',
    'home.form.editTitle': '编辑旅行',
    'home.form.name': '标题 *',
    'home.form.namePh': '例如：东京之夏',
    'home.form.location': '地点',
    'home.form.locationPh': '例如：日本东京',
    'home.form.date': '日期',
    'home.form.datePh': '例如：2024-07',
    'home.form.desc': '描述',
    'home.form.descPh': '简单描述一下...',
    'home.form.cover': '封面图',
    'home.form.coverPh': '上传封面图片',
    'home.form.cancel': '取消',
    'home.form.creating': '创建中...',
    'home.form.create': '创建',
    'home.form.save': '保存',
    'home.form.saving': '保存中...',
    'home.form.createSuccess': '旅行已创建',
    'home.form.saveSuccess': '旅行已更新',
    'home.form.saveFail': '更新失败，请重试',
    'home.form.createFail': '创建失败，请重试',

    'trip.back': '返回',
    'trip.loading': '加载中...',
    'trip.photos': '{n} 张照片',
    'trip.addPhotos': '添加照片',
    'trip.empty.title': '还没有照片',
    'trip.empty.desc': '上传你的第一批照片吧！',
    'trip.confirmDeletePhoto': '确定删除这张照片吗？',
    'trip.upload.title': '上传照片',
    'trip.upload.placeholder': '选择要上传的照片',
    'trip.upload.captionsHint': '添加说明（可选）：',
    'trip.upload.captionPh': '照片说明...',
    'trip.upload.cancel': '取消',
    'trip.upload.uploading': '上传中...',
    'trip.upload.submit': '上传 {n} 张照片',
    'trip.upload.success': '照片上传成功',
    'trip.upload.fail': '上传失败，请重试',
    'trip.photo.deleteFail': '删除照片失败',
    'trip.notFound': '旅行不存在',
    'trip.editCaption': '编辑照片说明',
    'trip.caption.updated': '说明已更新',
    'trip.caption.updateFail': '更新失败，请重试',

    'uploader.hint': '点击或拖拽图片到这里',
    'uploader.default': '上传照片',

    'lang.zh': '中文',
    'lang.en': 'EN',

    'login.subtitle': '管理员登录',
    'login.placeholder': '输入管理员密码',
    'login.submit': '登录',
    'login.loading': '登录中...',
    'login.error': '密码错误，请重试',

    'nav.logout': '退出',
    'nav.login': '登录',
  },

  en: {
    'nav.brand': 'Travel Album',
    'nav.newTrip': 'New Trip',

    'home.title': 'My Travel Album',
    'home.subtitle': 'Record every journey, keep every moment',
    'home.createTrip': 'Create New Trip',

    'home.loading': 'Loading...',
    'home.empty.title': 'No trips yet',
    'home.empty.desc': 'Start by creating your first trip!',
    'home.photos': '{n} photos',
    'home.delete': 'Delete',
    'home.edit': 'Edit',
    'home.confirmDelete': 'Delete "{title}"? This cannot be undone.',

    'home.form.title': 'Create New Trip',
    'home.form.editTitle': 'Edit Trip',
    'home.form.name': 'Title *',
    'home.form.namePh': 'e.g. Summer in Tokyo',
    'home.form.location': 'Location',
    'home.form.locationPh': 'e.g. Tokyo, Japan',
    'home.form.date': 'Date',
    'home.form.datePh': 'e.g. 2024-07',
    'home.form.desc': 'Description',
    'home.form.descPh': 'Brief description...',
    'home.form.cover': 'Cover Image',
    'home.form.coverPh': 'Upload cover image',
    'home.form.cancel': 'Cancel',
    'home.form.creating': 'Creating...',
    'home.form.create': 'Create',
    'home.form.save': 'Save',
    'home.form.saving': 'Saving...',
    'home.form.createSuccess': 'Trip created',
    'home.form.saveSuccess': 'Trip updated',
    'home.form.saveFail': 'Update failed, please try again',
    'home.form.createFail': 'Create failed, please try again',

    'trip.back': 'Back',
    'trip.loading': 'Loading...',
    'trip.photos': '{n} photos',
    'trip.addPhotos': 'Add Photos',
    'trip.empty.title': 'No photos yet',
    'trip.empty.desc': 'Upload your first photos to this trip!',
    'trip.confirmDeletePhoto': 'Delete this photo?',
    'trip.upload.title': 'Upload Photos',
    'trip.upload.placeholder': 'Select photos to upload',
    'trip.upload.captionsHint': 'Add captions (optional):',
    'trip.upload.captionPh': 'Caption...',
    'trip.upload.cancel': 'Cancel',
    'trip.upload.uploading': 'Uploading...',
    'trip.upload.submit': 'Upload {n} photo(s)',
    'trip.upload.success': 'Photos uploaded',
    'trip.upload.fail': 'Upload failed, please try again',
    'trip.photo.deleteFail': 'Failed to delete photo',
    'trip.notFound': 'Trip not found',
    'trip.editCaption': 'Edit caption',
    'trip.caption.updated': 'Caption updated',
    'trip.caption.updateFail': 'Update failed, please try again',

    'uploader.hint': 'Click or drag images here',
    'uploader.default': 'Upload photos',

    'lang.zh': '中文',
    'lang.en': 'EN',

    'login.subtitle': 'Admin Login',
    'login.placeholder': 'Enter admin password',
    'login.submit': 'Login',
    'login.loading': 'Logging in...',
    'login.error': 'Wrong password, please try again',

    'nav.logout': 'Logout',
    'nav.login': 'Login',
  }
}

const state = reactive({
  locale: localStorage.getItem('locale') || 'zh'
})

function t(key, params = {}) {
  let text = messages[state.locale]?.[key] || messages.zh[key] || key
  Object.entries(params).forEach(([k, v]) => {
    text = text.replace(`{${k}}`, v)
  })
  return text
}

function setLocale(lang) {
  state.locale = lang
  localStorage.setItem('locale', lang)
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
}

export function useI18n() {
  return {
    t,
    locale: computed(() => state.locale),
    setLocale
  }
}
