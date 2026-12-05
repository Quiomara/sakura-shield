function openPreferences(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('privacyshield', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('preferences')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export async function languagePreference(value?: string): Promise<string> {
  const database = await openPreferences()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('preferences', value ? 'readwrite' : 'readonly')
    const store = transaction.objectStore('preferences')
    const request = value ? store.put(value, 'language') : store.get('language')
    transaction.oncomplete = () => { database.close(); resolve(value ?? request.result ?? 'spa+eng') }
    transaction.onabort = () => { database.close(); reject(transaction.error) }
  })
}
