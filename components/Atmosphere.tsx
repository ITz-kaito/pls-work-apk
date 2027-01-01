import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const art = require('../assets/images/images.jpg');

function useLoop(duration: number, run: boolean, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!run) return;
    const a = Animated.sequence([
      Animated.delay(delay),
      Animated.loop(Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true })),
    ]);
    a.start();
    return () => a.stop();
  }, [v, duration, run, delay]);
  return v;
}

function Ember({ i, run }: { i: number; run: boolean }) {
  const { height } = useWindowDimensions();
  const v = useLoop(5000 + (i % 5) * 900, run, i * 370);
  const size = 2 + (i % 3);
  return (
    <Animated.View
      style={{
        position: 'absolute', bottom: 0, left: `${(i * 61) % 100}%`, width: size, height: size,
        borderRadius: size, backgroundColor: '#ff5a3c',
        opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.8, 0] }),
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -height * 0.8] }) }],
      }}
    />
  );
}

export function Atmosphere() {
  const { width } = useWindowDimensions();
  const [run, setRun] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => setRun(!reduce));
  }, []);
  const drift = useLoop(18000, run);
  const sweep = useLoop(9000, run);
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' }]}>
      <Animated.Image source={art} resizeMode="cover" style={[StyleSheet.absoluteFill, { width: '100%', height: '100%',
        transform: [{ scale: drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.06, 1] }) }] }]} />
      <LinearGradient colors={['rgba(4,5,7,0.3)', 'rgba(4,5,7,0.5)', '#050608']} style={StyleSheet.absoluteFill} />
      <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, width: width * 0.3,
        transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-width * 0.4, width * 1.4] }) }] }}>
        <LinearGradient colors={['transparent', 'rgba(215,210,202,0.09)', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      {Array.from({ length: 14 }, (_, i) => <Ember key={i} i={i} run={run} />)}
    </View>
  );
}
