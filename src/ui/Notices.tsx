import type { Problem } from '../speech/engine';
import { AlertIcon } from './icons';

const messages: Record<Problem, { title: string; body: string }> = {
  no_speech_api: {
    title: 'Voice input needs Google Chrome',
    body: 'This browser cannot recognise speech. Open this page in Chrome on a laptop or an Android phone.',
  },
  not_chrome: {
    title: 'Works best in Google Chrome',
    body: 'Speech recognition may be unreliable in this browser. Chrome gives the most accurate Hindi results.',
  },
  mic_blocked: {
    title: 'Microphone is blocked',
    body: 'Allow microphone access from the icon in the address bar, then reload the page.',
  },
  offline: {
    title: 'No internet connection',
    body: 'Chrome needs the internet to recognise speech. Reconnect and try again.',
  },
  no_hindi_voice: {
    title: 'Hindi voice not found',
    body: 'Sauda will use the default voice. Chrome on a laptop includes a Hindi voice.',
  },
};

export function Notices({ problems }: { problems: Problem[] }) {
  if (problems.length === 0) return null;
  return (
    <div className="notices" role="status">
      {problems.map((problem) => (
        <div key={problem} className="notice">
          <AlertIcon />
          <div>
            <strong>{messages[problem].title}</strong>
            <p>{messages[problem].body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
