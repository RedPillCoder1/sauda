import { recognitionConstructor } from './recognition';

export type Problem = 'no_speech_api' | 'not_chrome' | 'mic_blocked' | 'offline' | 'no_hindi_voice';

export function isChrome(): boolean {
  const ua = navigator.userAgent;
  const isBrave = 'brave' in navigator;
  return /Chrome\//.test(ua) && !/Edg(A|iOS)?\/|OPR\/|SamsungBrowser\//.test(ua) && !isBrave;
}

/** Problems we can see before the first click. */
export function initialProblems(): Problem[] {
  const problems: Problem[] = [];
  if (!recognitionConstructor()) problems.push('no_speech_api');
  else if (!isChrome()) problems.push('not_chrome');
  if (!navigator.onLine) problems.push('offline');
  return problems;
}

/** Asks for the microphone once, so the browser prompt appears on the start click. */
export async function requestMicrophone(): Promise<boolean> {
  if (!navigator.mediaDevices?.getUserMedia) return false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return true;
  } catch {
    return false;
  }
}

/** Calls back whenever the microphone permission changes in the address bar. */
export async function watchMicPermission(onChange: (blocked: boolean) => void): Promise<void> {
  try {
    const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
    onChange(status.state === 'denied');
    status.addEventListener('change', () => onChange(status.state === 'denied'));
  } catch {
    // Some browsers can't report microphone permission; recognition errors still catch it.
  }
}
