export function getContactEmail() {
  return import.meta.env.VITE_CONTACT_EMAIL?.trim() || ''
}
