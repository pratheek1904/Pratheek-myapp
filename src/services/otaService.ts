
import RNFS from 'react-native-fs';

const OTA_SERVER_URL = 'http://192.168.0.102:3000';

interface OTAUpdate {
  version: string;
  bundleUrl: string;
  message: string;
}

export const checkForUpdate = async (): Promise<OTAUpdate | null> => {
  try {
    const response = await fetch(
      `${OTA_SERVER_URL}/check-update`,
    );

    if (!response.ok) {
      throw new Error('Failed to check OTA update');
    }

    const update: OTAUpdate = await response.json();

    console.log('OTA Update Response:', update);

    return update;
  } catch (error) {
    console.log('OTA Check Error:', error);
    return null;
  }
};


export const downloadOTAUpdate = async (
  bundleUrl: string,
): Promise<string | null> => {
  const destinationPath = `${RNFS.DocumentDirectoryPath}/ota-update.bundle`;
  const tempPath = `${destinationPath}.tmp`;

  try {
    console.log('Starting OTA bundle download...');

    // Remove any incomplete previous download
    if (await RNFS.exists(tempPath)) {
      await RNFS.unlink(tempPath);
    }

    const downloadResult = await RNFS.downloadFile({
      fromUrl: bundleUrl,
      toFile: tempPath,
      progress: progress => {
        if (progress.contentLength > 0) {
          const percentage = (
            (progress.bytesWritten / progress.contentLength) * 100
          ).toFixed(2);

          console.log(`Download progress: ${percentage}%`);
        }
      },
      progressInterval: 500,
    }).promise;

    if (downloadResult.statusCode !== 200) {
      throw new Error(`Download failed: ${downloadResult.statusCode}`);
    }

    const fileStat = await RNFS.stat(tempPath);

    if (Number(fileStat.size) === 0) {
      throw new Error('Downloaded bundle is empty');
    }

    // Replace the existing bundle only after successful download
    if (await RNFS.exists(destinationPath)) {
      await RNFS.unlink(destinationPath);
    }

    await RNFS.moveFile(tempPath, destinationPath);

    console.log('OTA bundle downloaded successfully!');
    console.log('Bundle path:', destinationPath);

    return destinationPath;
  } catch (error) {
    console.log('OTA Download Error:', error);

    if (await RNFS.exists(tempPath)) {
      await RNFS.unlink(tempPath);
    }

    return null;
  }
};

