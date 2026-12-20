/** wa.me link with a pre-written message. Without a phone number WhatsApp opens the contact picker. */
export function waLink(text: string, phone?: string): string {
  const digits = (phone ?? '').replace(/\D/g, '')
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/'
  return `${base}?text=${encodeURIComponent(text)}`
}

/** Instagram profile from an @handle. */
export function instagramLink(handle: string): string | undefined {
  const h = handle.trim().replace(/^@/, '')
  return h ? `https://instagram.com/${encodeURIComponent(h)}` : undefined
}
