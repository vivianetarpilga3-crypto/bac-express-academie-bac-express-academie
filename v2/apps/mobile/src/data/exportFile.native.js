// Native: write the export to the app cache, then open the system share sheet.
// The learner chooses where it goes; nothing is sent by the app itself.
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
export async function shareExport(name, json) {
  const uri = FileSystem.cacheDirectory + name;
  await FileSystem.writeAsStringAsync(uri, json, { encoding: 'utf8' });
  if (!(await Sharing.isAvailableAsync())) return { ok: false, how: 'unavailable', uri };
  await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Exporter mes données BAC EXPRESS', UTI: 'public.json' });
  return { ok: true, how: 'share' };
}
