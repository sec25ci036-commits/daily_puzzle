import { useEffect, useRef } from 'react';

const WEEKS = 20;
const DAY = 86400000;

const toDate = (s) => new Date(`${s}T00:00:00Z`);
const toStr = (d) => d.toISOString().slice(0, 10);

// Shade by how many levels were solved that day
const level = (n) => (n >= 5 ? 'bg-mint' : n >= 3 ? 'bg-mint/70' : n >= 1 ? 'bg-mint/40' : 'bg-white');

// GitHub-style calendar: columns are weeks (Sun-Sat), ending with the current week
export default function Heatmap({ dayCounts, today }) {
  const scroller = useRef(null);

  // On narrow screens start at the right edge so the newest weeks are visible
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, []);

  const end = toDate(today);
  const start = new Date(end.getTime() - (WEEKS * 7 - 1) * DAY);
  start.setTime(start.getTime() - start.getUTCDay() * DAY); // back up to a Sunday

  const weeks = [];
  for (let d = new Date(start); d <= end; ) {
    const week = [];
    for (let i = 0; i < 7; i++, d = new Date(d.getTime() + DAY)) week.push(d > end ? null : toStr(d));
    weeks.push(week);
  }

  return (
    <div>
      <div ref={scroller} className="overflow-x-auto pb-2">
        <div className="inline-flex gap-1" role="img" aria-label={`Solved puzzles on ${Object.keys(dayCounts).length} days`}>
          {weeks.map((week, w) => (
            <div key={w} className="flex flex-col gap-1">
              {week.map((date, i) =>
                date ? (
                  <div
                    key={date}
                    title={`${date}: ${dayCounts[date] || 0} levels solved`}
                    className={`h-4 w-4 border-2 border-ink ${level(dayCounts[date] || 0)} ${date === today ? 'ring-2 ring-sky ring-offset-1' : ''}`}
                  />
                ) : (
                  <div key={`e${i}`} className="h-4 w-4" />
                )
              )}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 flex items-center gap-1 text-xs font-bold">
        Fewer
        {[0, 1, 3, 5].map((n) => <span key={n} className={`h-3 w-3 border-2 border-ink ${level(n)}`} />)}
        More levels solved
      </p>
    </div>
  );
}
