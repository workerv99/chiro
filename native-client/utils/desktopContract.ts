/**
 * Types-only contract for the desktop bridges that utils/desktopBridge.ts
 * installs on `window` and that forward to the Tauri commands in
 * src-tauri/src/lib.rs.
 */

/** Result of an IPC operation that can succeed, be canceled by the user or fail. */
export interface IpcOutcome {
  success?: true;
  canceled?: true;
  error?: string;
}

export interface DesktopDBApi {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: unknown[]): Promise<void>;
  getAllAsync(sql: string, params?: unknown[]): Promise<unknown[]>;
  getFirstAsync(sql: string, params?: unknown[]): Promise<unknown | null>;
}

export interface DesktopFSApi {
  importDB(): Promise<IpcOutcome>;
  exportDB(): Promise<IpcOutcome>;
}

export interface DesktopDriveApi {
  readDBAsBase64(): Promise<string>;
  writeDBFromBase64(base64: string): Promise<IpcOutcome>;
  mergeDBFromBase64(base64: string): Promise<IpcOutcome>;
  dbSignature(): Promise<string>;
}

export interface GoogleOAuthParams {
  authUrl: string;
  redirectUri: string;
}

export interface GoogleOAuthTokens {
  access_token: string;
  id_token: string;
}

export interface DesktopAuthApi {
  googleOAuth(params: GoogleOAuthParams): Promise<GoogleOAuthTokens>;
}

export interface DesktopReportApi {
  savePdf(html: string, baseName: string): Promise<IpcOutcome>;
}
