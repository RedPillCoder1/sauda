import type { Entry } from '../speech/engine';

interface CaptionProps {
  latest: Entry | undefined;
  interim: string;
}

/** Large subtitle under each phone, sized to stay readable in a screen recording. */
export function Caption({ latest, interim }: CaptionProps) {
  let main: string | undefined;
  let sub: string | undefined;
  let fromPerson = false;

  if (interim) {
    main = interim;
    fromPerson = true;
  } else if (latest?.who === 'sauda' && latest.line) {
    main = latest.line.show;
    sub = latest.line.en;
  } else if (latest?.text) {
    main = latest.text;
    fromPerson = true;
  }

  return (
    <div className="caption" aria-live="polite">
      {main && (
        <>
          <span className="caption__speaker">{fromPerson ? 'Heard' : 'Sauda'}</span>
          <span className="caption__main" lang={fromPerson ? 'hi' : undefined}>
            {main}
          </span>
          {sub && <span className="caption__sub">{sub}</span>}
        </>
      )}
    </div>
  );
}
