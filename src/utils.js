export function cdnUrl(url, transforms = 'f_auto,q_auto,w_900') {
  if (!url || !url.includes('res.cloudinary.com')) return url
  return url.replace('/upload/', `/upload/${transforms}/`)
}
