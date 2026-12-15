const TEXTURE_DB_NAME = "forgeui-assets";
const TEXTURE_STORE_NAME = "textures";

export function openTextureDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(TEXTURE_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(TEXTURE_STORE_NAME)) database.createObjectStore(TEXTURE_STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open texture storage."));
  });
}

export async function readStoredTextures(projectId: string): Promise<Record<string, string>> {
  const database = await openTextureDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(TEXTURE_STORE_NAME, "readonly");
    const store = transaction.objectStore(TEXTURE_STORE_NAME);
    const request = store.get(projectId);
    request.onerror = () => { database.close(); reject(request.error ?? new Error("Could not read texture storage.")); };
    request.onsuccess = () => {
      if (request.result && typeof request.result === "object") {
        database.close();
        resolve(request.result as Record<string, string>);
        return;
      }
      const legacyRequest = store.get("all");
      legacyRequest.onerror = () => { database.close(); reject(legacyRequest.error ?? new Error("Could not read legacy texture storage.")); };
      legacyRequest.onsuccess = () => {
        const legacy = legacyRequest.result && typeof legacyRequest.result === "object" ? legacyRequest.result as Record<string, string> : {};
        if (!Object.keys(legacy).length) {
          database.close();
          resolve({});
          return;
        }
        const migration = database.transaction(TEXTURE_STORE_NAME, "readwrite");
        migration.objectStore(TEXTURE_STORE_NAME).put(legacy, projectId);
        migration.objectStore(TEXTURE_STORE_NAME).delete("all");
        migration.oncomplete = () => { database.close(); resolve(legacy); };
        migration.onerror = () => { database.close(); reject(migration.error ?? new Error("Could not migrate texture storage.")); };
      };
    };
  });
}

export async function writeStoredTextures(projectId: string, assets: Record<string, string>): Promise<void> {
  const database = await openTextureDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(TEXTURE_STORE_NAME, "readwrite");
    transaction.objectStore(TEXTURE_STORE_NAME).put(assets, projectId);
    transaction.oncomplete = () => { database.close(); resolve(); };
    transaction.onerror = () => { database.close(); reject(transaction.error ?? new Error("Could not save texture storage.")); };
    transaction.onabort = () => { database.close(); reject(transaction.error ?? new Error("Texture storage transaction was cancelled.")); };
  });
}
