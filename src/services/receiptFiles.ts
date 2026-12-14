import { Directory, File, Paths } from "expo-file-system";

const RECEIPTS_DIR_NAME = "receipts";

function getReceiptsDir(): Directory {
  const dir = new Directory(Paths.document, RECEIPTS_DIR_NAME);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

/**
 * Copies a temporary picker URI into the app's permanent document directory
 * so OS cache sweeps don't delete saved receipt images.
 */
export async function persistReceiptImage(tempUri: string): Promise<string> {
  try {
    const dir = getReceiptsDir();
    if (tempUri.startsWith(dir.uri)) {
      return tempUri;
    }
    const source = new File(tempUri);
    const ext = source.extension || ".jpg";
    const dest = new File(
      dir,
      `receipt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}${ext}`
    );
    await source.copy(dest);
    return dest.uri;
  } catch {
    return tempUri;
  }
}

export function deleteReceiptImage(uri?: string): void {
  if (!uri) return;
  try {
    const dir = new Directory(Paths.document, RECEIPTS_DIR_NAME);
    if (!uri.startsWith(dir.uri)) return;
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore cleanup errors on already-removed files
  }
}
