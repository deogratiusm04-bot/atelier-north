import { useEffect, useState } from 'react';
import { Check, Ruler, X } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { recommendSize, useStudio, type FitPreference } from '../context/StudioContext';

type FitFinderProps = { onClose: () => void };

const preferences: { value: FitPreference; label: string; note: string }[] = [
  { value: 'close', label: 'Close', note: 'Skims the body' },
  { value: 'true', label: 'True to size', note: 'As designed' },
  { value: 'relaxed', label: 'Relaxed', note: 'Room to layer' },
];

export function FitFinder({ onClose }: FitFinderProps) {
  const { fitProfile, setFitProfile } = useStudio();
  const [heightCm, setHeight] = useState(fitProfile?.heightCm ?? 172);
  const [chestCm, setChest] = useState(fitProfile?.chestCm ?? 94);
  const [preference, setPreference] = useState<FitPreference>(fitProfile?.preference ?? 'true');
  const [saved, setSaved] = useState(false);

  useEscapeKey(onClose);
  useEffect(() => {
    document.body.classList.add('overlay-open');
    return () => document.body.classList.remove('overlay-open');
  }, []);

  const size = recommendSize({ heightCm, chestCm, preference }, ['XS', 'S', 'M', 'L', 'XL']);

  return (
    <div className="overlay-backdrop modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="fit-finder" role="dialog" aria-modal="true" aria-labelledby="fit-title">
        <button className="modal-close icon-button" onClick={onClose} aria-label="Close fit finder"><X size={20} /></button>
        <span className="eyebrow"><Ruler size={12} /> The Atelier fit</span>
        <h2 id="fit-title">Find your <em>size.</em></h2>
        <p className="fit-intro">Two measurements and a preference. We’ll remember them and mark your size on every piece.</p>

        <label className="fit-range">
          <span>Height <strong>{heightCm} cm</strong></span>
          <input type="range" min={150} max={200} value={heightCm} onChange={(event) => { setHeight(Number(event.target.value)); setSaved(false); }} />
        </label>
        <label className="fit-range">
          <span>Chest <strong>{chestCm} cm</strong></span>
          <input type="range" min={76} max={124} value={chestCm} onChange={(event) => { setChest(Number(event.target.value)); setSaved(false); }} />
        </label>

        <fieldset className="fit-preference">
          <legend>How do you like things to fit?</legend>
          {preferences.map((option) => (
            <label key={option.value} className={preference === option.value ? 'selected' : ''}>
              <input type="radio" name="fit-preference" value={option.value} checked={preference === option.value} onChange={() => { setPreference(option.value); setSaved(false); }} />
              <strong>{option.label}</strong>
              <span>{option.note}</span>
            </label>
          ))}
        </fieldset>

        <div className="fit-result" aria-live="polite">
          <span>Your Atelier size</span>
          <strong>{size ?? '—'}</strong>
        </div>

        <div className="fit-actions">
          <button className="button button-dark" onClick={() => { setFitProfile({ heightCm, chestCm, preference }); setSaved(true); }}>
            {saved ? <>Saved <Check size={15} /></> : 'Save my fit'}
          </button>
          {fitProfile && <button className="text-link" onClick={() => { setFitProfile(null); setSaved(false); }}>Forget my measurements</button>}
        </div>
        <p className="fit-privacy">Stored only in this browser.</p>
      </section>
    </div>
  );
}
