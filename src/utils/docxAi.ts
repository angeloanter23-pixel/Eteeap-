import { QACategory } from '../types/interview';
import { getApiBaseUrl, isNativeAndroidApp } from './updates';

export interface GeneratedQACard {
  question: string;
  answer: string;
  category: QACategory;
  notes?: string;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      resolve(idx !== -1 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected .docx file.'));
    reader.readAsDataURL(file);
  });
}

export async function extractQAFromDocx(
  file: File,
  options: {
    defaultCategory: 'Auto' | QACategory;
    targetCount: number | null;
  }
): Promise<GeneratedQACard[]> {
  if (!file.name.toLowerCase().endsWith('.docx')) {
    throw new Error('Select a .docx Word document.');
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error('DOCX file must be smaller than 8 MB.');
  }

  const baseUrl = getApiBaseUrl();
  if (isNativeAndroidApp() && !baseUrl) {
    throw new Error('Set your CueTile server URL in Updates to use AI extraction on Android.');
  }

  const base64 = await readFileAsBase64(file);

  const response = await fetch(`${baseUrl}/api/ai/docx-to-qa`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      base64,
      defaultCategory: options.defaultCategory,
      targetCount: options.targetCount,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    items?: GeneratedQACard[];
    error?: string;
  };

  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status}).`);
  }

  return Array.isArray(payload.items) ? payload.items : [];
}
