"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "en" | "id";

const LANG_KEY = "nihao-lang";

const dict = {
  en: {
    nav: {
      home: "Home",
      dictionary: "Dictionary",
      learn: "Learn",
      practice: "Practice",
      pronunciation: "Pronunciation",
      profile: "Profile",
      logout: "Log out",
      loggingOut: "Logging out...",
      guest: "Guest",
    },
    common: {
      loading: "Loading...",
      back: "Back",
      next: "Next →",
      previous: "← Previous",
      cancel: "Cancel",
      save: "Save",
      saving: "Saving...",
      close: "Close",
      allLevels: "← All levels",
      words: "words",
      lesson: "Lesson",
      question: "Question",
      score: "Score",
      of: "of",
    },
    home: {
      heroTitle: "Nihao — Learn Mandarin",
      heroDesc:
        "Learn Mandarin from zero to fluent: 4,991 HSK 1–6 words, a full dictionary with audio, flashcards, practice questions, and pronunciation training — all in English and Indonesian.",
      continueLearning: "▶ Continue learning — HSK {level}, Lesson {lesson}",
      startLearning: "▶ Start learning — HSK 1, Lesson 1",
      openDictionary: "Open Dictionary",
      progressSummary: "Your progress summary",
      loadingProgress: "Loading progress…",
      wordsMemorized: "words marked as learned",
      ofWords: "of {total} words",
      lessonsDone: "lessons completed",
      bestPracticeScore: "best practice score",
      pronunciationSessions: "pronunciation sessions",
      chooseLevel: "Choose your HSK level",
      startLearningLink: "Start learning →",
      target: "Target:",
      cumulative: "Cumulative: {total} words · {n} lessons",
      aboutHsk: "About HSK 3.0",
      aboutHskText:
        "The newest HSK standard has 9 levels (not 6); levels 7–9 are tested in one combined exam, and the first exam under the new standard was held on 13 December 2026. This space uses the HSK 1–6 list used by most learning apps — about 96% of its words are still used in the new syllabus.",
    },
    login: {
      desc: "Learn Mandarin HSK 1–6 — 4,991 words, dictionary, flashcards, practice questions, and pronunciation training. Sign in with Google to save your learning progress.",
      signInGoogle: "Sign in with Google",
      continueGuest: "Continue as Guest",
      enteringGuest: "Entering as Guest…",
      guestFailed: "Couldn't start Guest mode — please tap again.",
      syncedNote: "Your progress is saved to your account and synced across all your devices.",
      guestNote:
        "Guest progress is saved only on this device (in this browser). It is not stored on the server and will be lost if you switch devices or clear browser data.",
      guestInvite:
        "Sign in with Google any time to keep your progress permanently and sync it across devices.",
      or: "or",
    },
    kamus: {
      title: "Dictionary 词典",
      desc: "Search hanzi, pinyin (no tones needed — e.g. “ni hao”), or Indonesian meaning. Tap 🔊 to listen, ☆ to mark as learned.",
      searchPlaceholder: "Search: hanzi, pinyin, or meaning… (e.g. ni hao, apple, 谢谢)",
      all: "All",
      wordsFound: "{n} words found · page {page} of {total}",
      noResults: "No matching words. Try another keyword.",
      listen: "Listen",
      listenSentence: "Listen to sentence",
      memorized: "★ Learned",
      markMemorized: "☆ Learned",
      markMemorizedAria: "Mark as learned",
      removeMemorizedAria: "Remove learned mark",
      illustrationAlt: "Illustration for {hanzi}",
      noIllustration: "No illustration for this word yet",
    },
    belajar: {
      indexTitle: "Study Modules 学习",
      indexDesc:
        "Pick a level, then work through the lessons one by one. Each lesson has 20 words as flashcards, ending with a short 5-question quiz.",
      lessons: "lessons →",
      openFlashcards: "Open flashcards →",
      allLevels: "← All levels",
      wordsCount: "{n} words · {first} … {last}",
      lessonTitle: "Lesson {n}",
      target: "Target: {t}",
    },
    lesson: {
      quizTitle: "Quick quiz — question {q} of {total}",
      whatMeans: "What does this word mean?",
      nextQuestion: "Next question →",
      viewScore: "See score",
      quizScore: "Quiz score: {score} / {total}",
      perfect: "Perfect! You have mastered every word in this lesson. 🎉",
      good: "Great! Review the flashcards for the words you missed.",
      retry: "No worries — repeat this lesson's flashcards, then try the quiz again.",
      repeatLesson: "Repeat lesson",
      backToLessons: "Back to lesson list",
      done: "✓ Done",
      tapCard: "Tap the card to see pinyin & meaning",
      markMemorized: "☆ Mark as learned",
      memorized: "★ Learned",
      previous: "← Previous",
      next: "Next →",
      finishLesson: "✓ Finish lesson",
      lessonDoneMsg: "Lesson complete! 🎉",
      lessonDoneDesc: "Test your memory with a short 5-question quiz from this lesson's words.",
      startQuiz: "Start 5-question quiz",
      wordOf: "Word {i} of {total}",
    },
    latihan: {
      indexTitle: "Practice 练习",
      indexDesc:
        "Pick a level, then pick a practice type. Each session has 10 questions and is scored right away. Your best score per level and practice type is saved.",
      chooseType: "Choose a practice type →",
      levelTitle: "HSK {level} Practice — choose a type",
      perSession: "Each session has 10 questions.",
      bestScore: "Best score: {s}/10",
      noBest: "Best score: not yet",
      repeatSession: "Repeat session",
      changeType: "Change practice type",
      finalScore: "Final score: {score} / {total}",
      perfect: "Perfect! 🎉",
      great: "Great! Almost perfect.",
      keepPracticing: "Keep practicing — repeat this session tomorrow.",
      bestScoreLine: "Best {mode} HSK {level} score: {s}/10",
      questionOf: "Question {q} of {total} · Score: {s}",
      listenAgain: "🔊 Play again",
      whatHeard: "Which word did you hear?",
      whatMeans: "What does this word mean?",
      whichPinyin: "Which pinyin is correct?",
      whichHanzi: "Which hanzi is correct?",
      correctAnswer: "Correct answer: {h} · {p} · {m}",
      viewScore: "See score",
      nextQuestion: "Next question →",
      loadingQuestions: "Loading questions…",
      modeArti: "Guess the Meaning",
      modeArtiDesc: "See the hanzi, pick its Indonesian meaning.",
      modePinyin: "Guess the Pinyin",
      modePinyinDesc: "See the hanzi, pick the correct pinyin.",
      modeDengar: "Listen",
      modeDengarDesc: "Listen to the sound, pick the correct hanzi.",
      modeHanzi: "Guess the Hanzi",
      modeHanziDesc: "See the meaning + pinyin, pick the correct hanzi.",
      listenPrompt: "🔊 Listen…",
    },
    pelafalan: {
      indexTitle: "Pronunciation Practice 发音",
      indexDesc:
        "Practice your pronunciation with a microphone, or pick a no-mic mode that trains listening and tones. Pick a level to start.",
      startPronunciation: "Start pronunciation →",
      levelTitle: "HSK {level} Pronunciation Practice 发音",
      whyTitle: "Why did the mic often fail in the old Space?",
      whyText1:
        "The old Mandarin Learning Space ran inside an iframe/WebView, so the browser often blocked microphone permission — it doesn't mean your headset is broken. On this Nihao website (a full page, HTTPS), the microphone should work in Chrome on laptop/phone as long as mic permission is granted. If it still fails, check the diagnostics panel below — and you can always practice with the no-mic modes.",
      whyText2:
        "Checking uses the browser's speech recognition (Chrome). It needs microphone permission and internet. A slightly off tone sometimes still passes — listen to the example and copy its tone.",
      diagTitle: "Microphone diagnostics",
      supportLabel: "SpeechRecognition support: ",
      checking: "checking…",
      supported: "✅ Supported by this browser",
      notSupported: "❌ Not supported — use Chrome on laptop/phone",
      permissionLabel: "Microphone permission: ",
      allowed: "✅ Allowed",
      denied: "❌ Denied / not yet allowed",
      checkPerm: "Check mic permission & devices",
      testLevel: "🎚 Test sound level (speak to see the meter)",
      stopTest: "⏹ Stop sound test",
      inputDevice: "Input device:",
      micN: "Microphone {n}",
      liveMeter: "Live sound meter: {n}% — normal speech should move the meter to 20–80%.",
      micModeTitle: "🎙️ Mic mode — say the word",
      micModeDesc:
        "10 random HSK {level} words. Say the word shown, then the system compares what it heard with the target word.",
      startMic: "Start mic session (10 words)",
      needChrome:
        "Pronunciation practice needs Chrome on laptop/phone (mic permission). Not available in this browser.",
      micScore: "Mic score: {s} / {total}",
      micPerfect: "Amazing! Your pronunciation is already very good. 🎉",
      micKeepGoing: "Keep practicing — listen to the example and copy its tone.",
      repeatMic: "Repeat mic session",
      finish: "Done",
      wordOf: "Word {i} of {total} · Score: {s}",
      listenExample: "🔊 Listen to example",
      speak: "🎙️ Speak",
      listening: "🎙️ Listening…",
      heard: "Heard: {h}",
      empty: "(empty)",
      correct: "Correct! ✓",
      notCorrect: "Not quite right — the correct word: {h} ({p})",
      viewScore: "See score",
      nextWord: "Next word →",
      tryAgain: "Try again",
      noMicTitle: "No-Mic Test",
      noMicDesc:
        "Honestly: without a microphone, your pronunciation can't be scored. This mode trains listening and tones — listen, then answer.",
      listenChoose: "👂 Listen & Choose",
      listenChooseDesc: "Hear the word, pick the correct pinyin. 10 questions.",
      guessTone: "🎵 Guess the Tone",
      guessToneDesc: "Hear the word, pick tone 1–4 of the first syllable. 10 questions.",
      typePinyin: "⌨️ Type the Pinyin",
      typePinyinDesc: "Hear the word, type the pinyin without tones. 10 questions.",
      repeat: "Repeat",
      chooseOther: "Choose another mode",
      playWord: "🔊 Play the word sound",
      whichPinyinHeard: "Which pinyin did you hear?",
      whichTone:
        "Which tone is the first syllable of this word? (1: flat, 2: rising, 3: dipping, 4: falling)",
      typePrompt: "Type the pinyin without tone marks (e.g. “ni hao”). Meaning: {m}",
      typePlaceholder: "Type pinyin…",
      answer: "Answer",
      correctAnswerIs: "Correct answer: {h} · {p} · {m}",
      toneN: " · tone {n}",
      toneLabel: "Tone {n}",
      questionOf: "Question {q} of {total} · Score: {s}",
      scoreOutOf: "Score: {s} / {total}",
      micDenied: "Microphone permission denied — allow the mic in your browser settings, then try again.",
      micNotFound: "No microphone was found on this device.",
      micNotSupported: "This browser does not support microphone access.",
      micCantAccess: "Can't access the microphone.",
      micDeniedShort: "Microphone permission denied — allow the mic in your browser settings.",
      micCantOpen: "Can't open the microphone.",
      noSpeech: "No speech was heard — try speaking closer to the mic.",
      micBusy: "The microphone can't be used — check whether another app is using the mic.",
      recogFailed: "Speech recognition failed ({e}). Try again.",
      recogCantStart: "Can't start speech recognition. Try again.",
      needChromeMic: "Pronunciation practice needs Chrome on laptop/phone (mic permission). Not available in this browser.",
    },
    profil: {
      title: "Profile 👤",
      displayNameLabel: "Display name (only in Nihao)",
      displayNamePlaceholder: "Your name in Nihao",
      saveName: "Save name",
      saving: "Saving…",
      savedMsg: "Display name saved. This only changes Nihao, not your Google account.",
      photoLabel: "Profile photo (only in Nihao, doesn't change your Google photo)",
      photoTooBig: "Photo size max 5 MB.",
      photoPickImage: "Choose an image file (JPG/PNG).",
      uploading: "Uploading photo…",
      photoUpdated: "Profile photo updated. The old photo was removed from storage.",
      uploadFailed: "Failed to upload photo.",
      statsTitle: "Study statistics",
      wordsMemorized: "words learned of {total}",
      lessonsDone: "lessons completed",
      pronSessions: "pronunciation sessions",
      bestScore: "best practice score /10",
      recentPron: "Recent pronunciation history",
      syncedNote: "Progress is saved on the Nihao server and synced across all your devices.",
      resetTitle: "Reset progress",
      resetDesc:
        "Deletes all your learned words, completed lessons, scores, and pronunciation history from the server. This can't be undone.",
      resetBtn: "Reset progress…",
      confirmDelete: "Yes, delete all progress",
      signedInGoogle: "Signed in with Google",
      guestTitle: "Guest account",
      guestDesc:
        "You're learning as a guest. Your progress is saved only on this device (in this browser) — it is not stored on the server and will be lost if you switch devices or clear browser data.",
      guestNameLabel: "Guest name (only on this device)",
      guestSavedNote: "Guest name saved on this device only.",
      signInToSave: "Sign in with Google to save progress permanently",
      guestStatsNote: "Guest progress is stored only on this device.",
      guestResetDesc:
        "Deletes all your learned words, completed lessons, scores, and pronunciation history from this device. This can't be undone.",
      levelSummary: "HSK levels:",
    },
    mascot: {
      home: "Hi, {name}! Ready to learn Mandarin today? Tap “Start learning” to continue HSK 1, or open the Dictionary to look up a word. 你好！",
      kamus: "Hi, {name}! Type a hanzi, pinyin, or meaning in the search box — try “ni hao” or “谢谢”. Tap 🔊 to hear how it sounds!",
      belajar: "Hi, {name}! Tap a flashcard to flip it and see the pinyin and meaning. Finish the lesson, then take the 5-question quiz. 加油！",
      latihan: "Hi, {name}! Pick a practice type and answer 10 questions. Your best score is saved — can you beat it today?",
      pelafalan: "Hi, {name}! Say the word into the mic, or try a no-mic mode to train your ear and tones. Listen first, then copy the tone!",
      profil: "Hi, {name}! This is your profile and study stats. You can change your display name and photo here — only in Nihao, never on Google.",
      login: "Hi! I'm Hong, your Nihao guide. Sign in with Google to save progress, or tap “Continue as Guest” to try everything first!",
      default: "Hi, {name}! I'm Hong, your Nihao guide. Need help? Tap me any time!",
      close: "Close",
      name: "Hong",
    },
    loader: {
      loading: "Loading…",
    },
  },
  id: {
    nav: {
      home: "Beranda",
      dictionary: "Kamus",
      learn: "Belajar",
      practice: "Latihan",
      pronunciation: "Pelafalan",
      profile: "Profil",
      logout: "Keluar",
      loggingOut: "Keluar...",
      guest: "Tamu",
    },
    common: {
      loading: "Memuat...",
      back: "Kembali",
      next: "Berikutnya →",
      previous: "← Sebelumnya",
      cancel: "Batal",
      save: "Simpan",
      saving: "Menyimpan...",
      close: "Tutup",
      allLevels: "← Semua level",
      words: "kata",
      lesson: "Pelajaran",
      question: "Soal",
      score: "Skor",
      of: "dari",
    },
    home: {
      heroTitle: "Nihao — Belajar Bahasa Mandarin",
      heroDesc:
        "Belajar Mandarin dari nol sampai mahir: 4.991 kata HSK 1–6, kamus lengkap dengan suara, flashcard, latihan soal, dan latihan pelafalan — semua dalam Bahasa Inggris dan Bahasa Indonesia.",
      continueLearning: "▶ Lanjutkan belajar — HSK {level}, Pelajaran {lesson}",
      startLearning: "▶ Mulai belajar — HSK 1, Pelajaran 1",
      openDictionary: "Buka Kamus",
      progressSummary: "Ringkasan progresmu",
      loadingProgress: "Memuat progres…",
      wordsMemorized: "kata ditandai hafal",
      ofWords: "dari {total} kata",
      lessonsDone: "pelajaran selesai",
      bestPracticeScore: "skor latihan terbaik",
      pronunciationSessions: "sesi pelafalan",
      chooseLevel: "Pilih level HSK",
      startLearningLink: "Mulai belajar →",
      target: "Target:",
      cumulative: "Kumulatif: {total} kata · {n} pelajaran",
      aboutHsk: "Tentang HSK 3.0",
      aboutHskText:
        "Standar terbaru HSK punya 9 level (bukan 6); level 7–9 diujikan dalam satu ujian gabungan, dan ujian perdana standar baru digelar 13 Desember 2026. Ruang ini memakai daftar HSK 1–6 yang dipakai kebanyakan aplikasi belajar — sekitar 96% katanya tetap dipakai di silabus baru.",
    },
    login: {
      desc: "Belajar Bahasa Mandarin HSK 1–6 — 4.991 kata, kamus, flashcard, latihan soal, dan latihan pelafalan. Masuk dengan akun Google untuk menyimpan progres belajarmu.",
      signInGoogle: "Masuk dengan Google",
      continueGuest: "Lanjutkan sebagai Tamu",
      enteringGuest: "Masuk sebagai Tamu…",
      guestFailed: "Gagal masuk sebagai Tamu — ketuk lagi ya.",
      syncedNote: "Progres belajar disimpan di akunmu dan tersinkron di semua perangkat.",
      guestNote:
        "Progres tamu hanya tersimpan di perangkat ini (di browser ini). Progres tidak tersimpan di server dan akan hilang kalau ganti perangkat atau hapus data browser.",
      guestInvite:
        "Masuk dengan Google kapan saja agar progresmu tersimpan permanen dan tersinkron di semua perangkat.",
      or: "atau",
    },
    kamus: {
      title: "Kamus 词典",
      desc: "Cari hanzi, pinyin (tanpa nada juga ketemu — mis. “ni hao”), atau arti Bahasa Indonesia. Ketuk 🔊 untuk mendengarkan, ☆ untuk menandai hafal.",
      searchPlaceholder: "Cari: hanzi, pinyin, atau arti… (contoh: ni hao, apel, 谢谢)",
      all: "Semua",
      wordsFound: "{n} kata ditemukan · halaman {page} dari {total}",
      noResults: "Tidak ada kata yang cocok. Coba kata kunci lain.",
      listen: "Dengarkan",
      listenSentence: "Dengarkan kalimat",
      memorized: "★ Hafal",
      markMemorized: "☆ Hafal",
      markMemorizedAria: "Tandai hafal",
      removeMemorizedAria: "Hapus tanda hafal",
      illustrationAlt: "Ilustrasi {hanzi}",
      noIllustration: "Belum ada ilustrasi untuk kata ini",
    },
    belajar: {
      indexTitle: "Modul Belajar 学习",
      indexDesc:
        "Pilih level, lalu kerjakan pelajaran demi pelajaran. Tiap pelajaran berisi 20 kata dalam bentuk flashcard, diakhiri kuis singkat 5 soal.",
      lessons: "pelajaran →",
      openFlashcards: "Buka flashcard →",
      allLevels: "← Semua level",
      wordsCount: "{n} kata · {first} … {last}",
      lessonTitle: "Pelajaran {n}",
      target: "Target: {t}",
    },
    lesson: {
      quizTitle: "Kuis singkat — soal {q} dari {total}",
      whatMeans: "Apa arti kata ini?",
      nextQuestion: "Soal berikutnya →",
      viewScore: "Lihat skor",
      quizScore: "Skor kuis: {score} / {total}",
      perfect: "Sempurna! Semua kata di pelajaran ini sudah kamu kuasai. 🎉",
      good: "Bagus! Ulangi lagi flashcard untuk kata yang masih salah.",
      retry: "Tidak apa-apa — ulangi flashcard pelajaran ini lalu coba kuis lagi.",
      repeatLesson: "Ulangi pelajaran",
      backToLessons: "Kembali ke daftar pelajaran",
      done: "✓ Selesai",
      tapCard: "Ketuk kartu untuk melihat pinyin & arti",
      markMemorized: "☆ Tandai hafal",
      memorized: "★ Hafal",
      previous: "← Sebelumnya",
      next: "Berikutnya →",
      finishLesson: "✓ Selesaikan pelajaran",
      lessonDoneMsg: "Pelajaran selesai! 🎉",
      lessonDoneDesc: "Uji ingatanmu dengan kuis singkat 5 soal dari kata-kata pelajaran ini.",
      startQuiz: "Mulai kuis 5 soal",
      wordOf: "Kata ke-{i} dari {total}",
    },
    latihan: {
      indexTitle: "Latihan 练习",
      indexDesc:
        "Pilih level, lalu pilih jenis latihan. Tiap sesi berisi 10 soal dan dinilai langsung. Skor terbaikmu per level dan jenis latihan disimpan.",
      chooseType: "Pilih jenis latihan →",
      levelTitle: "Latihan HSK {level} — pilih jenis",
      perSession: "Tiap sesi berisi 10 soal.",
      bestScore: "Skor terbaik: {s}/10",
      noBest: "Skor terbaik: belum ada",
      repeatSession: "Ulangi sesi",
      changeType: "Ganti jenis latihan",
      finalScore: "Skor akhir: {score} / {total}",
      perfect: "Sempurna! 🎉",
      great: "Hebat! Sedikit lagi sempurna.",
      keepPracticing: "Terus berlatih — ulangi sesi ini besok ya.",
      bestScoreLine: "Skor terbaik {mode} HSK {level}: {s}/10",
      questionOf: "Soal {q} dari {total} · Skor: {s}",
      listenAgain: "🔊 Putar lagi",
      whatHeard: "Kata apa yang kamu dengar?",
      whatMeans: "Apa arti kata ini?",
      whichPinyin: "Pinyin mana yang benar?",
      whichHanzi: "Hanzi mana yang benar?",
      correctAnswer: "Jawaban benar: {h} · {p} · {m}",
      viewScore: "Lihat skor",
      nextQuestion: "Soal berikutnya →",
      loadingQuestions: "Memuat soal…",
      modeArti: "Tebak Arti",
      modeArtiDesc: "Lihat hanzi, pilih arti Bahasa Indonesianya.",
      modePinyin: "Tebak Pinyin",
      modePinyinDesc: "Lihat hanzi, pilih pinyin yang benar.",
      modeDengar: "Dengarkan",
      modeDengarDesc: "Dengarkan suaranya, pilih hanzi yang benar.",
      modeHanzi: "Tebak Hanzi",
      modeHanziDesc: "Lihat arti + pinyin, pilih hanzi yang benar.",
      listenPrompt: "🔊 Dengarkan…",
    },
    pelafalan: {
      indexTitle: "Latihan Pelafalan 发音",
      indexDesc:
        "Latih pengucapanmu dengan mikrofon, atau pilih mode tanpa mic yang melatih pendengaran dan nada. Pilih level untuk mulai.",
      startPronunciation: "Mulai pelafalan →",
      levelTitle: "Latihan Pelafalan HSK {level} 发音",
      whyTitle: "Kenapa mic di Space lama sering gagal?",
      whyText1:
        "Ruang Belajar Mandarin lama berjalan di dalam iframe/WebView, sehingga izin mikrofon sering diblokir oleh browser — bukan berarti headsetmu rusak. Di web Nihao ini (halaman penuh, HTTPS), mikrofon seharusnya jalan di Chrome laptop/HP asalkan izin mic diberikan. Kalau masih gagal, cek panel diagnostik di bawah — dan kamu tetap bisa berlatih lewat mode tanpa mic.",
      whyText2:
        "Pengecekan memakai pengenalan suara di browser (Chrome). Perlu izin mikrofon dan internet. Nada yang kurang tepat kadang tetap lolos — dengarkan contoh suaranya dan tirukan nadanya.",
      diagTitle: "Diagnostik mikrofon",
      supportLabel: "Dukungan SpeechRecognition: ",
      checking: "memeriksa…",
      supported: "✅ Didukung browser ini",
      notSupported: "❌ Tidak didukung — pakai Chrome di laptop/HP",
      permissionLabel: "Izin mikrofon: ",
      allowed: "✅ Diizinkan",
      denied: "❌ Ditolak / belum diizinkan",
      checkPerm: "Cek izin & perangkat mic",
      testLevel: "🎚 Tes level suara (bicara untuk melihat meter)",
      stopTest: "⏹ Berhenti tes suara",
      inputDevice: "Perangkat input:",
      micN: "Mikrofon {n}",
      liveMeter: "Meter suara live: {n}% — bicara normal sebaiknya menggerakkan meter ke 20–80%.",
      micModeTitle: "🎙️ Mode mic — ucapkan katanya",
      micModeDesc:
        "10 kata acak HSK {level}. Ucapkan kata yang tampil, lalu sistem membandingkan hasil dengar dengan kata target.",
      startMic: "Mulai sesi mic (10 kata)",
      needChrome:
        "Latihan pelafalan butuh Chrome di laptop/HP (izin mic). Di browser ini tidak tersedia.",
      micScore: "Skor mic: {s} / {total}",
      micPerfect: "Luar biasa! Pelafalanmu sudah sangat bagus. 🎉",
      micKeepGoing: "Terus berlatih — dengarkan contoh dan tirukan nadanya.",
      repeatMic: "Ulangi sesi mic",
      finish: "Selesai",
      wordOf: "Kata {i} dari {total} · Skor: {s}",
      listenExample: "🔊 Dengarkan contoh",
      speak: "🎙️ Bicara",
      listening: "🎙️ Mendengarkan…",
      heard: "Yang terdengar: {h}",
      empty: "(kosong)",
      correct: "Benar! ✓",
      notCorrect: "Belum tepat — yang benar: {h} ({p})",
      viewScore: "Lihat skor",
      nextWord: "Kata berikutnya →",
      tryAgain: "Coba lagi",
      noMicTitle: "Tes Tanpa Mic",
      noMicDesc:
        "Jujur saja: tanpa mikrofon, pelafalanmu tidak bisa dinilai. Mode ini melatih pendengaran dan nada — dengarkan, lalu jawab.",
      listenChoose: "👂 Dengarkan & Pilih",
      listenChooseDesc: "Dengar kata, pilih pinyin yang benar. 10 soal.",
      guessTone: "🎵 Tebak Nada",
      guessToneDesc: "Dengar kata, pilih nada 1–4 dari suku kata pertama. 10 soal.",
      typePinyin: "⌨️ Ketik Pinyin",
      typePinyinDesc: "Dengar kata, ketik pinyin tanpa nada. 10 soal.",
      repeat: "Ulangi",
      chooseOther: "Pilih mode lain",
      playWord: "🔊 Putar suara kata",
      whichPinyinHeard: "Pinyin mana yang kamu dengar?",
      whichTone:
        "Nada berapa suku kata pertama kata ini? (1: datar, 2: naik, 3: turun-naik, 4: turun)",
      typePrompt: "Ketik pinyin tanpa tanda nada (contoh: “ni hao”). Arti: {m}",
      typePlaceholder: "Ketik pinyin…",
      answer: "Jawab",
      correctAnswerIs: "Jawaban benar: {h} · {p} · {m}",
      toneN: " · nada {n}",
      toneLabel: "Nada {n}",
      questionOf: "Soal {q} dari {total} · Skor: {s}",
      scoreOutOf: "Skor: {s} / {total}",
      micDenied: "Izin mikrofon ditolak — izinkan mic di pengaturan browser, lalu coba lagi.",
      micNotFound: "Tidak ada mikrofon yang ditemukan di perangkat ini.",
      micNotSupported: "Browser ini tidak mendukung akses mikrofon.",
      micCantAccess: "Tidak bisa mengakses mikrofon.",
      micDeniedShort: "Izin mikrofon ditolak — izinkan mic di pengaturan browser.",
      micCantOpen: "Tidak bisa membuka mikrofon.",
      noSpeech: "Tidak ada suara yang terdengar — coba bicara lebih dekat ke mic.",
      micBusy: "Mikrofon tidak bisa dipakai — periksa apakah mic sedang dipakai aplikasi lain.",
      recogFailed: "Pengenalan suara gagal ({e}). Coba lagi.",
      recogCantStart: "Tidak bisa memulai pengenalan suara. Coba lagi.",
      needChromeMic: "Latihan pelafalan butuh Chrome di laptop/HP (izin mic). Di browser ini tidak tersedia.",
    },
    profil: {
      title: "Profil 👤",
      displayNameLabel: "Nama tampilan (hanya di Nihao)",
      displayNamePlaceholder: "Namamu di Nihao",
      saveName: "Simpan nama",
      saving: "Menyimpan…",
      savedMsg: "Nama tampilan disimpan. Perubahan ini hanya di Nihao, tidak mengubah akun Google-mu.",
      photoLabel: "Foto profil (hanya di Nihao, tidak mengubah foto Google)",
      photoTooBig: "Ukuran foto maksimal 5 MB.",
      photoPickImage: "Pilih file gambar (JPG/PNG).",
      uploading: "Mengunggah foto…",
      photoUpdated: "Foto profil diperbarui. Foto lama dihapus dari penyimpanan.",
      uploadFailed: "Gagal mengunggah foto.",
      statsTitle: "Statistik belajar",
      wordsMemorized: "kata hafal dari {total}",
      lessonsDone: "pelajaran selesai",
      pronSessions: "sesi pelafalan",
      bestScore: "skor latihan terbaik /10",
      recentPron: "Riwayat pelafalan terakhir",
      syncedNote: "Progres tersimpan di server Nihao dan tersinkron di semua perangkatmu.",
      resetTitle: "Reset progres",
      resetDesc:
        "Menghapus semua kata hafal, pelajaran selesai, skor, dan riwayat pelafalanmu dari server. Tindakan ini tidak bisa dibatalkan.",
      resetBtn: "Reset progres…",
      confirmDelete: "Ya, hapus semua progres",
      signedInGoogle: "Masuk dengan Google",
      guestTitle: "Akun tamu",
      guestDesc:
        "Kamu belajar sebagai tamu. Progresmu hanya tersimpan di perangkat ini (di browser ini) — tidak tersimpan di server dan akan hilang kalau ganti perangkat atau hapus data browser.",
      guestNameLabel: "Nama tamu (hanya di perangkat ini)",
      guestSavedNote: "Nama tamu disimpan di perangkat ini saja.",
      signInToSave: "Masuk dengan Google agar progres tersimpan permanen",
      guestStatsNote: "Progres tamu hanya tersimpan di perangkat ini.",
      guestResetDesc:
        "Menghapus semua kata hafal, pelajaran selesai, skor, dan riwayat pelafalanmu dari perangkat ini. Tindakan ini tidak bisa dibatalkan.",
      levelSummary: "Level HSK:",
    },
    mascot: {
      home: "Hai, {name}! Siap belajar Mandarin hari ini? Ketuk “Mulai belajar” untuk lanjut HSK 1, atau buka Kamus untuk mencari kata. 你好！",
      kamus: "Hai, {name}! Ketik hanzi, pinyin, atau arti di kotak pencarian — coba “ni hao” atau “谢谢”. Ketuk 🔊 untuk mendengar bunyinya!",
      belajar: "Hai, {name}! Ketuk flashcard untuk membaliknya dan melihat pinyin serta artinya. Selesaikan pelajaran, lalu ikuti kuis 5 soal. 加油！",
      latihan: "Hai, {name}! Pilih jenis latihan dan jawab 10 soal. Skor terbaikmu tersimpan — bisa kalahkan skor hari ini?",
      pelafalan: "Hai, {name}! Ucapkan katanya ke mic, atau coba mode tanpa mic untuk melatih telinga dan nada. Dengarkan dulu, lalu tirukan nadanya!",
      profil: "Hai, {name}! Ini profil dan statistik belajarmu. Kamu bisa ganti nama tampilan dan foto di sini — hanya di Nihao, tidak pernah di Google.",
      login: "Hai! Aku Hong, pemandu Nihao. Masuk dengan Google untuk menyimpan progres, atau ketuk “Lanjutkan sebagai Tamu” untuk mencoba semuanya dulu!",
      default: "Hai, {name}! Aku Hong, pemandu Nihao. Butuh bantuan? Ketuk aku kapan saja!",
      close: "Tutup",
      name: "Hong",
    },
    loader: {
      loading: "Memuat…",
    },
  },
};

/** Bentuk kamus: EN dan ID berbagi struktur yang sama (string biasa). */
export type Dict = (typeof dict)["en"];

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Dict;
}

const Ctx = createContext<LangCtx | null>(null);

function readStoredLang(): Lang {
  if (typeof window === "undefined") return "en";
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("lang");
    if (q === "en" || q === "id") return q;
    const stored = window.localStorage.getItem(LANG_KEY);
    if (stored === "en" || stored === "id") return stored;
    const m = document.cookie.match(/(?:^|; )nihao-lang=(en|id)(?:;|$)/);
    if (m) return m[1] as Lang;
  } catch {
    // abaikan
  }
  return "en";
}

export function LanguageProvider({
  children,
  initialLang = "en",
}: {
  children: ReactNode;
  initialLang?: Lang;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  // Sinkronisasi bahasa tersimpan (?lang= / localStorage / cookie) sekali setelah mount.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLangState(readStoredLang());
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem(LANG_KEY, l);
      document.cookie = `nihao-lang=${l}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = l;
    } catch {
      // abaikan
    }
  }, []);

  const value = useMemo<LangCtx>(
    () => ({ lang, setLang, t: dict[lang] }),
    [lang, setLang],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLang harus dipakai di dalam LanguageProvider");
  return ctx;
}

/** Ganti placeholder {key} di string kamus. */
export function fmt(
  template: string,
  vars: Record<string, string | number>,
): string {
  let out = template;
  for (const [k, v] of Object.entries(vars)) {
    out = out.split(`{${k}}`).join(String(v));
  }
  return out;
}

export function LanguageSwitch({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div
      className={`inline-flex items-center rounded-full bg-stone-100 p-0.5 ring-1 ring-stone-200 ${compact ? "text-xs" : "text-sm"}`}
      role="group"
      aria-label="Language / Bahasa"
    >
      {(["en", "id"] as Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded-full px-3 py-1 font-semibold uppercase ${lang === l ? "bg-red-700 text-white shadow-sm" : "text-stone-600 hover:text-red-700"}`}
        >
          {l === "en" ? "EN" : "ID"}
        </button>
      ))}
    </div>
  );
}
