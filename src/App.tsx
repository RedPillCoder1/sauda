import { useState, type ReactNode } from 'react';
import { owner } from './data/seed';
import { answerCall, begin, declineCall, resetDemo, tapMic, typeReply } from './flow/demo';
import { OWNER_TALKING, SEARCHING } from './flow/machine';
import { session, useSession } from './flow/session';
import { checkLive, live, useLive } from './live/live';
import { voice, type Phone, type VoiceState } from './speech/engine';
import { useVoice } from './speech/useVoice';
import { CallBoard } from './ui/CallBoard';
import { Caption } from './ui/Caption';
import { ChoiceChips } from './ui/ChoiceChips';
import { Conversation } from './ui/Conversation';
import { DebugInput } from './ui/DebugInput';
import { DriverTruckCard } from './ui/DriverTruckCard';
import { FleetList } from './ui/FleetList';
import { IncomingCall } from './ui/IncomingCall';
import { LogoMark } from './ui/icons';
import { MicButton } from './ui/MicButton';
import { Notices } from './ui/Notices';
import { PhoneFrame, type PhoneActivity } from './ui/PhoneFrame';
import { ProposalBanner } from './ui/ProposalBanner';
import { RequestCard } from './ui/RequestCard';
import { RequestSummary } from './ui/RequestSummary';
import { Toolbar } from './ui/Toolbar';

function activityOf(state: VoiceState, phone: Phone): PhoneActivity {
  if (state.speaking === phone) return 'speaking';
  if (state.listening === phone) return 'listening';
  return 'idle';
}

export default function App() {
  const voiceState = useVoice();
  const liveState = useLive();
  const { stage, fleet, request, calls, proposal, scenario, choices, retryAt } = useSession();
  const [starting, setStarting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [tab, setTab] = useState<Phone>('driver');
  const truck = fleet[0];
  const started = voiceState.started;
  const ringing = stage === 'ringing';

  // On a phone-sized screen only one phone shows at a time; follow whichever one needs attention.
  const focus: Phone | null = ringing ? 'owner' : (voiceState.speaking ?? voiceState.listening);
  const [followed, setFollowed] = useState<Phone | null>(null);
  if (focus !== followed) {
    setFollowed(focus);
    if (focus) setTab(focus);
  }

  const reset = async () => {
    setResetting(true);
    await resetDemo();
    setResetting(false);
    setTab('driver');
  };

  const start = async () => {
    setStarting(true);
    await Promise.all([voice.start(), checkLive()]);
    setStarting(false);
    begin();
  };

  const column = (phone: Phone, title: string, subtitle: string, screen: ReactNode, showDock = true) => {
    const activity = activityOf(voiceState, phone);
    const entries = voiceState.log[phone];
    const interim = voiceState.listening === phone ? voiceState.interim : '';
    const picks = phone === 'owner' && choices && OWNER_TALKING.includes(stage) ? choices : null;
    const dock = showDock && (
      <>
        {picks && <ChoiceChips choices={picks} onPick={(text) => typeReply('owner', text)} />}
        <MicButton activity={activity} disabled={!started} onTap={() => tapMic(phone)} />
      </>
    );
    return (
      <div className={`phone-column phone-column--${phone}`}>
        <PhoneFrame
          title={title}
          subtitle={subtitle}
          activity={activity}
          ringing={phone === 'owner' && ringing}
          dock={dock}
        >
          {screen}
        </PhoneFrame>
        <Caption latest={entries.at(-1)} interim={interim} />
        {voice.debug && (
          <DebugInput
            label={`Type a reply for the ${phone} phone`}
            disabled={!started || (phone === 'owner' && ringing)}
            onSubmit={(text) => typeReply(phone, text)}
          />
        )}
      </div>
    );
  };

  const conversation = (phone: Phone, hint: string) => (
    <Conversation
      entries={voiceState.log[phone]}
      interim={voiceState.listening === phone ? voiceState.interim : ''}
      emptyHint={started ? hint : 'Shuru karein dabaiye'}
    />
  );

  const ownerScreen = ringing ? (
    <IncomingCall truck={truck} onAnswer={answerCall} onDecline={declineCall} />
  ) : SEARCHING.includes(stage) || (stage === 'declined' && calls.length > 0) ? (
    <>
      <RequestSummary request={request} />
      <ProposalBanner stage={stage} proposal={proposal} retryAt={retryAt} />
      <CallBoard
        calls={calls}
        ranked={stage !== 'calling'}
        proposed={stage === 'offer' || stage === 'booked' ? (proposal?.offers.map((o) => o.brokerId) ?? []) : []}
      />
    </>
  ) : OWNER_TALKING.includes(stage) ? (
    <>
      <RequestCard request={request} stage={stage} />
      {conversation('owner', '')}
    </>
  ) : (
    <>
      <FleetList fleet={fleet} />
      {voiceState.log.owner.length > 0 && conversation('owner', '')}
    </>
  );

  return (
    <div className="app">
      <header className="app__header">
        <div className="brand">
          <LogoMark />
          <span className="brand__name">Sauda</span>
        </div>
        <p className="app__tagline">Finds a truck its next load from one spoken sentence, with no forms to fill. In Hindi.</p>
      </header>

      <Toolbar
        started={started}
        starting={starting}
        inputLang={voiceState.inputLang}
        scenario={scenario}
        scenarioLocked={SEARCHING.includes(stage)}
        onStart={start}
        onLangChange={(lang) => voice.setInputLang(lang)}
        onScenarioChange={(next) => session.update({ scenario: next })}
        resetting={resetting}
        onReset={reset}
        liveAvailable={liveState.available}
        liveOn={liveState.on}
        onLiveChange={(on) => live.setOn(on)}
      />

      <Notices problems={voiceState.problems} />

      <div className="phone-tabs" role="tablist" aria-label="Choose a phone">
        {(['driver', 'owner'] as const).map((phone) => {
          const busy = phone === focus && tab !== phone;
          return (
            <button
              key={phone}
              type="button"
              role="tab"
              aria-selected={tab === phone}
              className={`phone-tabs__tab${tab === phone ? ' phone-tabs__tab--on' : ''}`}
              onClick={() => setTab(phone)}
            >
              {phone === 'driver' ? `Driver · ${truck.driver}` : `Owner · ${owner.name}`}
              {busy && <span className="phone-tabs__dot" aria-label="needs attention" />}
            </button>
          );
        })}
      </div>

      <main className="phones" data-tab={tab}>
        {column(
          'driver',
          `Driver · ${truck.driver}`,
          `Drives for ${owner.name}`,
          <>
            <DriverTruckCard truck={truck} />
            {conversation('driver', 'Gaadi khali hote hi Bolo dabaiye')}
          </>,
        )}
        {column('owner', `Owner · ${owner.name}`, `Fleet owner, ${fleet.length} trucks`, ownerScreen, !ringing)}
      </main>

      <footer className="app__footer">
        {liveState.on ? 'Live mode' : 'Demo mode'}. All names, companies and prices are fictional.
      </footer>
    </div>
  );
}
