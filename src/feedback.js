export function errorMessage(error, t, fallback) {
  const keys = {
    TIMEOUT: 'feedback.timeout',
    NETWORK: 'feedback.network',
    INVALID_RESPONSE: 'feedback.uncertain',
    INVALID_TITLE: 'feedback.title',
    INVALID_INPUT: 'feedback.input',
    INVALID_IMAGE: 'feedback.image',
    FILE_TOO_LARGE: 'feedback.fileSize',
    TOO_MANY_FILES: 'feedback.fileCount',
    UPLOAD_FAILED: 'feedback.upload',
    DATABASE_UNAVAILABLE: 'feedback.database',
  }
  if (keys[error?.code]) return t(keys[error.code])
  if (error?.status === 401) return t('feedback.auth')
  if (error?.status === 404) return t('feedback.notFound')
  if (error?.status === 413) return t('feedback.fileSize')
  if (error?.status === 429) return t('login.rateLimit')
  if ([502, 503, 504].includes(error?.status)) return t('feedback.unavailable')
  return t(fallback)
}
