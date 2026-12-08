import { useEffect, useState } from "react";

// The clock the waiting times count from, moved on every `everyMs`.
export function useNow(everyMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
  return now;
}

const SOUND_KEY = "dw.admin.sound";

// Whether a high-urgency request rings, remembered on this device. On unless
// turned off: a missed cry for help costs more than a noise.
export function useSoundSetting(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(SOUND_KEY) !== "off";
    } catch {
      return true;
    }
  });
  const set = (next: boolean) => {
    setOn(next);
    try {
      localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {
      // Private mode: the setting lasts for this visit only.
    }
  };
  return [on, set];
}

// Two short high tones. The browser may refuse until the page was clicked
// once; then it stays silent, and the toast still shows.
export function beep(): void {
  try {
    const audio = new AudioContext();
    for (const start of [0, 0.22]) {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, audio.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.2, audio.currentTime + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + start + 0.16);
      tone.connect(gain).connect(audio.destination);
      tone.start(audio.currentTime + start);
      tone.stop(audio.currentTime + start + 0.18);
    }
    window.setTimeout(() => void audio.close(), 600);
  } catch {
    // No Web Audio here.
  }
}
