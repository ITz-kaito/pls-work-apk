// Project-wide build settings the PPSSPP engine needs.
const { withGradleProperties, withProjectBuildGradle, withMainApplication } = require('expo/config-plugins');

const properties = {
  reactNativeArchitectures: 'arm64-v8a',
  'expo.useLegacyPackaging': 'true',
  'org.gradle.jvmargs': '-Xmx4096m -XX:MaxMetaspaceSize=1024m', // release lint runs out of memory otherwise
};

// The emulator and report processes must not start React Native.
const inSideProcess = `android.os.Build.VERSION.SDK_INT >= 28 &&
      android.app.Application.getProcessName().let { it.endsWith(":emulator") || it.endsWith(":report") }`;
const guard = `super.onCreate()
    if (${inSideProcess}) return`;
const configGuard = `super.onConfigurationChanged(newConfig)
    if (${inSideProcess}) return`;

module.exports = (config) => {
  config = withMainApplication(config, (mod) => {
    if (!mod.modResults.contents.includes(':emulator')) {
      if (!mod.modResults.contents.includes('super.onCreate()')) throw new Error('MainApplication.onCreate not found');
      mod.modResults.contents = mod.modResults.contents.replace('super.onCreate()', guard)
        .replace('super.onConfigurationChanged(newConfig)', configGuard);
    }
    return mod;
  });
  config = withGradleProperties(config, (mod) => {
    mod.modResults = mod.modResults.filter((item) => !(item.key in properties));
    for (const [key, value] of Object.entries(properties)) mod.modResults.push({ type: 'property', key, value });
    return mod;
  });
  return withProjectBuildGradle(config, (mod) => {
    let gradle = mod.modResults.contents;
    if (!gradle.includes('protobuf-gradle-plugin')) {
      gradle = gradle.replace(/dependencies\s*\{/, "$&\n    classpath('com.google.protobuf:protobuf-gradle-plugin:0.10.1')");
      gradle += '\next.ndkVersion = "29.0.14206865" // one NDK, so one libc++_shared\n';
    }
    mod.modResults.contents = gradle;
    return mod;
  });
};
