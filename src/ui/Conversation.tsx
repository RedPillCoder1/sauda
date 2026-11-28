import { useEffect, useRef } from 'react';
import type { Entry } from '../speech/engine';

interface ConversationProps {
  entries: Entry[];
  /** Words heard so far while this phone is listening. */
  interim: string;
  emptyHint: string;
}

export function Conversation({ entries, interim, emptyHint }: ConversationProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [entries.length, interim]);

  if (entries.length === 0 && !interim) {
    return <p className="convo__empty">{emptyHint}</p>;
  }

  return (
    <div className="convo">
      {entries.map((entry) =>
        entry.who === 'sauda' && entry.line ? (
          <div key={entry.id} className="bubble bubble--sauda">
            {entry.line.show}
            <span className="bubble__en">{entry.line.en}</span>
          </div>
        ) : (
          <div key={entry.id} className="bubble bubble--person" lang="hi">
            {entry.text}
          </div>
        ),
      )}
      {interim && (
        <div className="bubble bubble--person bubble--interim" lang="hi">
          {interim}
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}
