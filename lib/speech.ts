/** Web Speech API — TTS Mandarin zh-CN, kecepatan 0.75. */

import { dictFor, type Lang } from "@/lib/i18n";

let zhVoice: SpeechSynthesisVoice | null = null;
let voiceChecked = false;

/**
 * Catatan suara Mandarin perangkat, atau null kalau semuanya beres.
 * Dead code saat ini (tidak ada pemanggil) — tapi pesannya sekarang
 * mengikuti bahasa aktif lewat i18n, bukan hardcode Indonesia, supaya
 * tidak jadi teks bocor kalau suatu hari dipakai lagi.
 */
export function getZhVoiceNote(lang: Lang = "id"): string | null {
  const t = dictFor(lang).speech;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return t.noVoiceSupport;
  }
  if (!voiceChecked) {
    voiceChecked = true;
    const voices = window.speechSynthesis.getVoices();
    zhVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith("zh-cn")) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("zh")) ??
      null;
  }
  if (!zhVoice) {
    return t.noZhVoice;
  }
  return null;
}

export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  u.rate = 0.75;
  const voices = synth.getVoices();
  const v =
    voices.find((x) => x.lang.toLowerCase().startsWith("zh-cn")) ??
    voices.find((x) => x.lang.toLowerCase().startsWith("zh"));
  if (v) u.voice = v;
  synth.speak(u);
}
