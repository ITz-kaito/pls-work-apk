// Android / iOS: the real system file picker.
import * as DocumentPicker from 'expo-document-picker';

export const canImport = true;

export function pickGameDocument() {
  return DocumentPicker.getDocumentAsync({
    type: '*/*', // ISO/CSO have no dependable MIME type; the extension is checked after picking
    copyToCacheDirectory: false,
    multiple: false,
  });
}
