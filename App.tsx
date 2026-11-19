import React, {useEffect} from 'react';
import {Alert, ScrollView, StatusBar, StyleSheet, Text} from 'react-native';
import {DevSettings} from 'react-native';

import DeviceInfo from './src/Screens/NativeModules/DeviceInfo';
import {checkForUpdate, downloadOTAUpdate} from './src/services/otaService';

function App(): React.JSX.Element {
  useEffect(() => {
    const checkOTA = async () => {
      try {
        console.log('Checking for OTA updates...');

        const update = await checkForUpdate();

        if (!update?.bundleUrl) {
          console.log('No OTA update available');
          return;
        }

        console.log('Latest version:', update.version);
        console.log('Bundle URL:', update.bundleUrl);

        const downloadedPath = await downloadOTAUpdate(update.bundleUrl);

        if (downloadedPath) {
          console.log('OTA bundle downloaded:', downloadedPath);
        }
      } catch (error) {
        console.log('OTA update error:', error);
      }
    };

    checkOTA();
  }, []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <Text style={styles.title}>Manual OTA Update </Text>

      <DeviceInfo />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
  },
  content: {
    paddingTop: 60,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
});

export default App;
