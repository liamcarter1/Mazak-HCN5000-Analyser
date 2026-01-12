
import type { PersistedState, KnowledgeBaseFile } from '../types';

const DB_NAME = 'CitizenCNCAnalyzerDB';
const DB_VERSION = 6; // Incrementing to apply the non-destructive schema change
const STORE_APP_STATE = 'app_state';
const STORE_KNOWLEDGE_FILES = 'knowledge_files';
const KEY_STATE = 'current_state';

// Module-level cache to track the last saved files reference.
let lastSavedFilesRef: KnowledgeBaseFile[] | null = null;

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      const transaction = (event.target as IDBOpenDBRequest).transaction;

      // 1. Lightweight App State (Safe to recreate, it's just UI state)
      if (db.objectStoreNames.contains('appState')) db.deleteObjectStore('appState'); // Legacy cleanup
      if (db.objectStoreNames.contains(STORE_APP_STATE)) db.deleteObjectStore(STORE_APP_STATE);
      db.createObjectStore(STORE_APP_STATE);
      
      // 2. Heavy File Storage (CRITICAL: PRESERVE IF EXISTS)
      // This logic ensures that upgrading the app (DB_VERSION) does NOT wipe the knowledge base.
      if (!db.objectStoreNames.contains(STORE_KNOWLEDGE_FILES)) {
          console.log("Creating new Knowledge Files store...");
          db.createObjectStore(STORE_KNOWLEDGE_FILES, { keyPath: 'name' });
      } else {
          console.log("Preserving existing Knowledge Files store during upgrade.");
          // If we needed to migrate schema (e.g. add index), we would do it here on the existing store
          // utilizing the transaction object.
      }
    };

    request.onsuccess = (event) => resolve((event.target as IDBOpenDBRequest).result);
    request.onerror = (event) => {
      console.error("IndexedDB Open Error:", (event.target as IDBOpenDBRequest).error);
      reject((event.target as IDBOpenDBRequest).error);
    };
  });
};

/**
 * Save the application state using Split-Store strategy.
 * @param state The full application state to save.
 * @param forceFileUpdate If true, ignores the reference check and forces a rewrite of all knowledge base files.
 */
export const saveStateToDB = async (state: PersistedState, forceFileUpdate: boolean = false): Promise<void> => {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      // Open transaction for both stores
      const transaction = db.transaction([STORE_APP_STATE, STORE_KNOWLEDGE_FILES], 'readwrite');
      
      transaction.oncomplete = () => {
        // Update cache reference only after successful commit
        lastSavedFilesRef = state.knowledgeBaseFiles;
        console.log("Save Transaction Completed Successfully");
        resolve();
      };

      transaction.onerror = (event) => {
        console.error("Transaction error during save:", (event.target as IDBTransaction).error);
        reject((event.target as IDBTransaction).error);
      };

      // 1. Save Lightweight App State
      // We strip out the heavy files from the main state object to keep it fast
      const { knowledgeBaseFiles, ...lightweightState } = state;
      const stateStore = transaction.objectStore(STORE_APP_STATE);
      stateStore.put(lightweightState, KEY_STATE);

      // 2. Save Heavy Knowledge Files
      // Save if forced OR if reference has changed (smart caching)
      if (forceFileUpdate || knowledgeBaseFiles !== lastSavedFilesRef) {
          console.log("Writing Knowledge Base files to DB...", forceFileUpdate ? "(Forced)" : "(Ref Changed)");
          const fileStore = transaction.objectStore(STORE_KNOWLEDGE_FILES);
          
          // We clear the file store first to ensure deleted files are removed
          // This is safe because 'knowledgeBaseFiles' is the current truth from the App state.
          const clearRequest = fileStore.clear();
          
          clearRequest.onsuccess = () => {
              if (knowledgeBaseFiles.length > 0) {
                knowledgeBaseFiles.forEach(file => {
                    fileStore.put(file);
                });
              }
          };
      } else {
          // Files haven't changed, so we skip writing them to save performance/disk I/O
          // This makes typing in the editor extremely fast even with 50MB of PDFs loaded.
          // console.log("Skipping Knowledge Base file write (No changes detected).");
      }
    });
  } catch (error) {
    console.error("IndexedDB Critical Save Error:", error);
    throw error;
  }
};

export const loadStateFromDB = async (): Promise<PersistedState | null> => {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_APP_STATE, STORE_KNOWLEDGE_FILES], 'readonly');
      
      let appState: Partial<PersistedState> | null = null;
      let files: KnowledgeBaseFile[] = [];

      const stateStore = transaction.objectStore(STORE_APP_STATE);
      const fileStore = transaction.objectStore(STORE_KNOWLEDGE_FILES);

      // Get the lightweight state
      const stateRequest = stateStore.get(KEY_STATE);
      stateRequest.onsuccess = () => { appState = stateRequest.result; };

      // Get all the heavy files
      const filesRequest = fileStore.getAll();
      filesRequest.onsuccess = () => { files = filesRequest.result || []; };

      transaction.oncomplete = () => {
          if (appState) {
              // Reassemble the full state object
              const fullState: PersistedState = {
                  ...appState as PersistedState,
                  knowledgeBaseFiles: files
              };
              // Update the cache reference so we don't immediately re-save on load
              lastSavedFilesRef = files;
              console.log("State loaded successfully from DB (Split-Store)");
              resolve(fullState);
          } else {
              console.log("No saved state found in DB");
              resolve(null);
          }
      };

      transaction.onerror = (event) => {
          console.error("Transaction error during load:", (event.target as IDBTransaction).error);
          reject((event.target as IDBTransaction).error);
      };
    });
  } catch (error) {
    console.error("IndexedDB Load Error:", error);
    return null;
  }
};
