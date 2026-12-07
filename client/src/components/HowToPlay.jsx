import { useState } from 'react';

const COLORS = {
  correct: '#6BCB77',
  present: '#FFD93D',
  absent: '#C9C5BA',
};

function Tile({ letter, status }) {
  return (
    <span
      className="flex h-10 w-10 items-center justify-center border-3 border-ink text-xl font-bold"
      style={{ backgroundColor: COLORS[status] }}
    >
      {letter}
    </span>
  );
}

const STEPS = [
  'Read the clue above the board. It describes the hidden word in one line.',
  'Type a 5-letter guess with your keyboard, or tap the on-screen keys.',
  'Press Enter. The server checks your guess (the answer never reaches your browser).',
  'The tiles flip over and show green, yellow or gray. The on-screen keys change color too.',
  'Use the colors to make a smarter guess. Repeat until you solve it or use all 6 tries.',
  'Solve it to earn up to 100 points (12 fewer for each extra try). If you run out of tries, the word is revealed.',
  'Either way, the next level unlocks. Solve at least one level a day to keep your streak.',
];

export default function HowToPlay({ defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="border-3 border-ink bg-paper shadow-hard-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-4 py-3 text-left text-lg font-bold"
      >
        <span>📖 How to play</span>
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className="flex flex-col gap-4 border-t-3 border-ink px-4 py-4">
          <div>
            <h3 className="font-bold">Rules</h3>
            <ul className="mt-1 list-disc pl-5 font-medium">
              <li>Find the hidden <b>5-letter word</b> in <b>6 tries</b>.</li>
              <li>Every guess must be exactly 5 letters. It does not have to be a real word.</li>
              <li>After each guess, every tile shows how close that letter is:</li>
            </ul>
            <ul className="mt-2 flex flex-col gap-1 font-medium">
              <li className="flex items-center gap-2"><span className="h-5 w-5 shrink-0 border-3 border-ink bg-mint" /> <b>Green:</b> right letter, right spot</li>
              <li className="flex items-center gap-2"><span className="h-5 w-5 shrink-0 border-3 border-ink bg-sun" /> <b>Yellow:</b> the letter is in the word, but in a different spot</li>
              <li className="flex items-center gap-2"><span className="h-5 w-5 shrink-0 border-3 border-ink bg-miss" /> <b>Gray:</b> the letter is not in the word</li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold">Example</h3>
            <p className="font-medium">The hidden word is <b>SHARK</b> and you guess <b>CRANK</b>:</p>
            <div className="mt-2 flex gap-1.5" aria-label="C gray, R yellow, A green, N gray, K green">
              <Tile letter="C" status="absent" />
              <Tile letter="R" status="present" />
              <Tile letter="A" status="correct" />
              <Tile letter="N" status="absent" />
              <Tile letter="K" status="correct" />
            </div>
            <p className="mt-2 text-sm font-medium">
              A and K are in the right spots. R is in SHARK but belongs in a different spot. C and N are not in SHARK.
            </p>
          </div>

          <div>
            <h3 className="font-bold">How a round works</h3>
            <ol className="mt-1 list-decimal pl-5 font-medium">
              {STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}
