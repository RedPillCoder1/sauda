import { useState } from 'react';
import { demoTruck, owner } from './data/seed';
import { begin, tapMic, typeReply } from './flow/demo';
import { useSession } from './flow/session';
import { voice, type Phone, type VoiceState } from './speech/engine';
import { useVoice } from './speech/useVoice';
import { Caption } from './ui/Caption';
import { Conversation } from './ui/Conversation';
import { DebugInput } from './ui/DebugInput';
import { LogoMark } from './ui/icons';
import { MicButton } from './ui/MicButton';
import { Notices } from './ui/Notices';
import { PhoneFrame, type PhoneActivity } from './ui/PhoneFrame';
import { RequestCard } from './ui/RequestCard';
import { Toolbar } from './ui/Toolbar';

const phones: { id: Phone; title: string; subtitle: string; hint: string }[] = [
  {
    id: 'driver',
    title: `Driver · ${demoTruck.driver}`,
    subtitle: demoTruck.number,
    hint: 'Bolo dabaiye aur boliye',
  },
  {
    id: 'owner',
    title: `Owner · ${owner.name}`,
    subtitle: `${owner.trucks.length} trucks`,
    hint: 'Bolo dabaiye aur boliye',
  },
];

function activityOf(state: VoiceState, phone: Phone): PhoneActivity {
  if (state.speaking === phone) return 'speaking';
  if (state.listening === phone) return 'listening';
  return 'idle';
}

export default function App() {
  const state = useVoice();
  const { request, requestStatus } = useSession();
  const [starting, setStarting] = useState(false);

  const start = async () => {
    setStarting(true);
    await voice.start();
    setStarting(false);
    void begin();
  };

  return (
    <div className="app">
      <header className="app__header">
        <div className="brand">
          <LogoMark />
          <span className="brand__name">Sauda</span>
        </div>
        <p className="app__tagline">Finds a truck its next load by phoning brokers for the owner, in Hindi.</p>
      </header>

      <Toolbar
        started={state.started}
        starting={starting}
        inputLang={state.inputLang}
        onStart={start}
        onLangChange={(lang) => voice.setInputLang(lang)}
      />

      <Notices problems={state.problems} />

      <main className="phones">
        {phones.map((phone) => {
          const activity = activityOf(state, phone.id);
          const entries = state.log[phone.id];
          const interim = state.listening === phone.id ? state.interim : '';
          return (
            <div key={phone.id} className="phone-column">
              <PhoneFrame
                title={phone.title}
                subtitle={phone.subtitle}
                activity={activity}
                dock={<MicButton activity={activity} disabled={!state.started} onTap={() => tapMic(phone.id)} />}
              >
                {phone.id === 'owner' && entries.length > 0 && <RequestCard request={request} status={requestStatus} />}
                <Conversation
                  entries={entries}
                  interim={interim}
                  emptyHint={state.started ? phone.hint : 'Shuru karein dabaiye'}
                />
              </PhoneFrame>
              <Caption latest={entries.at(-1)} interim={interim} />
              {voice.debug && (
                <DebugInput
                  label={`Type a reply for the ${phone.id} phone`}
                  disabled={!state.started}
                  onSubmit={(text) => typeReply(phone.id, text)}
                />
              )}
            </div>
          );
        })}
      </main>

      <footer className="app__footer">Demo mode. All names, companies and prices are fictional.</footer>
    </div>
  );
}
