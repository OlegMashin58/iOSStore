export const getAppIconUrl = (icon: string): string => {
  const baseUrl = import.meta.env.VITE_API_URL.replace('/api', '')

  return `${baseUrl}${icon}`
}
