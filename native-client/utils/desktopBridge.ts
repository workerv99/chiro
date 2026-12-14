/**
 * Puente del renderer hacia el backend Tauri (src-tauri/src/lib.rs).
 * Solo se instala dentro de la app de escritorio; en web/Android no hace nada.
 */
import { invoke } from '@tauri-apps/api/core';
import { CREATE_INDEXES, CREATE_TABLES, MIGRATIONS, SEED, SYNC_TABLES } from './dbSchema';
import type {
  DesktopAuthApi, DesktopDBApi, DesktopDriveApi, DesktopFSApi,
} from './desktopContract';

declare global {
  interface Window {
    desktopDB: DesktopDBApi;
    desktopFS?: DesktopFSApi;
    desktopDrive?: DesktopDriveApi;
    desktopAuth?: DesktopAuthApi;
  }
}

export const isDesktop = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

// El esquema vive en utils/dbSchema.ts (fuente única); Rust lo recibe una vez al abrir la DB.
let ready: Promise<void> | null = null;
const dbReady = () =>
  (ready ??= invoke<void>('db_init', {
    schema: {
      createTables: CREATE_TABLES, createIndexes: CREATE_INDEXES,
      migrations: MIGRATIONS, seed: SEED, syncTables: SYNC_TABLES,
    },
  }));

const call = async <T>(cmd: string, args?: Record<string, unknown>): Promise<T> => {
  await dbReady();
  return invoke<T>(cmd, args);
};

export function installDesktopBridge(): void {
  if (!isDesktop || window.desktopDB) return;

  window.desktopDB = {
    execAsync: (sql) => call('db_exec', { sql }),
    runAsync: (sql, params) => call('db_run', { sql, params }),
    getAllAsync: (sql, params) => call('db_get_all', { sql, params }),
    getFirstAsync: (sql, params) => call('db_get_first', { sql, params }),
  };
  window.desktopFS = {
    importDB: () => call('fs_import_db'),
    exportDB: () => call('fs_export_db'),
  };
  window.desktopDrive = {
    readDBAsBase64: () => call('db_read_base64'),
    writeDBFromBase64: (base64) => call('db_write_base64', { base64 }),
    mergeDBFromBase64: (base64) => call('db_merge_base64', { base64 }),
    dbSignature: () => call('db_signature'),
  };
  window.desktopAuth = {
    googleOAuth: ({ authUrl, redirectUri }) => invoke('auth_google_oauth', { authUrl, redirectUri }),
  };
}
