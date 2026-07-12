import { useEffect, useState } from 'react';
import { getDb } from './db.js';

export async function storeFile(file) {
  if (!file) return { file_id: null, file_name: null };
  const db = await getDb();
  const id = await db.add('files', { name: file.name, type: file.type, size: file.size, blob: file });
  return { file_id: id, file_name: file.name };
}

export async function deleteFile(fileId) {
  if (!fileId) return;
  const db = await getDb();
  await db.delete('files', fileId);
}

export async function getFileBlob(fileId) {
  if (!fileId) return null;
  const db = await getDb();
  const record = await db.get('files', fileId);
  return record ? record.blob : null;
}

// Lazily resolves a stored file into a viewable/downloadable object URL.
export function useFileUrl(fileId) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let objectUrl;
    let cancelled = false;
    if (fileId) {
      getFileBlob(fileId).then((blob) => {
        if (cancelled || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      });
    }
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileId]);

  return url;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
