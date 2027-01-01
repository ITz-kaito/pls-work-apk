import { requireOptionalNativeModule } from 'expo';

export type Profile = 'default' | 'low' | 'medium' | 'high';
export type EngineStatus = { engineIncluded: boolean; androidApi: number; abis: string[] };

// null on web, where the module does not exist.
const native = requireOptionalNativeModule<{
  getEngineStatus(): EngineStatus;
  getPrefs(): string;
  setPrefs(json: string): void;
  inspectGame(uri: string): Promise<'iso' | 'cso' | 'invalid' | 'unreadable'>;
  launchGame(uri: string, touchControls: boolean, profile: Profile): Promise<void>;
}>('Ppsspp');

export const getEngineStatus = () => native?.getEngineStatus() ?? null;

export function loadPrefs(): Record<string, any> {
  try {
    return JSON.parse(native?.getPrefs() ?? '{}');
  } catch {
    return {};
  }
}
export const savePrefs = (prefs: object) => native?.setPrefs(JSON.stringify(prefs));
export const inspectGame = async (uri: string) => (native ? native.inspectGame(uri) : 'unreadable');

export async function launchGame(uri: string, touchControls: boolean, profile: Profile) {
  if (!native) throw new Error('The emulator is only in the Android build.');
  await native.launchGame(uri, touchControls, profile);
}
