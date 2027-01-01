import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';

// Shown instead of a blank screen if a screen crashes while rendering.
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.message}>
      <Text style={styles.heading}>The launcher hit an error</Text>
      <Text style={styles.body} selectable>{error.message}</Text>
      <Pressable accessibilityRole="button" onPress={retry} style={styles.button}>
        <Text style={styles.buttonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  useFrameworkReady();
  const { width, height } = useWindowDimensions();
  // Android is locked in app.json. Browsers can't be locked, so ask the user to rotate.
  const needsRotate = Platform.OS === 'web' && height > width;

  return (
    <View style={styles.root}>
      <Stack screenOptions={{ headerShown: false, contentStyle: styles.root }}>
        <Stack.Screen name="+not-found" />
      </Stack>
      {needsRotate && (
        <View style={[StyleSheet.absoluteFill, styles.message]}>
          <Text style={styles.heading}>Turn your device sideways</Text>
          <Text style={styles.body}>This launcher runs in landscape only.</Text>
        </View>
      )}
      <StatusBar style="light" hidden />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#050608' },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#050608' },
  heading: { color: '#f1eee9', fontSize: 18, fontWeight: '800', textAlign: 'center' },
  body: { color: '#bebbb5', fontSize: 13, marginTop: 8, textAlign: 'center' },
  button: { marginTop: 18, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: '#d7d2ca' },
  buttonText: { color: '#090a0c', fontWeight: '800' },
});
