/** Web Speech API — TTS Mandarin zh-CN, kecepatan 0.75. */

let zhVoice: SpeechSynthesisVoice | null = null;
let voiceChecked = false;

export function getZhVoiceNote(): string | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return "Perangkat ini tidak mendukung suara (speechSynthesis).";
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
    return "Suara Mandarin tidak ditemukan di perangkat ini — coba Chrome di laptop/HP.";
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
