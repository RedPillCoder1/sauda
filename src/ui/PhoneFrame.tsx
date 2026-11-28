import type { ReactNode } from 'react';

interface PhoneFrameProps {
  /** Who is holding this phone, e.g. "Driver · Suresh". */
  title: string;
  /** Small line under the title, e.g. the truck number. */
  subtitle: string;
  /** True while this phone's microphone is open. */
  listening?: boolean;
  children?: ReactNode;
}

export function PhoneFrame({ title, subtitle, listening = false, children }: PhoneFrameProps) {
  return (
    <section className={`phone${listening ? ' phone--listening' : ''}`} aria-label={title}>
      <header className="phone__header">
        <span className="phone__title">{title}</span>
        <span className="phone__subtitle">{subtitle}</span>
      </header>
      <div className="phone__screen">{children}</div>
      {listening && <div className="phone__listening">Sun raha hoon…</div>}
    </section>
  );
}
