import { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Atmosphere } from '@/components/Atmosphere';
import { canImport, pickGameDocument } from '@/lib/gamePicker';
import { useSounds } from '@/lib/useSounds';
import { getEngineStatus, inspectGame, launchGame, loadPrefs, savePrefs, type Profile } from '@/modules/ppsspp';

type GameFile = { name: string; uri: string; size?: number };

export default function HomeScreen() {
  const [gameFile, setGameFile] = useState<GameFile | null>(null); // kept for the future PPSSPP launch
  const [phase, setPhase] = useState<'idle' | 'picking' | 'importing' | 'done'>('idle');
  const [error, setError] = useState('');
  const [settings, setSettings] = useState(false);
  const sounds = useSounds();
  const [touch, setTouch] = useState(true);
  const [profile, setProfile] = useState<Profile>('default');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const p = loadPrefs();
    sounds.setSoundOn(p.sound ?? true);
    sounds.setAmbienceOn(p.music ?? false);
    sounds.setVolume(p.volume ?? 0.6);
    setTouch(p.touch ?? true);
    setProfile(p.profile ?? 'default');
    if (p.game) {
      setGameFile(p.game);
      inspectGame(p.game.uri).then((kind) => {
        if (kind === 'iso' || kind === 'cso') return;
        setGameFile(null);
        setError('Your saved game cannot be read. Add it again.');
      });
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    savePrefs({ game: gameFile, sound: sounds.soundOn, music: sounds.ambienceOn, volume: sounds.volume, touch, profile });
  }, [loaded, gameFile, sounds.soundOn, sounds.ambienceOn, sounds.volume, touch, profile]);

  useEffect(() => {
    if (!settings) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => { setSettings(false); return true; });
    return () => back.remove();
  }, [settings]);
  const fade = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const engine = getEngineStatus();
  const canStart = !!engine?.engineIncluded && !!gameFile && phase === 'idle';
  const compact = useWindowDimensions().height < 520;

  function fail(message: string) {
    setError(message);
    setPhase('idle');
    sounds.play('error');
  }

  function runSequence() {
    setPhase('importing');
    fade.setValue(0);
    bar.setValue(0);
    Animated.sequence([
      Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.timing(bar, { toValue: 1, duration: 900, useNativeDriver: true }),
    ]).start(() => {
      setPhase('done');
      sounds.play('done');
      timer.current = setTimeout(() => {
        Animated.timing(fade, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => setPhase('idle'));
      }, 700);
    });
  }

  async function startGame() {
    if (!gameFile) return;
    sounds.play('click');
    setError('');
    try {
      await launchGame(gameFile.uri, touch, profile);
    } catch {
      fail('The emulator could not start.');
    }
  }

  async function addFile() {
    sounds.play('click');
    setError('');
    setPhase('picking');
    try {
      const result = await pickGameDocument();
      if (result.canceled) return setPhase('idle');
      const asset = result.assets[0];
      if (!asset?.uri || !asset.name) return fail('That file could not be accessed.');
      if (!/\.(iso|cso)$/i.test(asset.name)) return fail('Choose a .iso or .cso file.');
      const kind = await inspectGame(asset.uri);
      if (kind !== 'iso' && kind !== 'cso') return fail('That is not a readable PSP disc image.');
      setGameFile({ name: asset.name, uri: asset.uri, size: asset.size });
      runSequence();
    } catch {
      fail('The file picker could not be opened. Try again.');
    }
  }

  const toggle = (label: string, on: boolean, set: (v: boolean) => void) => (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} style={extra.chip}
      onPress={() => { set(!on); sounds.play('select'); }}>
      <Text style={extra.chipText}>{label}: {on ? 'ON' : 'OFF'}</Text>
    </Pressable>
  );

  const chip = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" style={extra.chip} onPress={() => { sounds.play('select'); onPress(); }}>
      <Text style={extra.chipText}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <Atmosphere />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topBar}>
          <View style={styles.editionMark}>
            <View style={styles.editionLine} />
            <Text style={styles.editionText}>MOBILE EDITION</Text>
          </View>
          <View style={extra.row}>
            {toggle('SOUND', sounds.soundOn, sounds.setSoundOn)}
            <Pressable accessibilityRole="button" style={extra.chip} onPress={() => { sounds.play('select'); setSettings(true); }}>
              <Text style={extra.chipText}>SETTINGS</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, compact && styles.contentCompact]}>
          <View style={[styles.titleBlock, compact && styles.titleBlockCompact]}>
            <Text style={[styles.title, compact && styles.titleCompact]}>TEKKEN</Text>
            <View style={styles.titleAccentRow}>
              <View style={styles.titleRule} />
              <Text style={styles.six}>6</Text>
              <View style={styles.titleRule} />
            </View>
            <Text style={styles.subtitle}>THE DARK RESURRECTION</Text>
          </View>

          <View style={extra.status} accessibilityLiveRegion="polite">
            {gameFile && !error && <View style={extra.dot} />}
            <Text style={[styles.promptTitle, !!error && extra.error]}>
              {error || (gameFile ? 'GAME READY' : canImport ? 'ADD YOUR PSP GAME TO BEGIN' : 'IMPORT NEEDS THE ANDROID APP')}
            </Text>
          </View>

          <View style={[extra.row, extra.actions]}>
            <Pressable disabled={!canStart} onPress={startGame} accessibilityRole="button" accessibilityState={{ disabled: !canStart }} style={[extra.button, extra.start]}>
              <Text style={extra.startText}>START GAME</Text>
              <Text style={extra.small}>{!engine ? 'Android build only' : gameFile ? 'PPSSPP engine' : 'Add your game first'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={!canImport || phase !== 'idle'} onPress={addFile}
              style={({ pressed }) => [extra.button, styles.primaryButtonPressed, pressed && { opacity: 0.8 }, !canImport && { opacity: 0.6 }]}>
              <Text style={styles.primaryButtonText}>{gameFile ? 'REPLACE GAME' : 'ADD GAME FILES'}</Text>
            </Pressable>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.footerRule} />
          <Text style={styles.footerText}>POWERED BY YOUR COLLECTION</Text>
          <View style={styles.footerRule} />
        </View>
      </SafeAreaView>

      {(phase === 'importing' || phase === 'done') && (
        <Animated.View style={[extra.overlay, { opacity: fade }]}>
          <Text style={extra.big}>{phase === 'done' ? 'GAME READY' : 'PREPARING'}</Text>
          <View style={extra.track}>
            <Animated.View style={[extra.fill, { transform: [{ scaleX: bar }] }]} />
          </View>
        </Animated.View>
      )}

      {settings && (
        <View style={extra.overlay}>
          <ScrollView contentContainerStyle={extra.panel}>
            <Text style={extra.big}>SETTINGS</Text>
            <View style={extra.row}>
              {toggle('SOUND', sounds.soundOn, sounds.setSoundOn)}
              {toggle('MENU MUSIC', sounds.ambienceOn, sounds.setAmbienceOn)}
            </View>
            <View style={extra.row}>
              {chip('VOLUME −', () => sounds.setVolume(Math.max(0, Math.round(sounds.volume * 5 - 1) / 5)))}
              <Text style={extra.small}>{Math.round(sounds.volume * 100)}%</Text>
              {chip('VOLUME +', () => sounds.setVolume(Math.min(1, Math.round(sounds.volume * 5 + 1) / 5)))}
            </View>
            <View style={extra.row}>
              {toggle('TOUCH CONTROLS', touch, setTouch)}
              {chip(`PERFORMANCE: ${profile.toUpperCase()}`, () => {
                const all: Profile[] = ['default', 'low', 'medium', 'high'];
                setProfile(all[(all.indexOf(profile) + 1) % all.length]);
              })}
            </View>
            <Text style={extra.small}>Controller mapping, restore defaults, layout and more graphics: in game, open the pause menu, then Settings.</Text>
            <Text style={extra.small}>{engine ? 'PPSSPP 2.0.2 (GPL) is built into this app.' : 'The emulator is in the Android build only.'}</Text>
            {gameFile && (
              <>
                <Text style={extra.small} numberOfLines={1}>{gameFile.name}</Text>
                {chip('REMOVE GAME', () => setGameFile(null))}
              </>
            )}
            {chip('CLOSE', () => setSettings(false))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const extra = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  panel: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  actions: { width: '100%', maxWidth: 520, alignSelf: 'center' },
  chip: { borderWidth: 1, borderColor: 'rgba(222,217,210,0.3)', backgroundColor: 'rgba(5,6,8,0.6)', paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { color: '#d6d1ca', fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  status: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginBottom: 14 },
  dot: { width: 8, height: 8, borderRadius: 8, backgroundColor: '#ff4a2e', boxShadow: '0 0 10px 3px rgba(255,74,46,0.8)' },
  error: { color: '#ff9d88' },
  button: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  start: { borderWidth: 1, borderColor: '#8e251a', backgroundColor: 'rgba(60,10,8,0.75)' },
  startText: { color: '#c9b4b0', fontSize: 16, fontWeight: '900', letterSpacing: 2.5 },
  small: { color: '#bebbb5', fontSize: 10, marginTop: 3 },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20, backgroundColor: 'rgba(4,3,5,0.94)' },
  big: { color: '#f1eee9', fontSize: 24, fontWeight: '900', letterSpacing: 6 },
  track: { width: 260, height: 3, backgroundColor: '#2a1210' },
  fill: { flex: 1, backgroundColor: '#ff4a2e', boxShadow: '0 0 14px 4px rgba(255,60,35,0.7)' },
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#050608',
  },
  backgroundImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  redGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '8%',
    height: 220,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editionMark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  editionLine: {
    width: 24,
    height: 2,
    backgroundColor: '#d7442e',
  },
  editionText: {
    color: '#d6d1ca',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2.4,
  },
  versionText: {
    color: 'rgba(237, 233, 226, 0.55)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingBottom: 34,
  },
  contentCompact: {
    paddingBottom: 10,
  },
  titleBlockCompact: {
    marginBottom: 12,
  },
  titleCompact: {
    fontSize: 34,
    lineHeight: 38,
  },
  titleBlock: {
    alignItems: 'center',
    marginBottom: 36,
  },
  title: {
    color: '#f1eee9',
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: 7,
    lineHeight: 54,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 2, height: 3 },
    textShadowRadius: 8,
  },
  titleAccentRow: {
    width: '100%',
    maxWidth: 260,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 2,
  },
  titleRule: {
    flex: 1,
    height: 1,
    backgroundColor: '#c8402e',
  },
  six: {
    color: '#c8402e',
    fontSize: 34,
    fontStyle: 'italic',
    fontWeight: '900',
    lineHeight: 38,
    textShadowColor: 'rgba(212, 57, 39, 0.45)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  subtitle: {
    color: 'rgba(241, 238, 233, 0.78)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 4,
    marginTop: 6,
  },
  actionArea: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  promptBlock: {
    alignItems: 'center',
    marginBottom: 18,
  },
  promptTitle: {
    color: '#f1eee9',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2.4,
  },
  promptText: {
    color: 'rgba(226, 222, 214, 0.64)',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
    textAlign: 'center',
  },
  filePanel: {
    alignItems: 'center',
    backgroundColor: 'rgba(16, 19, 22, 0.88)',
    borderColor: 'rgba(201, 64, 46, 0.6)',
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
    minHeight: 76,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  invalidPanel: {
    borderColor: 'rgba(209, 101, 80, 0.72)',
  },
  fileIconBox: {
    alignItems: 'center',
    backgroundColor: '#8e251a',
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  fileDetails: {
    flex: 1,
    minWidth: 0,
  },
  fileLabel: {
    color: '#d86654',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.7,
  },
  fileName: {
    color: '#f1eee9',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 3,
  },
  fileMeta: {
    color: 'rgba(226, 222, 214, 0.6)',
    fontSize: 10,
    marginTop: 3,
  },
  resetButton: {
    padding: 8,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#d7d2ca',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    minHeight: 58,
    paddingHorizontal: 20,
    shadowColor: '#d23925',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
  },
  primaryButtonPressed: {
    backgroundColor: '#f2eee7',
    transform: [{ scale: 0.985 }],
  },
  primaryButtonLoading: {
    opacity: 0.78,
  },
  primaryButtonText: {
    color: '#090a0c',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.7,
  },
  notice: {
    color: 'rgba(225, 221, 214, 0.5)',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 13,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
  },
  footerRule: {
    backgroundColor: 'rgba(222, 217, 210, 0.24)',
    flex: 1,
    height: 1,
  },
  footerText: {
    color: 'rgba(222, 217, 210, 0.66)',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
