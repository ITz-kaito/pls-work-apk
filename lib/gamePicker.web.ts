// Web preview: import is deliberately unavailable. Metro picks this file for web only.
import type { DocumentPickerResult } from 'expo-document-picker';

export const canImport = false;

export async function pickGameDocument(): Promise<DocumentPickerResult> {
  return { canceled: true, assets: null };
}
