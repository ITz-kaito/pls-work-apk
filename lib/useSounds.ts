import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useAudioPlayer } from 'expo-audio';

export function useSounds() {
  const players = {
    click: useAudioPlayer(require('../assets/sounds/click.wav')),
    select: useAudioPlayer(require('../assets/sounds/select.wav')),
    done: useAudioPlayer(require('../assets/sounds/done.wav')),
    error: useAudioPlayer(require('../assets/sounds/error.wav')),
  };
  const drone = useAudioPlayer(require('../assets/sounds/ambience.wav'));
  const [soundOn, setSoundOn] = useState(true);
  const [ambienceOn, setAmbienceOn] = useState(false); // off until the player turns it on
  const [volume, setVolume] = useState(0.6);

  useEffect(() => {
    const apply = (active: boolean) => {
      try {
        drone.loop = true;
        drone.volume = volume;
        if (active && soundOn && ambienceOn) drone.play();
        else drone.pause();
      } catch {} // audio is optional; the app works silently
    };
    apply(true);
    const sub = AppState.addEventListener('change', (s) => apply(s === 'active'));
    return () => sub.remove();
  }, [drone, soundOn, ambienceOn, volume]);

  async function play(name: keyof typeof players) {
    if (!soundOn) return;
    try {
      await players[name].seekTo(0);
      players[name].play();
    } catch {}
  }
  return { volume, setVolume, play, soundOn, setSoundOn, ambienceOn, setAmbienceOn };
}
