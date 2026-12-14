/**
 * Adaptador SQLite para escritorio (Tauri).
 * Las operaciones de DB van al backend Rust via invoke (utils/desktopBridge.ts).
 */
import { installDesktopBridge } from './desktopBridge';
import { createTransactionalDb, type DbAdapter } from './dbTransactions';

installDesktopBridge();

const desktopAdapter: DbAdapter = {
  getAllAsync: <T>(sql: string, ...params: unknown[]): Promise<T[]> =>
    window.desktopDB.getAllAsync(sql, params) as Promise<T[]>,

  getFirstAsync: <T>(sql: string, ...params: unknown[]): Promise<T | null> =>
    window.desktopDB.getFirstAsync(sql, params) as Promise<T | null>,

  runAsync: (sql: string, ...params: unknown[]): Promise<void> =>
    window.desktopDB.runAsync(sql, params),

  execAsync: (sql: string): Promise<void> =>
    window.desktopDB.execAsync(sql),
};

const { db, exclusively } = createTransactionalDb(desktopAdapter);
export { db };

/** Lee la DB local como base64 (el backend hace checkpoint del WAL). */
export function exportDatabaseToBase64(): Promise<string> {
  return exclusively(async () => {
    if (!window.desktopDrive) throw new Error('Drive bridge no disponible');
    return window.desktopDrive.readDBAsBase64();
  });
}

/** Reemplaza la DB local con el base64 dado. El backend cierra y reabre la conexión. */
export function importDatabaseFromBase64(base64: string): Promise<void> {
  return exclusively(async () => {
    if (!window.desktopDrive) throw new Error('Drive bridge no disponible');
    const r = await window.desktopDrive.writeDBFromBase64(base64);
    if (r?.error) throw new Error(r.error);
  });
}

/** Fusiona la DB remota (base64) en la local fila por fila (LWW por updated_at). */
export function mergeDatabaseFromBase64(base64: string): Promise<void> {
  return exclusively(async () => {
    if (!window.desktopDrive) throw new Error('Drive bridge no disponible');
    const r = await window.desktopDrive.mergeDBFromBase64(base64);
    if (r?.error) throw new Error(r.error);
  });
}

/** Firma del contenido para decidir si propagar cambios. */
export function getDatabaseSignature(): Promise<string> {
  return exclusively(async () => {
    if (!window.desktopDrive) throw new Error('Drive bridge no disponible');
    return window.desktopDrive.dbSignature();
  });
}
