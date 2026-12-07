import { useState } from 'react';
import { buildShareText, copyToClipboard } from '../utils/games.js';

export default function ShareButton({ puzzle, state, streak }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const ok = await copyToClipboard(buildShareText({ puzzle, state, streak }));
    setCopied(ok);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button className="nb-btn bg-sky" onClick={share}>
      {copied ? '✅ Copied!' : '📋 Share result'}
    </button>
  );
}
