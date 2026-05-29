import type { LipCue } from "./types.js";

const VOWELISH = /[aeiouAEIOU啊呀哈啦吗呢么哦喔噢额诶唉爱安昂恩嗯一衣以已意因英应呜无五我窝喂为微]/;

export function createLipCue(text: string): LipCue {
  const compact = text.replace(/\s+/g, "");
  const units = Array.from(compact).slice(0, 180);
  const cues: LipCue["cues"] = [];
  const stepMs = 76;

  units.forEach((char, index) => {
    const punctuation = /[，。！？、,.!?;；:：]/.test(char);
    const base = punctuation ? 0.02 : VOWELISH.test(char) ? 0.3 : 0.17;
    const wave = punctuation ? 0 : Math.sin(index * 1.73) * 0.045;
    cues.push({
      t: index * stepMs,
      openness: Math.max(0.02, Math.min(0.38, base + wave))
    });
  });

  if (cues.length === 0) {
    cues.push({ t: 0, openness: 0.04 });
  }

  return {
    durationMs: Math.max(900, cues.length * stepMs + 420),
    cues
  };
}
