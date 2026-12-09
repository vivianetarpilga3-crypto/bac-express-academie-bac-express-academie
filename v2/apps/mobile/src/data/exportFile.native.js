// Native: write the export to a dedicated cache folder, open the system share sheet, then
// delete the file (the learner chooses where it goes; no copy is left behind in the app).
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
const DIR = () => FileSystem.cacheDirectory + 'export/';
export async function shareExport(name, json) {
  await FileSystem.makeDirectoryAsync(DIR(), { intermediates: true }).catch(() => {});
  const uri = DIR() + name;
  try {
    await FileSystem.writeAsStringAsync(uri, json, { encoding: 'utf8' });
    if (!(await Sharing.isAvailableAsync())) return { ok: false, how: 'unavailable' };
    await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Exporter mes données BAC EXPRESS', UTI: 'public.json' });
    return { ok: true, how: 'share' };
  } finally { await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {}); }
}
/** Remove any export copy (called on erase and at start-up). */
export async function purgeExports() { await FileSystem.deleteAsync(DIR(), { idempotent: true }).catch(() => {}); }
