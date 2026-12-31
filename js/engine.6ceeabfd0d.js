window.DSA = (function() {
  "use strict";
  var localStorage = { getItem: function() {
    return null;
  }, setItem: function() {
  }, removeItem: function() {
  } };
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const rint = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (a) => a[rint(0, a.length - 1)];
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rint(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const PLANS = {
    pilot: true,
    pilotEnd: "2027-02-07",
    enforced: false,
    tiers: {
      free: {
        name: "League Free",
        price: 0,
        dailyMinutes: 10,
        blurb: "Ten focused minutes of full training every day. All six grades, streaks, the daily chest, the Game Reward. Free forever."
      },
      pro: {
        name: "League Pro",
        priceMonthly: 8.99,
        priceYearly: 79,
        blurb: "Unlimited daily training, mock test day mode, deep progress reports, every student profile unlocked."
      },
      advanced: {
        name: "League Advanced",
        priceMonthly: 12.99,
        priceYearly: 109,
        blurb: "Everything in Pro, plus printable practice packs, weekly coaching plans, and early access to new worlds and seasons."
      },
      enterprise: {
        name: "League Enterprise",
        perStudentYearly: 3.5,
        minimumYearly: 299,
        blurb: "Schools, districts, cities and counties. Licensed by organization email domain: every student with that address is in."
      }
    }
  };
  function planMinutesToday() {
    if (PLANS.pilot || !PLANS.enforced) return Infinity;
    return PLANS.tiers.free.dailyMinutes;
  }
  const todayStr = () => {
    const d = /* @__PURE__ */ new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const artA = (w) => (/^[aeiou]/i.test(String(w)) ? "an " : "a ") + w;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function choicesFrom(correct, wrongs, opt) {
    const set = [String(correct)];
    for (const w of wrongs) {
      const s = String(w);
      if (!set.includes(s)) set.push(s);
    }
    const n = opt && opt.n || 4;
    return shuffle(set.slice(0, n)).map((l) => ({ label: l, correct: l === String(correct) }));
  }
  function numChoices(correct, wrongsPref, min, max) {
    const lo = min == null ? 0 : min, hi = max == null ? Math.max(correct * 2, correct + 20) : max;
    const pref = (wrongsPref || []).filter((w) => typeof w === "number" && isFinite(w) && w !== correct && w >= lo && w <= hi);
    const uniq = (a) => [...new Set(a)];
    const below = uniq(pref.filter((w) => w < correct));
    const above = uniq(pref.filter((w) => w > correct));
    const steps = [1, 2, 3, 5, 10, 20, 4, 9, 11, 100, 50, 25];
    const grow = (arr, dir) => {
      let guard2 = 0;
      while (arr.length < 3 && guard2++ < 400) {
        const v = correct + dir * pick(steps) * (rint(1, 4) === 4 ? rint(2, 3) : 1);
        if (v >= lo && v <= hi && v !== correct && arr.indexOf(v) < 0) arr.push(v);
      }
      return arr;
    };
    grow(below, -1);
    grow(above, 1);
    const minR = Math.max(0, 3 - above.length), maxR = Math.min(3, below.length);
    const r = maxR >= minR ? rint(minR, maxR) : 0;
    const set = [correct].concat(below.slice(0, r), above.slice(0, 3 - r));
    let guard = 0;
    while (set.length < 4 && guard++ < 300) {
      const v = rint(Math.max(lo, 0), hi);
      if (set.indexOf(v) < 0) set.push(v);
    }
    return shuffle(set.slice(0, 4)).map((n) => ({ label: String(n), correct: n === correct }));
  }
  function balancedChoices(correct, pool, n) {
    const key = String(correct);
    const want = (n || 4) - 1;
    const cands = [...new Set((pool || []).map(String))].filter((s) => s && s !== key);
    const kl = key.replace(/<[^>]*>/g, "").length;
    const len = (s) => s.replace(/<[^>]*>/g, "").length;
    const shorter = shuffle(cands.filter((s) => len(s) < kl));
    const longer = shuffle(cands.filter((s) => len(s) > kl));
    const level = shuffle(cands.filter((s) => len(s) === kl));
    const out = [];
    if (shorter.length) out.push(shorter.shift());
    if (longer.length) out.push(longer.shift());
    const rest = shuffle(level.concat(shorter, longer));
    while (out.length < want && rest.length) out.push(rest.shift());
    return choicesFrom(key, out, { n: n || 4 });
  }
  const RANKS = [[0, "Rookie"], [150, "Sidekick"], [400, "Hero"], [800, "Super Hero"], [1400, "Mega Hero"], [2200, "Legend"]];
  const ROOT_KEY = "drSamAcademy";
  function freshState() {
    return {
      player: "",
      grade: null,
      avatar: "webz",
      unlockedAv: ["webz", "dash"],
      coins: 0,
      xp: 0,
      bestStreak: 0,
      stars: {},
      badges: {},
      crowns: {},
      levels: {},
      perWorld: {},
      perDomain: {},
      cards: {},
      muted: false,
      tab: "math",
      lastPlay: "",
      streakDays: 0,
      shieldWeek: "",
      daily: { date: "", goals: [], done: [], chest: false, missions: 0 },
      playLog: {},
      seen: [],
      seenDay: { date: "", keys: [] },
      history: {},
      ladder: {}
    };
  }
  let ROOT = { profiles: {}, current: "" };
  let S = freshState();
  function save() {
    try {
      const disk = JSON.parse(localStorage.getItem(ROOT_KEY) || "null");
      if (disk && disk.profiles) {
        Object.keys(disk.profiles).forEach((k) => {
          if (!(k in ROOT.profiles)) ROOT.profiles[k] = disk.profiles[k];
        });
      }
    } catch (e) {
    }
    if (S.player) {
      ROOT.profiles[S.player] = S;
      ROOT.current = S.player;
    }
    try {
      localStorage.setItem(ROOT_KEY, JSON.stringify(ROOT));
    } catch (e) {
    }
    persistNative();
  }
  function load() {
    try {
      const r = JSON.parse(localStorage.getItem(ROOT_KEY) || "null");
      if (r && r.profiles) {
        ROOT = r;
      }
    } catch (e) {
    }
    if (!Object.keys(ROOT.profiles).length) {
      try {
        const old = JSON.parse(localStorage.getItem("heroAcademy_v2") || "null");
        if (old && old.levels) {
          const nm = old.player || "Hero";
          old.player = nm;
          ROOT.profiles[nm] = old;
          ROOT.current = nm;
        }
      } catch (e) {
      }
    }
    const cur = ROOT.current && ROOT.profiles[ROOT.current];
    if (cur) S = Object.assign(freshState(), cur);
    if (!S.history) S.history = {};
    if (S.player && !S.gradeV) {
      Object.keys(S.levels || {}).forEach((k) => {
        S.levels[k] = Math.max(1, (S.levels[k] || 1) - 1);
      });
      S.gradeV = 2;
      save();
    }
  }
  function logHistory(correct, level) {
    const d = todayStr();
    if (!S.history) S.history = {};
    if (!S.history[d]) S.history[d] = { a: 0, r: 0, min: 0, ls: 0 };
    S.history[d].a++;
    if (correct) S.history[d].r++;
    S.history[d].ls = (S.history[d].ls || 0) + (level || 1);
  }
  function rankInfo() {
    let i = 0;
    for (let k = 0; k < RANKS.length; k++) if (S.xp >= RANKS[k][0]) i = k;
    const cur = RANKS[i], next = RANKS[i + 1];
    return { name: cur[1], idx: i, pct: next ? Math.min(100, Math.round((S.xp - cur[0]) / (next[0] - cur[0]) * 100)) : 100, next };
  }
  let AC = null;
  function ac() {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
      }
    }
    return AC;
  }
  function tone(freq, t0, dur, type, vol) {
    const c = ac();
    if (!c || S.muted) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, c.currentTime + t0);
    g.gain.linearRampToValueAtTime(vol || 0.18, c.currentTime + t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(1e-4, c.currentTime + t0 + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(c.currentTime + t0);
    o.stop(c.currentTime + t0 + dur + 0.05);
  }
  const sfx = {
    tap() {
      tone(660, 0, 0.06, "sine", 0.08);
    },
    correct() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.16, "sine", 0.16));
    },
    wrong() {
      tone(196, 0, 0.25, "sine", 0.12);
    },
    star(i) {
      tone(784 + i * 130, 0, 0.2, "sine", 0.16);
    },
    fanfare() {
      [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.18, "triangle", 0.15));
    },
    chest() {
      [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.12, "triangle", 0.14));
    },
    hit() {
      tone(220, 0, 0.1, "square", 0.1);
      tone(110, 0.02, 0.15, "sine", 0.12);
    },
    levelup() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.15, "sine", 0.15));
    }
  };
  let voice = null, speakSeq = 0, resumeTimer = null;
  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    const vs = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.startsWith("en"));
    if (typeof S !== "undefined" && S && S.voiceName) {
      const chosen = vs.find((v) => v.name === S.voiceName);
      if (chosen) {
        voice = chosen;
        return;
      }
    }
    const tiers = [
      (v) => /Natural|Neural|Premium|Enhanced/i.test(v.name) && !/Online/i.test(v.name),
      (v) => /Samantha|Aria|Jenny|Allison|Ava|Karen|Moira|Tessa/i.test(v.name) && v.localService !== false,
      (v) => /Google US English/i.test(v.name),
      (v) => /Natural|Neural/i.test(v.name),
      (v) => /Zira|female/i.test(v.name)
    ];
    for (const t of tiers) {
      const hit = vs.find(t);
      if (hit) {
        voice = hit;
        return;
      }
    }
    voice = vs[0] || null;
  }
  function speechRate() {
    return typeof S !== "undefined" && S && S.rate ? S.rate : 0.92;
  }
  if ("speechSynthesis" in window) {
    pickVoice();
    speechSynthesis.onvoiceschanged = pickVoice;
  }
  function cleanSpoken(t) {
    let x = String(t).replace(/<[^>]*>/g, " ").replace(/_{1,}/g, " blank ").replace(/[−–—]/g, " minus ").replace(/\+/g, " plus ").replace(/=/g, " equals ").replace(/¢/g, " cents").replace(/>/g, " is greater than ").replace(/</g, " is less than ").replace(/·/g, " ").replace(/×/g, " times ").replace(/÷/g, " divided by ").replace(/\b(\d+)\s*R(\d+)\b/g, "$1 remainder $2").replace(/\bDr\b\.?/g, "Doctor").replace(/&/g, " and ").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\.\.\./g, ". ");
    try {
      x = x.replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{2BFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{20E3}]/gu, " ");
    } catch (e) {
    }
    return x.replace(/\s+/g, " ").trim();
  }
  const CAP = window.Capacitor && window.Capacitor.Plugins || null;
  const NativeTTS = CAP && CAP.TextToSpeech ? CAP.TextToSpeech : null;
  const NativePrefs = CAP && CAP.Preferences ? CAP.Preferences : null;
  let nativeSpeaking = 0;
  function bridgeSpeaking() {
    return nativeSpeaking > 0;
  }
  async function nativeSay(parts, my) {
    try {
      await NativeTTS.stop();
    } catch (e) {
    }
    for (const p of parts) {
      if (my !== speakSeq) return;
      nativeSpeaking++;
      try {
        await NativeTTS.speak({ text: p, lang: "en-US", rate: 0.88, pitch: 1, volume: 1, category: "playback" });
      } catch (e) {
      } finally {
        nativeSpeaking = Math.max(0, nativeSpeaking - 1);
      }
    }
    if (my === speakSeq && typeof musicDuck === "function") try {
      musicDuck(false);
    } catch (e) {
    }
  }
  function persistNative() {
    if (!NativePrefs) return;
    try {
      NativePrefs.set({ key: ROOT_KEY, value: JSON.stringify(ROOT) }).catch(() => {
      });
    } catch (e) {
    }
  }
  function speak(text) {
    if (S.muted || !text) return;
    if (!NativeTTS && !("speechSynthesis" in window)) return;
    if (typeof musicDuck === "function") try {
      musicDuck(true);
    } catch (e) {
    }
    const my = ++speakSeq;
    const base = cleanSpoken(text).replace(/([.!?])\s+/g, "$1").split("").filter(Boolean);
    const parts = [];
    base.forEach((p) => {
      if (p.length <= 180) {
        parts.push(p);
        return;
      }
      let buf = "";
      p.replace(/,\s+/g, ",").split("").forEach((seg) => {
        if ((buf + " " + seg).trim().length > 180) {
          if (buf) parts.push(buf.trim());
          buf = seg;
        } else buf = (buf ? buf + " " : "") + seg;
      });
      if (buf.trim()) parts.push(buf.trim());
    });
    if (!parts.length) return;
    if (NativeTTS) {
      nativeSay(parts, my);
      return;
    }
    const hadSpeech = speechSynthesis.speaking || speechSynthesis.pending;
    if (hadSpeech) speechSynthesis.cancel();
    clearInterval(resumeTimer);
    const go = () => {
      if (my !== speakSeq) return;
      parts.forEach((p) => {
        const u = new SpeechSynthesisUtterance(p);
        u.rate = speechRate();
        u.pitch = 1;
        if (voice) u.voice = voice;
        speechSynthesis.speak(u);
      });
      resumeTimer = setInterval(() => {
        if (!speechSynthesis.speaking && !speechSynthesis.pending) {
          clearInterval(resumeTimer);
          try {
            musicDuck(false);
          } catch (e) {
          }
        }
      }, 400);
    };
    if (hadSpeech) setTimeout(go, 90);
    else go();
  }
  setInterval(() => {
    if (!ttsPrimed || NativeTTS || !("speechSynthesis" in window)) return;
    if (document.visibilityState !== "visible") return;
    if (speechSynthesis.speaking || speechSynthesis.pending) return;
    try {
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      speechSynthesis.speak(u);
    } catch (e) {
    }
  }, 15e3);
  let ttsPrimed = false;
  document.addEventListener("pointerdown", () => {
    if (ttsPrimed || !("speechSynthesis" in window)) return;
    ttsPrimed = true;
    try {
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      speechSynthesis.speak(u);
      pickVoice();
    } catch (e) {
    }
  }, { once: false, capture: true });
  function hushed() {
    speakSeq++;
    nativeSpeaking = 0;
    if (NativeTTS) try {
      NativeTTS.stop().catch(() => {
      });
    } catch (e) {
    }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    clearInterval(resumeTimer);
    if (typeof musicDuck === "function") try {
      musicDuck(false);
    } catch (e) {
    }
  }
  const NO_OPT_AUDIO = { phn: 1, sgt: 1 };
  function optAudioAllowed(Q, worldId) {
    return !(Q && Q.nosay) && !NO_OPT_AUDIO[worldId];
  }
  function attachOptSay(btn, c) {
    const t = String(c.say || c.label || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    if (!t) return false;
    const b = document.createElement("button");
    b.className = "opt-say";
    b.type = "button";
    b.tabIndex = -1;
    b.setAttribute("aria-label", "Hear this choice");
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7"/></svg>';
    const fire = (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (btn.disabled) return;
      document.querySelectorAll(".opt-say.on").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      speak(t);
      setTimeout(() => b.classList.remove("on"), 1900);
    };
    b.addEventListener("pointerdown", (e) => e.stopPropagation());
    b.addEventListener("click", fire);
    btn.classList.add("has-say");
    btn.appendChild(b);
    return true;
  }
  function sayHintRow() {
    const d = document.createElement("div");
    d.className = "say-hint";
    d.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7"/></svg>Tap the speaker on a choice to hear it.';
    return d;
  }
  const AV_DEFS = {
    webz: { name: "Webz", suit: "#E8484D", trim: "#1B2A4A", emblem: "web", price: 0 },
    dash: { name: "Dash", suit: "#2F6BFF", trim: "#1E4FD6", emblem: "bolt", price: 0 },
    nova: { name: "Nova", suit: "#8C56D9", trim: "#6B3AB0", emblem: "star", price: 60 },
    tank: { name: "Tank", suit: "#22B573", trim: "#178A55", emblem: "shield", price: 100 },
    blaze: { name: "Blaze", suit: "#F5B02E", trim: "#D4941A", emblem: "flame", price: 150 },
    shadow: { name: "Shadow", suit: "#1B2A4A", trim: "#0E1830", emblem: "moon", price: 250 }
  };
  const GRADE_DEFS = [
    { g: 0, short: "K", label: "Kindergarten", cls: "Rocket Cadets", color: "#22B573", crest: "rocket" },
    { g: 1, short: "1st", label: "First grade", cls: "Blue Bolts", color: "#2F6BFF", crest: "bolt" },
    { g: 2, short: "2nd", label: "Second grade", cls: "Storm Rangers", color: "#8C56D9", crest: "storm" },
    { g: 3, short: "3rd", label: "Third grade", cls: "Night Panthers", color: "#1B2A4A", crest: "paw" },
    { g: 4, short: "4th", label: "Fourth grade", cls: "Quantum Knights", color: "#E4573D", crest: "atom" },
    { g: 5, short: "5th", label: "Fifth grade", cls: "Galaxy Commanders", color: "#F5B02E", crest: "galaxy" }
  ];
  function curGrade() {
    return typeof S !== "undefined" && S && S.grade != null ? S.grade : 1;
  }
  function gradeDef() {
    return GRADE_DEFS[curGrade()] || GRADE_DEFS[1];
  }
  function crestSVG(kind, color, size) {
    const s = size || 40;
    const sym = {
      rocket: '<path d="M30 11c6 6 8 15 5 23l-5 5-5-5c-3-8-1-17 5-23z" fill="#fff"/><circle cx="30" cy="26" r="3.5" fill="' + color + '"/><path d="M25 40l-5 7 8-3zM35 40l5 7-8-3z" fill="#fff"/>',
      bolt: '<path d="M33 11 21 32h7l-3 17 14-23h-8l2-15z" fill="#fff"/>',
      storm: '<path d="M21 27a7 7 0 0 1 2-13 9 9 0 0 1 17 2 6 6 0 0 1 0 11z" fill="#fff"/><path d="M31 29 24 41h5l-2 10 9-14h-5l3-8z" fill="#fff"/>',
      paw: '<circle cx="22" cy="24" r="4" fill="#fff"/><circle cx="30" cy="21" r="4" fill="#fff"/><circle cx="38" cy="24" r="4" fill="#fff"/><path d="M30 29c6 0 10 5 10 9 0 3-4 5-10 5s-10-2-10-5c0-4 4-9 10-9z" fill="#fff"/>',
      atom: '<circle cx="30" cy="30" r="4" fill="#fff"/><ellipse cx="30" cy="30" rx="14" ry="6" fill="none" stroke="#fff" stroke-width="2.5"/><ellipse cx="30" cy="30" rx="14" ry="6" fill="none" stroke="#fff" stroke-width="2.5" transform="rotate(60 30 30)"/><ellipse cx="30" cy="30" rx="14" ry="6" fill="none" stroke="#fff" stroke-width="2.5" transform="rotate(120 30 30)"/>',
      galaxy: '<circle cx="30" cy="30" r="2.5" fill="#fff"/><path d="M30 30c0-8 10-10 14-4M30 30c8 0 10 10 4 14M30 30c0 8-10 10-14 4M30 30c-8 0-10-10-4-14" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>'
    }[kind] || "";
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 60 60" style="vertical-align:middle" aria-hidden="true"><path d="M30 4 52 12v16c0 14-9 24-22 28C17 52 8 42 8 28V12z" fill="' + color + '" stroke="#1B2A4A" stroke-width="2.5"/>' + sym + "</svg>";
  }
  function emblemSVG(kind, color) {
    const m = {
      bolt: '<path d="M42 56l-6 10h4l-3 8 8-11h-4z" fill="'.concat(color, '"/>'),
      star: '<path d="M40 55l2.4 4.8 5.3.8-3.8 3.7.9 5.2-4.8-2.5-4.8 2.5.9-5.2-3.8-3.7 5.3-.8z" fill="'.concat(color, '"/>'),
      web: '<g stroke="'.concat(color, '" stroke-width="1.8" fill="none"><circle cx="40" cy="63" r="7"/><circle cx="40" cy="63" r="3.5"/><path d="M33 63h14M40 56v14M35 58l10 10M45 58l-10 10"/></g>'),
      shield: '<path d="M40 55l7 2.5v5c0 4.5-3 7.5-7 9.5-4-2-7-5-7-9.5v-5z" fill="'.concat(color, '"/>'),
      flame: '<path d="M40 55c4 4 6 7 6 10a6 6 0 01-12 0c0-3 2-4 3-7 1 2 3 2 3-3z" fill="'.concat(color, '"/>'),
      moon: '<path d="M44 56a8 8 0 10.5 15 6.5 6.5 0 01-.5-15z" fill="'.concat(color, '"/>')
    };
    return m[kind] || "";
  }
  function avatarSVG(id, size) {
    const a = AV_DEFS[id] || AV_DEFS.webz;
    const webLines = a.emblem === "web" ? '<g stroke="'.concat(a.trim, '" stroke-width="1.4" fill="none" opacity=".7">\n      <path d="M19 28 Q40 18 61 28"/><path d="M19 36 Q40 27 61 36"/>\n      <path d="M28 14 L26 40"/><path d="M40 12 L40 42"/><path d="M52 14 L54 40"/></g>') : "";
    return '<svg viewBox="0 0 80 80" width="'.concat(size || 56, '" height="').concat(size || 56, '" aria-hidden="true">\n    <path d="M40 44 L16 74 Q40 65 64 74 Z" fill="').concat(a.trim, '"/>\n    <circle cx="40" cy="32" r="22" fill="').concat(a.suit, '"/>\n    ').concat(webLines, '\n    <path d="M26 30 q7 -6 10 1 q1.5 4 -2 6 q-6 2 -8 -7z" fill="#fff" stroke="').concat(a.trim, '" stroke-width="1.6"/>\n    <path d="M54 30 q-7 -6 -10 1 q-1.5 4 2 6 q6 2 8 -7z" fill="#fff" stroke="').concat(a.trim, '" stroke-width="1.6"/>\n    <circle cx="33.5" cy="32" r="2" fill="#1B2A4A"/><circle cx="46.5" cy="32" r="2" fill="#1B2A4A"/>\n    <path d="M34 44 Q40 48.5 46 44" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/>\n    ').concat(emblemSVG(a.emblem, "#fff"), "\n  </svg>");
  }
  function mascotSVG(mood, size) {
    const m = mood || "idle";
    const eyes = m === "cheer" ? '<path d="M29 34 q5 -6 10 0" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M51 34 q5 -6 10 0" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round"/>' : m === "sleepy" ? '<path d="M30 35 h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M52 35 h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' : '<circle cx="34" cy="34" r="5" fill="#fff"/><circle cx="56" cy="34" r="5" fill="#fff"/><circle cx="34.5" cy="34.5" r="2.4" fill="#1B2A4A"/><circle cx="56.5" cy="34.5" r="2.4" fill="#1B2A4A"/>';
    const mouth = m === "cheer" ? '<path d="M36 50 Q45 60 54 50" stroke="#1B2A4A" stroke-width="3.2" fill="none" stroke-linecap="round"/>' : m === "think" ? '<circle cx="45" cy="52" r="3" fill="#1B2A4A"/>' : m === "sleepy" ? '<circle cx="45" cy="53" r="4" fill="#1B2A4A" opacity=".8"/>' : '<path d="M38 50 Q45 56 52 50" stroke="#1B2A4A" stroke-width="3" fill="none" stroke-linecap="round"/>';
    const extra = m === "cheer" ? '<path d="M10 18 l5 -9 M80 18 l-5 -9 M45 6 v-5" stroke="#F5B02E" stroke-width="4" stroke-linecap="round"/>' : m === "sleepy" ? '<text x="70" y="16" font-size="14" font-weight="800" fill="#6B7C9C">z z</text>' : "";
    return '<svg viewBox="0 0 90 90" width="'.concat(size || 90, '" height="').concat(size || 90, '" aria-hidden="true">\n    ').concat(extra, '\n    <path d="M45 60 L28 86 Q45 78 62 86 Z" fill="#F5B02E"/>\n    <path d="M20 26 L12 8 L32 16 Z" fill="#1E4FD6"/><path d="M70 26 L78 8 L58 16 Z" fill="#1E4FD6"/>\n    <path d="M22 24 L16 12 L30 18 Z" fill="#DCE7FF"/><path d="M68 24 L74 12 L60 18 Z" fill="#DCE7FF"/>\n    <circle cx="45" cy="42" r="30" fill="#2F6BFF"/>\n    <path d="M25 50 a20 16 0 0040 0 q-10 12 -20 12 t-20 -12z" fill="#EAF1FF"/>\n    <path d="M17 26 q28 -12 56 0 l0 16 q-28 8 -56 0z" fill="#1E4FD6"/>\n    ').concat(eyes).concat(mouth, "\n  </svg>");
  }
  function worldArt(id) {
    const P = { m: "#0E9BD8", mt: "#E0F3FC", r: "#8C56D9", rt: "#F0E8FB", g: "#F5B02E", c: "#2F6BFF", k: "#1B2A4A" };
    const arts = {
      num: '<rect x="8" y="26" width="14" height="26" rx="2" fill="'.concat(P.m, '"/><rect x="26" y="14" width="14" height="38" rx="2" fill="').concat(P.mt, '" stroke="').concat(P.m, '" stroke-width="2"/><rect x="44" y="20" width="14" height="32" rx="2" fill="').concat(P.m, '"/><text x="33" y="38" font-size="16" font-weight="800" fill="').concat(P.m, '" text-anchor="middle">3</text><circle cx="15" cy="20" r="5" fill="').concat(P.g, '"/>'),
      ops: '<circle cx="22" cy="32" r="16" fill="'.concat(P.mt, '" stroke="').concat(P.m, '" stroke-width="2.5"/><path d="M22 24v16M14 32h16" stroke="').concat(P.m, '" stroke-width="4" stroke-linecap="round"/><circle cx="46" cy="32" r="13" fill="').concat(P.m, '"/><path d="M39 32h14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'),
      pat: '<circle cx="32" cy="32" r="13" fill="'.concat(P.g, '"/><ellipse cx="32" cy="32" rx="26" ry="9" fill="none" stroke="').concat(P.m, '" stroke-width="3"/><circle cx="57" cy="29" r="4.5" fill="').concat(P.c, '"/><circle cx="8" cy="36" r="4.5" fill="').concat(P.m, '"/>'),
      shp: '<rect x="8" y="24" width="22" height="22" rx="3" fill="'.concat(P.m, '"/><circle cx="46" cy="22" r="11" fill="').concat(P.g, '"/><path d="M36 52 L48 32 L60 52 Z" fill="').concat(P.c, '"/>'),
      mea: '<path d="M6 52 L28 16 L44 40 L54 26 L62 52 Z" fill="'.concat(P.mt, '" stroke="').concat(P.m, '" stroke-width="2.5"/><rect x="40" y="8" width="20" height="8" rx="2" fill="').concat(P.g, '"/><path d="M44 8v4M50 8v4M56 8v4" stroke="').concat(P.k, '" stroke-width="1.6"/>'),
      snd: '<path d="M10 46 Q10 18 34 18 Q58 18 58 46 L48 46 Q48 28 34 28 Q20 28 20 46 Z" fill="'.concat(P.rt, '" stroke="').concat(P.r, '" stroke-width="2.5"/><path d="M30 44 v-8 a4 4 0 018 0 v8" stroke="').concat(P.r, '" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="52" cy="14" r="4" fill="').concat(P.g, '"/>'),
      phn: '<path d="M32 8 L46 30 H38 L50 48 H14 L26 30 H18 Z" fill="'.concat(P.r, '"/><rect x="28" y="48" width="8" height="8" fill="#8a5a2b"/><text x="55" y="20" font-size="15" font-weight="800" fill="').concat(P.g, '">a</text>'),
      sgt: '<path d="M6 44 Q32 30 58 44" stroke="'.concat(P.rt, '" stroke-width="12" fill="none"/><path d="M6 44 Q32 30 58 44" stroke="').concat(P.r, '" stroke-width="3" stroke-dasharray="6 7" fill="none"/><rect x="46" y="12" width="4" height="18" fill="').concat(P.k, '"/><path d="M50 12 h12 v9 h-12z" fill="').concat(P.g, '"/>'),
      voc: '<path d="M26 10 h12 v14 l8 20 a6 6 0 01-6 8 h-16 a6 6 0 01-6 -8 l8 -20z" fill="'.concat(P.rt, '" stroke="').concat(P.r, '" stroke-width="2.5"/><circle cx="32" cy="44" r="4" fill="').concat(P.r, '"/><circle cx="38" cy="36" r="2.6" fill="').concat(P.g, '"/>'),
      sto: '<path d="M8 14 Q20 8 32 14 V50 Q20 44 8 50 Z" fill="'.concat(P.rt, '" stroke="').concat(P.r, '" stroke-width="2.5"/><path d="M56 14 Q44 8 32 14 V50 Q44 44 56 50 Z" fill="#fff" stroke="').concat(P.r, '" stroke-width="2.5"/><path d="M38 22 h12M38 30 h12M38 38 h8" stroke="').concat(P.r, '" stroke-width="2" stroke-linecap="round"/>'),
      mix: '<circle cx="32" cy="32" r="15" fill="'.concat(P.g, '"/><path d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M52 12l-6 6M18 46l-6 6" stroke="').concat(P.c, '" stroke-width="4" stroke-linecap="round"/>')
    };
    return '<svg viewBox="0 0 64 64" aria-hidden="true">'.concat(arts[id] || arts.mix, "</svg>");
  }
  function starSVG(filled, color) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.9z" fill="'.concat(filled ? color || "#F5B02E" : "none", '" stroke="').concat(filled ? color || "#F5B02E" : "#D8CDBB", '" stroke-width="2" stroke-linejoin="round"/></svg>');
  }
  const POW_WORDS = ["POW!", "ZAP!", "WOW!", "BAM!", "YES!", "BOOM!"];
  function powBurst() {
    if (reduceMotion) return;
    const card = document.getElementById("qcard");
    const r = card ? card.getBoundingClientRect() : { left: 60, top: 160, width: 240, height: 200 };
    const d = document.createElement("div");
    d.className = "pow";
    const w = POW_WORDS[rint(0, POW_WORDS.length - 1)];
    d.innerHTML = '<svg width="120" height="120" viewBox="0 0 120 120">\n    <path d="M60 4l9 18 20-9-6 21 22 3-16 15 16 15-22 3 6 21-20-9-9 18-9-18-20 9 6-21-22-3 16-15-16-15 22-3-6-21 20 9z" fill="#F5B02E" stroke="#1B2A4A" stroke-width="3" stroke-linejoin="round"/>\n    <text x="60" y="68" text-anchor="middle" font-size="26" font-weight="900" fill="#E8484D" font-family="inherit">'.concat(w, "</text></svg>");
    d.style.left = r.left + r.width * 0.5 - 60 + rint(-40, 40) + "px";
    d.style.top = r.top + rint(10, 60) + "px";
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 720);
  }
  function confetti(n) {
    if (reduceMotion) return;
    const colors = ["#F5B02E", "#2D7FF0", "#8C56D9", "#FFD34E", "#4DB271"];
    const shapes = [
      (c) => '<circle cx="7" cy="7" r="6" fill="'.concat(c, '"/>'),
      (c) => '<rect x="2" y="2" width="10" height="10" rx="2" fill="'.concat(c, '"/>'),
      (c) => '<path d="M7 1 L13 13 L1 13 Z" fill="'.concat(c, '"/>'),
      (c) => '<path d="M7 1l1.8 3.7 4.2.6-3 3 .7 4.2L7 10.5 3.3 12.5l.7-4.2-3-3 4.2-.6z" fill="'.concat(c, '"/>')
    ];
    for (let i = 0; i < (n || 20); i++) {
      const d = document.createElement("div");
      d.className = "confetti-bit";
      d.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14">'.concat(pick(shapes)(pick(colors)), "</svg>");
      d.style.left = rint(2, 96) + "vw";
      d.style.animationDuration = 1.5 + Math.random() * 1.7 + "s";
      d.style.animationDelay = Math.random() * 0.4 + "s";
      document.body.appendChild(d);
      setTimeout(() => d.remove(), 3600);
    }
  }
  const COUNT_EMOJI = ["⚽", "🏀", "⚾", "🚀", "🛡️", "🌟", "🏎️"];
  const EMOJI_NAME = { "⚽": "soccer ball", "🏀": "basketball", "⚾": "baseball", "🚀": "rocket", "🛡️": "shield", "🌟": "star", "🏎️": "race car", "⭐": "star", "🌙": "moon", "🕸️": "web", "💥": "boom" };
  const nameOf = (e) => EMOJI_NAME[e] || "thing";
  const PRAISE = ["You got it.", "That took real thinking.", "You worked that one out.", "Nice checking.", "You stuck with it.", "That was careful work."];
  const ENCOURAGE = ["Not this one. Look for the check mark.", "Almost. Here is the right one.", "Good try. Let’s look at the answer together.", "Tricky one. The one with the check mark is right."];
  function q(text, visual, choices, explain, spoken) {
    return { text, visual: visual || "", choices, explain: explain || "", spoken: spoken || text };
  }
  function dictate(Q) {
    const t = Q.spoken || String(Q.text || "").replace(/<[^>]*>/g, " ");
    return cleanSpoken(t);
  }
  function group(e, n) {
    return '<span class="grp">'.concat((e + " ").repeat(n).trim(), "</span>");
  }
  function tenFrame(n) {
    let cells = "";
    for (let i = 0; i < 10; i++) cells += '<i class="'.concat(i < n ? "dot" : "", '"></i>');
    return '<div class="tenframe">'.concat(cells, "</div>");
  }
  function barsVisual(list) {
    return list.map((b) => '<div class="bar" style="background:'.concat(b[0], ";width:").concat(b[2], '%"></div>')).join("");
  }
  const KID_NAMES = ["Sam", "Zoe", "Ben", "Maya", "Kai", "Leo", "Ava", "Noah", "Ruby", "Omar", "Tara", "Jax"];
  function genNumber(L) {
    if (L === 1) {
      const t2 = rint(1, 5);
      if (t2 === 4) {
        const n2 = rint(3, 10);
        return q("Count backward. ".concat(n2, ", ").concat(n2 - 1, ", what comes next?"), "", numChoices(n2 - 2, [n2 - 1, n2, n2 - 3], 0, 12), "Counting back: ".concat(n2, ", ").concat(n2 - 1, ", ").concat(n2 - 2, "."), "Count backward. ".concat(n2, ", ").concat(n2 - 1, ". What comes next?"));
      }
      if (t2 === 5) {
        const n2 = rint(2, 9);
        return q("What number is between ".concat(n2 - 1, " and ").concat(n2 + 1, "?"), "", numChoices(n2, [n2 - 1, n2 + 1, n2 + 2], 0, 12), "".concat(n2, " sits right between ").concat(n2 - 1, " and ").concat(n2 + 1, "."), "What number is between ".concat(n2 - 1, " and ").concat(n2 + 1, "?"));
      }
      if (t2 === 1) {
        const n2 = rint(3, 10), e = pick(COUNT_EMOJI);
        return q("How many do you see?", group(e, n2), numChoices(n2, [n2 - 1, n2 + 1], 1, 12), "Touch each one as you count.", "How many do you see? Count each one.");
      }
      if (t2 === 2) {
        const n2 = rint(1, 9);
        const after = rint(0, 1) === 1;
        return q(
          after ? "What number comes right after ".concat(n2, "?") : "What number comes right before ".concat(n2 + 1, "?"),
          "",
          numChoices(after ? n2 + 1 : n2, [n2, n2 + 2], 0, 12),
          after ? "".concat(n2, ", then ").concat(n2 + 1, ".") : "".concat(n2, " comes just before ").concat(n2 + 1, ".")
        );
      }
      const more = rint(0, 1) === 1;
      const a = rint(2, 6);
      const tie = rint(1, 5) === 1;
      let b = a;
      if (!tie) {
        while (b === a) b = rint(2, 7);
      }
      const e1 = pick(COUNT_EMOJI);
      let e2 = e1;
      while (e2 === e1) e2 = pick(COUNT_EMOJI);
      const win = tie ? "They are the same" : more ? a > b ? "Group 1" : "Group 2" : a < b ? "Group 1" : "Group 2";
      return q(
        "Which group has ".concat(more ? "more" : "fewer", "?"),
        '<span class="grp">'.concat(group(e1, a), '<span class="grplabel">Group 1</span></span> <span class="grp">').concat(group(e2, b), '<span class="grplabel">Group 2</span></span>'),
        choicesFrom(win, ["Group 1", "Group 2", "They are the same"], { n: 3 }),
        tie ? "Both groups have the same number, so neither one has more or fewer." : more ? "More means the bigger group." : "Fewer means the smaller group.",
        "Which group has ".concat(more ? "more" : "fewer", "? Count both groups.")
      );
    }
    if (L === 2) {
      const t2 = rint(1, 6);
      if (t2 === 5) {
        const line = ["🐶", "🐱", "🐰", "🐢", "🦊"];
        const spot = rint(1, 5);
        const ord = ["first", "second", "third", "fourth", "fifth"];
        return q(
          "The animals are in line. Which one is ".concat(ord[spot - 1], "?"),
          '<span style="font-size:34px">'.concat(line.join(" "), "</span>"),
          choicesFrom(line[spot - 1], line.filter((_, i) => i !== spot - 1).slice(0, 3), { n: 4 }),
          "Count from the left: the ".concat(ord[spot - 1], " one."),
          "The animals are in a line. Which one is ".concat(ord[spot - 1], "? Count from the left.")
        );
      }
      if (t2 === 6) {
        const words = [["eleven", 11], ["twelve", 12], ["thirteen", 13], ["fourteen", 14], ["fifteen", 15], ["sixteen", 16], ["eighteen", 18], ["twenty", 20]];
        const [wd, n3] = pick(words);
        return q("Which number is “".concat(wd, "”?"), "", numChoices(n3, [n3 - 1, n3 + 1, n3 + 10], 5, 30), "".concat(cap(wd), " is written ").concat(n3, "."), "Which number is ".concat(wd, "?"));
      }
      if (t2 === 1) {
        const ones = rint(1, 9);
        const n3 = 10 + ones;
        return q(
          "1 ten and ".concat(ones, " ones. What number is that?"),
          tenFrame(10) + tenFrame(ones),
          numChoices(n3, [ones, ones + 1, n3 + 10, Number("" + ones + "1")], 1, 99),
          "One full ten frame is 10. Ten and ".concat(ones, " more is ").concat(n3, "."),
          "I have 1 ten and ".concat(ones, " ones. What number is that?")
        );
      }
      if (t2 === 2) {
        const s = rint(1, 7) * 10;
        return q(
          "Count by tens. ".concat(s, ", ").concat(s + 10, ", ").concat(s + 20, ", what comes next?"),
          "",
          numChoices(s + 30, [s + 21, s + 40, s + 29], 1, 120),
          "Counting by tens: only the tens digit changes.",
          "Count by tens. ".concat(s, ", ").concat(s + 10, ", ").concat(s + 20, ". What comes next?")
        );
      }
      if (t2 === 3) {
        const a = rint(10, 99);
        let b = a;
        if (rint(1, 5) > 1) {
          while (b === a) b = rint(10, 99);
        }
        const sym = a > b ? ">" : a < b ? "<" : "=";
        return q(
          "Which sign makes this true?<br>".concat(a, ' <b style="padding:0 12px">__</b> ').concat(b),
          "",
          choicesFrom(sym, ["<", ">", "="], { n: 3 }),
          a === b ? "".concat(a, " and ").concat(b, " are the same number, so they are equal.") : "".concat(a, " is ").concat(a > b ? "bigger" : "smaller", " than ").concat(b, ". The open side faces the bigger number."),
          "".concat(a, ", blank, ").concat(b, ". Which sign makes it true? Greater than, less than, or equals?")
        );
      }
      const n2 = rint(21, 110);
      return q("What number comes right before ".concat(n2, "?"), "", numChoices(n2 - 1, [n2 + 1, n2 - 10, n2 - 2], 1, 120), "Count back one from ".concat(n2, "."));
    }
    const t = rint(1, 4);
    if (t === 1) {
      const tens = rint(2, 9);
      let ones = tens;
      while (ones === tens) ones = rint(1, 9);
      const n2 = tens * 10 + ones;
      return q(
        "In the number ".concat(n2, ", what is the ").concat(tens, " worth?"),
        "",
        numChoices(tens * 10, [tens, n2, ones], 1, 110),
        "The ".concat(tens, " sits in the tens place, so it is worth ").concat(tens * 10, "."),
        "In the number ".concat(n2, ", what is the ").concat(tens, " worth?")
      );
    }
    if (t === 2) {
      const step = pick([2, 5]);
      const s0 = step === 2 ? rint(1, 6) * 2 : rint(1, 8) * 5;
      return q(
        "Count by ".concat(step, "s. ").concat(s0, ", ").concat(s0 + step, ", ").concat(s0 + step * 2, ", what comes next?"),
        "",
        numChoices(s0 + step * 3, [s0 + step * 2 + 1, s0 + step * 4, s0 + step * 3 + 1], 1, 80),
        "Each jump adds ".concat(step, "."),
        "Count by ".concat(step, "s. ").concat(s0, ", ").concat(s0 + step, ", ").concat(s0 + step * 2, ". What comes next?")
      );
    }
    if (t === 3) {
      const n2 = rint(40, 99);
      const more = rint(0, 1) === 1;
      return q(
        "What is 10 ".concat(more ? "more" : "less", " than ").concat(n2, "?"),
        "",
        numChoices(more ? n2 + 10 : n2 - 10, [more ? n2 + 1 : n2 - 1, n2, more ? n2 + 11 : n2 - 9], 1, 120),
        "Only the tens digit changes.",
        "What is 10 ".concat(more ? "more" : "less", " than ").concat(n2, "?")
      );
    }
    const n = rint(3, 20);
    const even = n % 2 === 0;
    return q(
      "Is ".concat(n, " even or odd?"),
      group("🔵", n),
      choicesFrom(even ? "Even" : "Odd", ["Even", "Odd"], { n: 2 }),
      "Make pairs. ".concat(even ? "Everyone has a partner, so it is even." : "One is left over, so it is odd."),
      "Is the number ".concat(n, " even or odd?")
    );
  }
  function genOps(L) {
    if (L === 1) {
      const e = pick(COUNT_EMOJI);
      if (rint(0, 1)) {
        const a3 = rint(1, 4), b3 = rint(1, Math.max(1, 5 - a3));
        return q(
          "".concat(a3, " + ").concat(b3, " = ?"),
          "".concat(group(e, a3), ' <span style="font-size:22px;font-weight:800">+</span> ').concat(group(e, b3)),
          numChoices(a3 + b3, [a3 + b3 - 1, a3 + b3 + 1, a3], 0, 10),
          "Count them all together.",
          "What is ".concat(a3, " plus ").concat(b3, "?")
        );
      }
      const a2 = rint(2, 5), b2 = rint(1, a2 - 1);
      return q("".concat(a2, " − ").concat(b2, " = ?"), group(e, a2), numChoices(a2 - b2, [a2 - b2 + 1, a2 + b2, b2], 0, 10), "Start at ".concat(a2, " and count back ").concat(b2, "."), "What is ".concat(a2, " minus ").concat(b2, "?"));
    }
    if (L === 2) {
      const t2 = rint(1, 5);
      if (t2 === 1) {
        const a3 = rint(3, 9), b2 = rint(2, 9);
        return q("".concat(a3, " + ").concat(b2, " = ?"), "", numChoices(a3 + b2, [a3 + b2 - 1, a3 + b2 + 1, a3 + b2 + 10], 2, 20), "Start at ".concat(Math.max(a3, b2), " and count on ").concat(Math.min(a3, b2), "."), "What is ".concat(a3, " plus ").concat(b2, "?"));
      }
      if (t2 === 2) {
        const a3 = rint(8, 18), b2 = rint(2, 7);
        return q("".concat(a3, " − ").concat(b2, " = ?"), "", numChoices(a3 - b2, [a3 - b2 - 1, a3 - b2 + 1, a3 + b2], 0, 20), "Count back from ".concat(a3, "."), "What is ".concat(a3, " minus ").concat(b2, "?"));
      }
      if (t2 === 3) {
        const have = rint(2, 8);
        return q(
          "How many more to make 10?",
          tenFrame(have),
          numChoices(10 - have, [have, 10, 10 - have + 1], 0, 10),
          "".concat(have, " and ").concat(10 - have, " make 10."),
          "The frame shows ".concat(have, ". How many more to make 10?")
        );
      }
      if (t2 === 4) {
        if (rint(0, 1)) {
          const d = rint(2, 9);
          return q("".concat(d, " + ").concat(d, " = ?"), "", numChoices(d + d, [d + d - 1, d + d + 1, d], 2, 20), "Doubles: ".concat(d, " and ").concat(d, " make ").concat(d + d, "."), "What is ".concat(d, " plus ").concat(d, "?"));
        }
        const a3 = rint(3, 9), b2 = rint(2, 8);
        const tot = a3 + b2;
        return q(
          "".concat(a3, " + ").concat(b2, " = ").concat(tot, ". So ").concat(tot, " − ").concat(b2, " = ?"),
          "",
          numChoices(a3, [b2, tot, a3 + 1], 0, 20),
          "They are a fact family: if ".concat(a3, " plus ").concat(b2, " is ").concat(tot, ", then ").concat(tot, " minus ").concat(b2, " is ").concat(a3, "."),
          "".concat(a3, " plus ").concat(b2, " equals ").concat(tot, ". So ").concat(tot, " minus ").concat(b2, " equals what?")
        );
      }
      const a2 = rint(2, 8);
      const total = rint(a2 + 2, Math.min(a2 + 9, 15));
      if (rint(0, 1)) return q("".concat(a2, " + __ = ").concat(total), "", numChoices(total - a2, [total, a2, total - a2 + 1], 0, 15), "".concat(a2, " plus ").concat(total - a2, " makes ").concat(total, "."), "".concat(a2, " plus what number makes ").concat(total, "?"));
      return q("Break apart ".concat(total, ". It is ").concat(a2, " and how many more?"), "", numChoices(total - a2, [a2, total, total - a2 - 1], 0, 15), "".concat(total, " breaks into ").concat(a2, " and ").concat(total - a2, "."), "".concat(total, " breaks into ").concat(a2, " and how many more?"));
    }
    const t = rint(1, 5);
    if (t === 1) {
      const a2 = rint(2, 8) * 10, b2 = rint(11, 29);
      return q("".concat(a2, " + ").concat(b2, " = ?"), "", numChoices(a2 + b2, [a2 + b2 - 10, a2 + b2 + 10, a2 + b2 - 1], 20, 120), "Add the tens first, then the ones.", "What is ".concat(a2, " plus ").concat(b2, "?"));
    }
    if (t === 2) {
      let a2 = rint(30, 99);
      const b2 = rint(2, 9);
      if (a2 % 10 < b2) a2 = a2 + (b2 - a2 % 10);
      return q("".concat(a2, " − ").concat(b2, " = ?"), "", numChoices(a2 - b2, [a2 - b2 - 10, a2 - b2 + 1, a2 + b2], 10, 110), "Take the ones away from the ones place.", "What is ".concat(a2, " minus ").concat(b2, "?"));
    }
    if (t === 3) {
      const a2 = rint(2, 7), b2 = rint(2, 7), c = rint(1, 6);
      return q("".concat(a2, " + ").concat(b2, " + ").concat(c, " = ?"), "", numChoices(a2 + b2 + c, [a2 + b2, a2 + b2 + c - 1, a2 + b2 + c + 1], 3, 21), "Add ".concat(a2, " and ").concat(b2, " first. Then add ").concat(c, "."), "What is ".concat(a2, " plus ").concat(b2, " plus ").concat(c, "?"));
    }
    if (t === 4) {
      const who = pick(KID_NAMES);
      const a2 = rint(8, 15), b2 = rint(2, 6);
      const item = pick(["stickers", "marbles", "cards", "shells", "crayons", "balloons"]);
      return q(
        "".concat(who, " had ").concat(a2, " ").concat(item, " and gave ").concat(b2, " away. How many are left?"),
        "",
        numChoices(a2 - b2, [a2 + b2, a2 - b2 + 1, b2], 1, 20),
        "Picture the ".concat(item, ". ").concat(who, " starts with ").concat(a2, " and ").concat(b2, " leave, so count back from ").concat(a2, " to ").concat(a2 - b2, ". Always picture the story before you pick an operation."),
        "".concat(who, " had ").concat(a2, " ").concat(item, " and gave ").concat(b2, " away. How many are left?")
      );
    }
    const w1 = pick(KID_NAMES);
    let w2 = w1;
    while (w2 === w1) w2 = pick(KID_NAMES);
    const a = rint(6, 12), b = rint(2, 5);
    return q(
      "".concat(w1, " scored ").concat(a, " points. ").concat(w2, " scored ").concat(a - b, ". How many more did ").concat(w1, " score?"),
      "",
      numChoices(b, [a, a - b, b + 1], 1, 20),
      "Match them up, then count the extras.",
      "".concat(w1, " scored ").concat(a, " points. ").concat(w2, " scored ").concat(a - b, ". How many more points did ").concat(w1, " score?")
    );
  }
  function genPattern(L) {
    const pairs = [["⚽", "🏀"], ["⭐", "🌙"], ["🔴", "🔵"], ["🚀", "🌟"]];
    const patAlt = (x, y) => pick(["⚽", "🏀", "⭐", "🌙", "🔴", "🔵", "🚀"].filter((e) => e !== x && e !== y));
    if (L === 1) {
      const [x, y] = pick(pairs);
      if (rint(0, 1)) {
        return q(
          "What comes next?",
          "".concat(x, " ").concat(y, " ").concat(x, " ").concat(y, " ").concat(x, " <b>?</b>"),
          choicesFrom(y, [x, patAlt(x, y)], { n: 3 }),
          "The pattern repeats: ".concat(nameOf(x), ", ").concat(nameOf(y), ", again and again."),
          "Look at the pattern. ".concat(nameOf(x), ", ").concat(nameOf(y), ", ").concat(nameOf(x), ", ").concat(nameOf(y), ", ").concat(nameOf(x), ", then what comes next?")
        );
      }
      return q(
        "What comes next?",
        "".concat(x, " ").concat(x, " ").concat(y, " ").concat(x, " ").concat(x, " <b>?</b>"),
        choicesFrom(y, [x, patAlt(x, y)], { n: 3 }),
        "Two ".concat(nameOf(x), "s, then one ").concat(nameOf(y), "."),
        "Look at the pattern. ".concat(nameOf(x), ", ").concat(nameOf(x), ", ").concat(nameOf(y), ", ").concat(nameOf(x), ", ").concat(nameOf(x), ", then what comes next?")
      );
    }
    if (L === 2) {
      const t2 = rint(1, 3);
      if (t2 === 1) {
        const [x, y] = pick(pairs);
        const z = patAlt(x, y);
        return q(
          "What comes next?",
          "".concat(x, " ").concat(y, " ").concat(z, " ").concat(x, " ").concat(y, " <b>?</b>"),
          choicesFrom(z, [x, y], { n: 3 }),
          "Three things repeat in order: one, two, three.",
          "Look at the pattern. ".concat(nameOf(x), ", ").concat(nameOf(y), ", ").concat(nameOf(z), ", ").concat(nameOf(x), ", ").concat(nameOf(y), ", then what comes next?")
        );
      }
      if (t2 === 2) {
        const s = rint(1, 6);
        if (rint(0, 1)) return q(
          "".concat(s, ", ").concat(s + 2, ", ").concat(s + 4, ", what comes next?"),
          "",
          numChoices(s + 6, [s + 5, s + 7, s + 8], 1, 20),
          "Each number jumps up by 2.",
          "".concat(s, ", ").concat(s + 2, ", ").concat(s + 4, ". What number comes next?")
        );
        return q(
          "Find the missing number. ".concat(s, ", ").concat(s + 1, ", __, ").concat(s + 3),
          "",
          numChoices(s + 2, [s + 1, s + 3, s + 4], 0, 20),
          "Counting up by 1: the missing number is ".concat(s + 2, "."),
          "Find the missing number. ".concat(s, ", ").concat(s + 1, ", blank, ").concat(s + 3, ".")
        );
      }
      const a2 = rint(2, 6), b2 = rint(2, 6);
      return q("".concat(a2, " + ").concat(b2, " = __"), "", numChoices(a2 + b2, [a2 + b2 - 1, a2 + b2 + 1, a2], 2, 15), "Both sides of the equals sign must match.", "".concat(a2, " plus ").concat(b2, " equals what?"));
    }
    const t = rint(1, 3);
    if (t === 1) {
      const add = pick([3, 4, 5]);
      const x = rint(1, 4), y = rint(5, 7);
      return q(
        "The machine adds ".concat(add, ". Put in ").concat(x, ", out comes ").concat(x + add, ". Put in ").concat(y, ". What comes out?"),
        "",
        numChoices(y + add, [y + add - 1, y + add + 1, y], 2, 20),
        "The machine always adds ".concat(add, "."),
        "The machine adds ".concat(add, ". If ").concat(y, " goes in, what comes out?")
      );
    }
    if (t === 2) {
      const s = rint(6, 12) * 5;
      return q(
        "".concat(s, ", ").concat(s - 5, ", ").concat(s - 10, ", what comes next?"),
        "",
        numChoices(s - 15, [s - 14, s - 16, s - 20], 0, 70),
        "The numbers go down by 5 each time.",
        "".concat(s, ", ").concat(s - 5, ", ").concat(s - 10, ". What comes next?")
      );
    }
    const a = rint(3, 8), b = rint(2, 6);
    const c = rint(1, Math.min(4, a + b - 1));
    return q("".concat(a, " + ").concat(b, " = ").concat(c, " + __"), "", numChoices(a + b - c, [a + b, c, a + b - c + 1], 0, 15), "Both sides must make ".concat(a + b, "."), "".concat(a, " plus ").concat(b, " equals ").concat(c, " plus what?"));
  }
  function svgShape(kind, size) {
    const s = size || 60;
    const m = {
      circle: '<circle cx="30" cy="30" r="24" fill="#2D7FF0" stroke="#1B5FC4" stroke-width="3"/>',
      square: '<rect x="8" y="8" width="44" height="44" rx="2" fill="#8C56D9" stroke="#6B3AB0" stroke-width="3"/>',
      rectangle: '<rect x="4" y="16" width="52" height="30" rx="2" fill="#F5B02E" stroke="#C68A0E" stroke-width="3"/>',
      triangle: '<polygon points="30,6 55,52 5,52" fill="#4DB271" stroke="#37935A" stroke-width="3"/>',
      rtriangle: '<polygon points="8,8 8,52 52,52" fill="#4DB271" stroke="#37935A" stroke-width="3"/>',
      hexagon: '<polygon points="30,4 52,17 52,43 30,56 8,43 8,17" fill="#F5B02E" stroke="#D4941A" stroke-width="3"/>',
      pentagon: '<polygon points="30,4 55,24 45,54 15,54 5,24" fill="#E4573D" stroke="#C13A22" stroke-width="3"/>'
    };
    return '<svg width="'.concat(s, '" height="').concat(s, '" viewBox="0 0 60 60" style="vertical-align:middle" aria-hidden="true">').concat(m[kind], "</svg>");
  }
  const SHAPE_HINT = {
    circle: "is round with no corners",
    square: "has 4 sides that are all the same length",
    triangle: "has 3 straight sides",
    rectangle: "has 2 long sides and 2 short sides",
    hexagon: "has 6 straight sides",
    pentagon: "has 5 straight sides"
  };
  function genShape(L) {
    const flats = ["circle", "square", "triangle", "rectangle"];
    if (L === 1) {
      const k = pick(flats);
      if (rint(0, 1)) {
        const tapSet = shuffle(["circle", "triangle", pick(["square", "rectangle"]), pick(["hexagon", "pentagon"])]);
        const tk = pick(tapSet);
        const Q = q(
          "Tap the ".concat(tk, "."),
          "",
          tapSet.map((x) => ({ label: svgShape(x, 54), correct: x === tk, html: true, say: x })),
          "A ".concat(tk, " ").concat(SHAPE_HINT[tk], "."),
          "Tap the ".concat(tk, ".")
        );
        Q.nosay = true;
        return Q;
      }
      return q(
        "What shape is this?",
        svgShape(k),
        choicesFrom(cap(k), flats.filter((x) => x !== k).map(cap)),
        "This one is a ".concat(k, "."),
        "What shape is this?"
      );
    }
    if (L === 2) {
      const t2 = rint(1, 3);
      if (t2 === 1) {
        const data = [["triangle", 3], ["square", 4], ["rectangle", 4], ["pentagon", 5], ["hexagon", 6]];
        const [k, n] = pick(data);
        return q("How many sides?", svgShape(k), numChoices(n, [n - 1, n + 1, n + 2], 3, 8), "Count each straight side of the ".concat(k, ": ").concat(n, "."), "How many sides does this shape have?");
      }
      if (t2 === 2) {
        const solids = [["⚽", "sphere"], ["🎲", "cube"], ["🍦", "cone"], ["🥫", "cylinder"]];
        const [e, name] = pick(solids);
        return q(
          "What solid shape is this?",
          '<span style="font-size:44px">'.concat(e, "</span>"),
          choicesFrom(cap(name), solids.map((s) => cap(s[1])).filter((x) => x !== cap(name))),
          "A ".concat(name, " is the solid shape you see."),
          "What solid shape is this?"
        );
      }
      if (rint(0, 1)) return q(
        "A sandwich is cut into 2 equal parts. What is each part called?",
        "🥪",
        choicesFrom("A half", ["A whole", "A corner", "A fourth"]),
        "Two equal parts are called halves."
      );
      const round = [["⚽", "ball"], ["🍪", "cookie"], ["🕐", "clock"]];
      const notRound = [["📦", "box"], ["📕", "book"], ["🚪", "door"]];
      const [ne, nn] = pick(notRound);
      return q(
        "Which one is NOT round?",
        "",
        shuffle([...round.slice(0, 3).map((r2) => ({ label: r2[0] + " " + cap(r2[1]), correct: false })), { label: ne + " " + cap(nn), correct: true }]),
        "A ".concat(nn, " has flat sides and corners, so it is not round."),
        "Which one is not round?"
      );
    }
    const t = rint(1, 3);
    if (t === 1) {
      const facts = [["corners (vertices)", 8, "A cube has 8 corners. Look at a number cube."], ["flat faces", 6, "A cube has 6 flat faces."], ["edges", 12, "A cube has 12 edges where two faces meet."]];
      const [what, n, ex] = pick(facts);
      return q("How many ".concat(what, " does a cube have?"), "🎲", numChoices(n, [n - 2, n + 2, n === 8 ? 6 : 8], 4, 14), ex, "How many ".concat(what, " does a cube have?"));
    }
    if (t === 2) {
      return q(
        "A pizza is cut into 4 equal parts. What is each part called?",
        "🍕",
        choicesFrom("A fourth", ["A half", "A third", "A whole"]),
        "Four equal parts are fourths. Some people say quarters."
      );
    }
    return q(
      "Which two shapes can fit together to make a square?",
      "".concat(svgShape("rtriangle", 48), " ").concat(svgShape("rtriangle", 48)),
      choicesFrom("2 triangles", ["2 circles", "2 hexagons", "2 pentagons"]),
      "Two triangles like these snap together into a square."
    );
  }
  function clockSVG(h, m) {
    const hourAng = h % 12 * 30 + m / 60 * 30 - 90, minAng = m * 6 - 90;
    const hx = 50 + 20 * Math.cos(hourAng * Math.PI / 180), hy = 50 + 20 * Math.sin(hourAng * Math.PI / 180);
    const mx = 50 + 31 * Math.cos(minAng * Math.PI / 180), my = 50 + 31 * Math.sin(minAng * Math.PI / 180);
    let nums = "";
    for (let i = 1; i <= 12; i++) {
      const a = (i * 30 - 90) * Math.PI / 180;
      nums += '<text x="'.concat(50 + 38 * Math.cos(a), '" y="').concat(50 + 38 * Math.sin(a) + 4, '" font-size="10" font-weight="800" text-anchor="middle" fill="#3D3229">').concat(i, "</text>");
    }
    return '<svg width="130" height="130" viewBox="0 0 100 100" style="display:block;margin:0 auto" aria-hidden="true">\n    <circle cx="50" cy="50" r="47" fill="#FFF9F0" stroke="#F5B02E" stroke-width="4"/>'.concat(nums, '\n    <line x1="50" y1="50" x2="').concat(hx, '" y2="').concat(hy, '" stroke="#3D3229" stroke-width="5" stroke-linecap="round"/>\n    <line x1="50" y1="50" x2="').concat(mx, '" y2="').concat(my, '" stroke="#E4573D" stroke-width="3" stroke-linecap="round"/>\n    <circle cx="50" cy="50" r="3" fill="#3D3229"/></svg>');
  }
  const BAR_COLORS = [["#E4573D", "Red"], ["#2D7FF0", "Blue"], ["#4DB271", "Green"]];
  function genMeasure(L) {
    if (L === 1) {
      const t2 = rint(1, 3);
      if (t2 === 1) {
        const longest = rint(0, 2);
        const widths = [35, 55, 80];
        const w = shuffle(widths);
        const bars = BAR_COLORS.map((c, i) => [c[0], c[1], w[i]]);
        const target = bars.reduce((m, b2) => b2[2] > m[2] ? b2 : m);
        return q(
          "Which bar is the longest?",
          barsVisual(bars),
          choicesFrom(target[1], BAR_COLORS.map((c) => c[1]).filter((x) => x !== target[1]), { n: 3 }),
          "The ".concat(target[1].toLowerCase(), " bar stretches the farthest."),
          "Which bar is the longest? Red, blue, or green?"
        );
      }
      if (t2 === 2) {
        return q(
          "Which one is the heaviest?",
          "",
          choicesFrom("Elephant 🐘", ["Dog 🐶", "Mouse 🐭"], { n: 3 }),
          "An elephant weighs the most by far.",
          "Which one is the heaviest? Elephant, dog, or mouse?"
        );
      }
      return q(
        "When do we see the moon and stars?",
        "🌙✨",
        choicesFrom("At night", ["In the morning", "At lunchtime"], { n: 3 }),
        "The moon comes out at night."
      );
    }
    if (L === 2) {
      const t2 = rint(1, 5);
      if (t2 === 5) {
        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        const i = rint(0, 5);
        return q(
          "What day comes right after ".concat(days[i], "?"),
          "",
          choicesFrom(days[i + 1], shuffle(days.filter((_, x) => x !== i + 1 && x !== i)).slice(0, 3)),
          "".concat(days[i], ", then ").concat(days[i + 1], "."),
          "What day of the week comes right after ".concat(days[i], "?")
        );
      }
      if (t2 === 1) {
        const h = rint(1, 12);
        return q(
          "What time is it?",
          clockSVG(h, 0),
          choicesFrom("".concat(h, ":00"), ["".concat(h % 12 + 1, ":00"), "".concat(h === 1 ? 12 : h - 1, ":00"), "".concat(h, ":30")]),
          "The short hand points at ".concat(h, ", so it is ").concat(h, " o’clock."),
          "What time does the clock show?"
        );
      }
      if (t2 === 2) {
        if (rint(0, 1)) {
          const n = rint(4, 9);
          return q(
            "How many cubes long is the pencil?",
            '✏️<br><span style="font-size:22px">'.concat("🟨".repeat(n), "</span>"),
            numChoices(n, [n - 1, n + 1, n + 2], 2, 12),
            "Count the cubes lined up under it."
          );
        }
        const tools = [
          ["how long a table is", "A ruler 📏", ["A clock ⏰", "A cup 🥤", "A scale ⚖️"], "Rulers measure how long things are."],
          ["what time it is", "A clock ⏰", ["A ruler 📏", "A spoon 🥄", "A crayon 🖍️"], "Clocks tell the time."],
          ["how heavy a pumpkin is", "A scale ⚖️", ["A clock ⏰", "A ruler 📏", "A pencil ✏️"], "Scales measure how heavy things are."]
        ];
        const [what, ans, wr, ex] = pick(tools);
        return q("What do we use to measure ".concat(what, "?"), "", choicesFrom(ans, wr), ex, "What do we use to measure ".concat(what, "?"));
      }
      if (t2 === 3) {
        const counts2 = shuffle([rint(2, 4), rint(5, 6), rint(7, 9)]);
        const teams2 = [["⚽", "Soccer"], ["🏀", "Basketball"], ["🏎️", "Racing"]];
        const most = counts2.indexOf(Math.max(...counts2));
        return q(
          "Which team got the most votes?",
          '<div style="font-size:19px;text-align:left;display:inline-block">'.concat(teams2.map((t22, i) => "".concat(t22[0], " ").concat("✔️".repeat(counts2[i]))).join("<br>"), "</div>"),
          choicesFrom(teams2[most][1], teams2.filter((_, i) => i !== most).map((t22) => t22[1]), { n: 3 }),
          "Count the check marks for each team.",
          "Which team got the most votes?"
        );
      }
      const counts = shuffle([rint(2, 4), rint(5, 6), rint(7, 9)]);
      const teams = [["⚽", "Soccer"], ["🏀", "Basketball"], ["🏎️", "Racing"]];
      const least = counts.indexOf(Math.min(...counts));
      return q(
        "Which team got the fewest votes?",
        '<div style="font-size:19px;text-align:left;display:inline-block">'.concat(teams.map((t22, i) => "".concat(t22[0], " ").concat("✔️".repeat(counts[i]))).join("<br>"), "</div>"),
        choicesFrom(teams[least][1], teams.filter((_, i) => i !== least).map((t22) => t22[1]), { n: 3 }),
        "Fewest means the smallest number of votes.",
        "Which team got the fewest votes?"
      );
    }
    const t = rint(1, 3);
    if (t === 1) {
      const h = rint(1, 12);
      return q(
        "What time is it?",
        clockSVG(h, 30),
        choicesFrom("".concat(h, ":30"), ["".concat(h, ":00"), "".concat(h % 12 + 1, ":30"), "".concat(h === 1 ? 12 : h - 1, ":30")]),
        "The long hand on the 6 means 30 minutes. It is half past ".concat(h, "."),
        "What time does the clock show?"
      );
    }
    if (t === 2) {
      const coins = [["a dime and a penny", 11, [10, 12, 2]], ["two dimes", 20, [10, 21, 2]], ["a nickel and two pennies", 7, [5, 6, 3]], ["a quarter", 25, [24, 20, 5]], ["two nickels", 10, [5, 11, 2]]];
      const [txt, val, wr] = pick(coins);
      return q(
        "How many cents is ".concat(txt, "?"),
        "",
        numChoices(val, wr, 1, 30).map((c) => ({ label: c.label + "¢", correct: c.correct })),
        "Quarter 25, dime 10, nickel 5, penny 1.",
        "How many cents is ".concat(txt, "?")
      );
    }
    const a = rint(3, 7), b = a + rint(2, 4);
    return q(
      "Soccer got ".concat(a, " votes. Racing got ").concat(b, ". How many more votes did racing get?"),
      '<div style="font-size:19px;text-align:left;display:inline-block">⚽ '.concat("✔️".repeat(a), "<br>🏎️ ").concat("✔️".repeat(b), "</div>"),
      numChoices(b - a, [a, b, b - a + 1], 1, 12),
      "Match them one to one, then count the extras.",
      "Soccer got ".concat(a, " votes. Racing got ").concat(b, ". How many more votes did racing get?")
    );
  }
  const RHYME_FAMS = [
    ["cat", ["hat", "bat", "mat", "rat"], ["dog", "sun", "cup"]],
    ["ball", ["tall", "fall", "wall", "call"], ["bike", "fish", "tree"]],
    ["bug", ["rug", "hug", "mug", "jug"], ["cake", "sock", "pen"]],
    ["king", ["ring", "sing", "wing", "swing"], ["boat", "frog", "milk"]],
    ["night", ["light", "right", "kite", "bright"], ["spoon", "grass", "duck"]],
    ["sun", ["fun", "run", "bun", "spun"], ["star", "lamp", "book"]],
    ["bake", ["cake", "lake", "snake", "rake"], ["door", "hand", "wolf"]],
    ["bed", ["red", "sled", "head", "fed"], ["moon", "fox", "car"]],
    ["top", ["hop", "mop", "pop", "stop"], ["cat", "leaf", "moon"]],
    ["day", ["play", "say", "way", "stay"], ["dog", "king", "net"]],
    ["pig", ["dig", "big", "wig", "fig"], ["sun", "coat", "bell"]],
    ["coat", ["boat", "goat", "float", "note"], ["fish", "ring", "hand"]],
    ["ten", ["pen", "hen", "men", "when"], ["cup", "sock", "star"]],
    ["bee", ["see", "tree", "knee", "three"], ["dog", "cup", "sand"]],
    ["rock", ["sock", "clock", "block", "lock"], ["bird", "rain", "five"]],
    ["bell", ["tell", "well", "shell", "fell"], ["jam", "moon", "grass"]]
  ];
  const BEGIN_SOUNDS = [
    ["ball", "🏀", ["bat", "bus"], ["sun", "cat", "fish"]],
    ["sun", "☀️", ["sock", "sand"], ["dog", "moon", "hat"]],
    ["moon", "🌙", ["mouse", "milk"], ["ball", "tree", "king"]],
    ["dog", "🐶", ["duck", "door"], ["cat", "pig", "web"]],
    ["turtle", "🐢", ["table", "tiger"], ["apple", "ball", "moon"]],
    ["spider", "🕷️", ["spoon", "star"], ["dog", "cake", "fish"]],
    ["fish", "🐟", ["fox", "fan"], ["cat", "sun", "ring"]],
    ["king", "👑", ["kite", "key"], ["moon", "table", "sock"]],
    ["leaf", "🍃", ["lion", "lamp"], ["dog", "fish", "sun"]],
    ["rocket", "🚀", ["ring", "rug"], ["ball", "king", "moon"]],
    ["goat", "🐐", ["gate", "gum"], ["fish", "table", "duck"]],
    ["penguin", "🐧", ["pizza", "pan"], ["moon", "leaf", "king"]]
  ];
  const CVC = [
    ["cat", "🐱", ["cot", "cut", "cap"]],
    ["dog", "🐶", ["dig", "dot", "dug"]],
    ["sun", "☀️", ["sat", "sit", "run"]],
    ["bug", "🐞", ["bag", "big", "bud"]],
    ["hat", "🎩", ["hot", "hit", "ham"]],
    ["pig", "🐷", ["peg", "pin", "pit"]],
    ["web", "🕸️", ["wet", "wig", "win"]],
    ["bed", "🛏️", ["bad", "bud", "bet"]],
    ["net", "🥅", ["nut", "not", "nap"]],
    ["run", "🏃", ["ran", "rug", "rat"]],
    ["map", "🗺️", ["mop", "mat", "man"]],
    ["ten", "🔟", ["tan", "tin", "hen"]],
    ["cup", "🥤", ["cap", "cut", "cub"]],
    ["log", "🪵", ["leg", "lag", "lot"]],
    ["jam", "🍓", ["jet", "jab", "ham"]],
    ["six", "6️⃣", ["sax", "sit", "fix"]],
    ["van", "🚐", ["fan", "vat", "vet"]],
    ["fox", "🦊", ["fix", "box", "fog"]],
    ["mud", "🟤", ["mad", "mug", "bud"]],
    ["pen", "🖊️", ["pin", "pan", "hen"]]
  ];
  const DIGRAPHS = [
    ["sh", "ship", ["chip", "sip", "trip"]],
    ["sh", "shark", ["spark", "sock", "stick"]],
    ["sh", "shell", ["sell", "smell", "spell"]],
    ["sh", "shoe", ["sue", "chew", "stew"]],
    ["sh", "shop", ["stop", "sop", "chop"]],
    ["sh", "sheep", ["sleep", "seep", "keep"]],
    ["sh", "shut", ["strut", "sun", "chut"]],
    ["sh", "shed", ["sled", "sad", "sped"]],
    ["ch", "cheese", ["sheep", "tree", "knee"]],
    ["ch", "chair", ["share", "car", "hair"]],
    ["ch", "chin", ["shin", "tin", "win"]],
    ["ch", "cherry", ["sherry", "ferry", "carry"]],
    ["ch", "chick", ["stick", "sick", "thick"]],
    ["ch", "chest", ["test", "shed", "crest"]],
    ["ch", "chop", ["shop", "cop", "clop"]],
    ["ch", "chill", ["still", "shill", "spill"]],
    ["th", "thumb", ["drum", "tub", "sum"]],
    ["th", "think", ["sink", "wink", "tank"]],
    ["th", "thirty", ["dirty", "sturdy", "shirty"]],
    ["th", "thorn", ["torn", "shorn", "corn"]],
    ["th", "this", ["miss", "kiss", "fizz"]],
    ["th", "that", ["flat", "sat", "chat"]],
    ["wh", "whale", ["tail", "well", "wing"]],
    ["wh", "wheel", ["well", "heel", "feel"]],
    ["wh", "whisper", ["sister", "wiser", "sniffer"]],
    ["wh", "white", ["kite", "write", "wide"]],
    ["wh", "whistle", ["thistle", "wrestle", "wiggle"]],
    ["wh", "when", ["ten", "hen", "wet"]],
    ["ph", "phone", ["bone", "cone", "fond"]],
    ["ph", "photo", ["potto", "foto", "motor"]],
    ["ph", "dolphin", ["dollop", "doubling", "dropping"]]
  ];
  const DIGRAPHS_END = [
    ["sh", "fish", ["fist", "fit", "fizz"]],
    ["sh", "brush", ["brust", "bust", "burst"]],
    ["sh", "wish", ["wist", "wit", "whip"]],
    ["sh", "crash", ["crass", "cast", "craft"]],
    ["ch", "beach", ["beat", "bean", "best"]],
    ["ch", "lunch", ["lump", "lunt", "luck"]],
    ["ch", "match", ["mast", "mat", "mask"]],
    ["ch", "bench", ["bent", "best", "belt"]],
    ["th", "bath", ["bat", "bad", "band"]],
    ["th", "tooth", ["toot", "tool", "took"]],
    ["th", "math", ["mat", "map", "mask"]],
    ["th", "with", ["wit", "win", "wilt"]],
    ["ck", "duck", ["dust", "dug", "dump"]],
    ["ck", "truck", ["trust", "trump", "trunk"]],
    ["ck", "clock", ["clot", "cloth", "close"]],
    ["ck", "stick", ["stiff", "still", "stint"]],
    ["ng", "ring", ["rim", "rip", "rid"]],
    ["ng", "song", ["sob", "sod", "soft"]],
    ["ng", "strong", ["strop", "stroll", "stromp"]],
    ["ng", "king", ["kid", "kit", "kilt"]]
  ];
  const BLENDS = [
    ["st", "stop", ["sop", "top", "shop"]],
    ["st", "star", ["sar", "tar", "scar"]],
    ["st", "stamp", ["samp", "tamp", "champ"]],
    ["st", "sting", ["sing", "ting", "thing"]],
    ["fr", "frog", ["fog", "log", "rug"]],
    ["fr", "fresh", ["fesh", "rush", "flesh"]],
    ["fr", "front", ["font", "runt", "fount"]],
    ["fl", "flag", ["fag", "lag", "flat"]],
    ["fl", "flower", ["fower", "lower", "follow"]],
    ["fl", "float", ["foat", "coat", "flat"]],
    ["bl", "block", ["back", "lock", "rock"]],
    ["bl", "blue", ["bue", "lue", "glue"]],
    ["bl", "blanket", ["banket", "lanket", "blinker"]],
    ["gl", "glove", ["gove", "love", "globe"]],
    ["gl", "glass", ["gas", "lass", "class"]],
    ["gr", "grass", ["gas", "glass", "class"]],
    ["gr", "green", ["geen", "reen", "queen"]],
    ["gr", "grab", ["gab", "rab", "crab"]],
    ["sn", "snap", ["sap", "nap", "map"]],
    ["sn", "snail", ["sail", "nail", "snarl"]],
    ["tr", "truck", ["tuck", "duck", "luck"]],
    ["tr", "tree", ["tee", "ree", "three"]],
    ["tr", "train", ["rain", "tain", "strain"]],
    ["sp", "spin", ["sin", "pin", "win"]],
    ["sp", "spoon", ["soon", "poon", "swoon"]],
    ["sp", "spider", ["sider", "wider", "slider"]],
    ["cl", "clap", ["cap", "lap", "tap"]],
    ["cl", "clean", ["cean", "lean", "mean"]],
    ["cl", "cloud", ["coud", "loud", "proud"]],
    ["dr", "drum", ["rum", "hum", "dum"]],
    ["dr", "dress", ["ress", "press", "desk"]],
    ["dr", "dragon", ["ragon", "wagon", "flagon"]],
    ["sw", "swim", ["sim", "win", "dim"]],
    ["sw", "sweet", ["seet", "weet", "street"]],
    ["pl", "plant", ["pant", "land", "sand"]],
    ["pl", "plate", ["pate", "late", "slate"]],
    ["sm", "smile", ["mile", "pile", "tile"]],
    ["sm", "smoke", ["moke", "poke", "spoke"]],
    ["sk", "skate", ["kate", "late", "state"]],
    ["sc", "scarf", ["carf", "sharf", "starf"]],
    ["pr", "present", ["pesent", "resent", "pleasant"]],
    ["br", "bridge", ["ridge", "badge", "fridge"]],
    ["cr", "crab", ["cab", "rab", "grab"]],
    ["sl", "sled", ["led", "sed", "shed"]]
  ];
  const BLENDS_END = [
    ["st", "nest", ["ness", "net", "nesk"]],
    ["st", "fast", ["fass", "fat", "fasp"]],
    ["st", "list", ["liss", "lit", "lisk"]],
    ["nd", "hand", ["han", "hang", "hant"]],
    ["nd", "pond", ["pon", "pong", "pont"]],
    ["nd", "friend", ["frien", "frieng", "frient"]],
    ["mp", "jump", ["jum", "jung", "junt"]],
    ["mp", "lamp", ["lam", "lang", "lant"]],
    ["mp", "stamp", ["stam", "stang", "stant"]],
    ["nk", "think", ["thin", "thing", "thint"]],
    ["nk", "skunk", ["skun", "skung", "skunt"]],
    ["nk", "drink", ["drin", "dring", "drint"]],
    ["lt", "belt", ["bell", "bet", "belk"]],
    ["lt", "melt", ["mell", "met", "melk"]],
    ["ft", "gift", ["giff", "git", "gilt"]],
    ["ft", "soft", ["soff", "sot", "solt"]],
    ["nt", "tent", ["ten", "teng", "telt"]],
    ["nt", "plant", ["plan", "plang", "plalt"]],
    ["sk", "desk", ["dess", "det", "delt"]],
    ["sp", "wasp", ["wass", "wat", "walt"]]
  ];
  const RCONTROL = [
    ["ar", "car", ["can", "cap", "cow"]],
    ["ar", "star", ["stay", "sit", "sun"]],
    ["ar", "shark", ["shack", "shake", "sock"]],
    ["ar", "farm", ["fame", "foam", "flame"]],
    ["ar", "barn", ["bane", "bone", "ban"]],
    ["ar", "garden", ["gaden", "golden", "guiding"]],
    ["or", "fork", ["fox", "fun", "face"]],
    ["or", "corn", ["can", "cone", "cane"]],
    ["or", "storm", ["stone", "stem", "steam"]],
    ["or", "horse", ["hose", "house", "hose"]],
    ["or", "morning", ["moaning", "meaning", "mooning"]],
    ["or", "short", ["shoot", "shot", "shout"]],
    ["er", "tiger", ["title", "table", "tent"]],
    ["er", "winter", ["winner", "wintry", "windy"]],
    ["er", "farmer", ["famous", "fainter", "flamer"]],
    ["er", "under", ["udder", "ulcer", "unit"]],
    ["ir", "bird", ["bed", "bad", "bud"]],
    ["ir", "girl", ["goal", "gull", "gill"]],
    ["ir", "shirt", ["shoot", "shout", "shut"]],
    ["ir", "thirty", ["thorny", "thawing", "tidy"]],
    ["ir", "first", ["fist", "feast", "fussed"]],
    ["ir", "circle", ["cycle", "sickle", "suckle"]],
    ["ur", "turtle", ["total", "table", "tickle"]],
    ["ur", "purple", ["people", "pupil", "papal"]],
    ["ur", "burn", ["bone", "bane", "boon"]],
    ["ur", "nurse", ["noose", "nose", "news"]],
    ["ur", "curl", ["cool", "coal", "call"]],
    ["ur", "Thursday", ["Tuesday", "thorough", "thirsty"]]
  ];
  const RC_EXAMPLE = { ar: "car", or: "corn", er: "her", ir: "bird", ur: "turn" };
  const MAGIC_E = [
    ["kit", "kite", ["kitten", "bite", "knit"]],
    ["cap", "cape", ["cake", "keep", "carp"]],
    ["tap", "tape", ["tip", "top", "trap"]],
    ["not", "note", ["nose", "net", "knot"]],
    ["cub", "cube", ["cup", "tub", "club"]],
    ["tub", "tube", ["tab", "cub", "tubby"]],
    ["rob", "robe", ["rope", "rib", "robin"]],
    ["plan", "plane", ["plate", "plant", "plain"]],
    ["pin", "pine", ["pain", "pan", "pint"]],
    ["hop", "hope", ["hip", "rope", "hoop"]],
    ["mad", "made", ["maid", "mud", "mode"]],
    ["rid", "ride", ["road", "red", "rider"]],
    ["cut", "cute", ["coat", "cot", "cult"]],
    ["hug", "huge", ["hut", "hush", "hedge"]],
    ["can", "cane", ["corn", "cone", "candy"]],
    ["man", "mane", ["main", "moan", "many"]],
    ["fin", "fine", ["find", "fan", "fainted"]],
    ["dim", "dime", ["dam", "dome", "dinner"]],
    ["rat", "rate", ["rot", "root", "rattle"]],
    ["hat", "hate", ["heat", "hot", "hatch"]],
    ["pan", "pane", ["pain", "pen", "panda"]],
    ["tim", "time", ["team", "tame", "timber"]],
    ["slid", "slide", ["slim", "sled", "sliding"]],
    ["strip", "stripe", ["strap", "stir", "stripping"]],
    ["spin", "spine", ["spun", "span", "spinning"]],
    ["shin", "shine", ["shun", "shone", "shiny"]],
    ["bit", "bite", ["boat", "bat", "bitten"]],
    ["fat", "fate", ["feet", "fit", "fatter"]],
    ["pet", "Pete", ["pat", "peat", "petting"]],
    ["win", "wine", ["wind", "wan", "winner"]],
    ["grip", "gripe", ["grape", "grim", "gripping"]],
    ["cod", "code", ["cold", "cud", "coded"]],
    ["rip", "ripe", ["rope", "rap", "ripping"]],
    ["tot", "tote", ["toot", "tot", "toddle"]]
  ];
  const VOWEL_TEAMS = [
    ["ai", "rain", ["ran", "run", "rock"]],
    ["ai", "train", ["tan", "ten", "turn"]],
    ["ai", "paint", ["pant", "pint", "punt"]],
    ["ai", "snail", ["snap", "snarl", "snuck"]],
    ["ee", "feet", ["fat", "fit", "fun"]],
    ["ee", "tree", ["trap", "trip", "true"]],
    ["ee", "sleep", ["slap", "slip", "slop"]],
    ["ee", "green", ["grin", "grain", "groan"]],
    ["oa", "boat", ["bat", "bit", "bug"]],
    ["oa", "toast", ["tost", "test", "tusk"]],
    ["oa", "coach", ["cot", "catch", "cash"]],
    ["oa", "road", ["rod", "red", "rid"]],
    ["ay", "play", ["plan", "plum", "plop"]],
    ["ay", "crayon", ["cranny", "crown", "crumb"]],
    ["ay", "today", ["toddy", "tidy", "tundra"]],
    ["ay", "stay", ["sty", "stun", "stem"]],
    ["ea", "seat", ["sat", "set", "sit"]],
    ["ea", "beach", ["batch", "botch", "budge"]],
    ["ea", "dream", ["drum", "dram", "drone"]],
    ["ea", "leaf", ["left", "loft", "lift"]],
    ["oo", "moon", ["man", "mine", "mane"]],
    ["oo", "spoon", ["spin", "span", "spun"]],
    ["oo", "broom", ["brim", "bran", "brunt"]],
    ["oo", "school", ["skull", "scold", "scald"]],
    ["ow", "snow", ["snap", "sun", "spin"]],
    ["ow", "yellow", ["yelp", "yell", "yonder"]],
    ["ow", "window", ["winded", "winner", "wander"]],
    ["ow", "elbow", ["elbob", "album", "elder"]],
    ["ie", "pie", ["pin", "pen", "pat"]],
    ["ue", "glue", ["glum", "glad", "gland"]],
    ["ew", "flew", ["flat", "flip", "flop"]],
    ["aw", "straw", ["strap", "strip", "strut"]]
  ];
  const INFLECT = [
    ["jump", "jumped", "Yesterday, Sam __ over the puddle.", ["jumping", "jumps", "jump"]],
    ["play", "playing", "Right now, Maya is __ outside.", ["played", "plays", "play"]],
    ["run", "runs", "Every day, Leo __ to the bus.", ["run", "running", "runner"]],
    ["bake", "baked", "Last night, we __ cookies.", ["bakes", "baking", "bake"]],
    ["kick", "kicked", "Yesterday, Zoe __ the winning goal.", ["kicking", "kicks", "kick"]],
    /* Distractors have to be real words. A printed nonword teaches a spelling that
       does not exist, and the child sees it just as long as the right answer. */
    ["read", "reading", "Right now, Dad is __ a book.", ["reads", "read", "reader"]],
    ["help", "helps", "Every morning, Ben __ his little sister.", ["helping", "help", "helper"]],
    ["climb", "climbed", "Last week, we __ the big hill.", ["climbs", "climbing", "climb"]]
  ];
  const SIGHT = {
    /* The tiers have to stay disjoint. "said" sat in both step 1 and step 2, so a
       word a child had already mastered kept reappearing as new work and the two
       steps stopped meaning different things. It lives in step 2 only. */
    1: ["the", "and", "see", "can", "you", "my", "go", "we", "like", "is", "to", "in", "it", "at", "me", "up", "am", "do", "he", "she", "has", "look", "play", "on", "for"],
    2: ["they", "have", "was", "are", "what", "said", "come", "some", "here", "want", "little", "from", "when", "out", "her", "his", "how", "who", "went", "saw", "now", "down", "over", "under", "ride"],
    3: ["because", "before", "their", "would", "could", "right", "goes", "always", "together", "around", "very", "every", "does", "again", "about", "which", "where", "why", "these", "those", "know", "found", "been", "first", "after"]
  };
  const CLOZE = [
    [1, "I ___ a big dog.", "see", ["tree", "sun", "sit"]],
    [1, "We ___ run fast.", "can", ["cat", "cup", "cake"]],
    [1, "I like ___ play.", "to", ["top", "tap", "ten"]],
    [2, "Where ___ you go?", "did", ["dog", "dot", "day"]],
    [2, "They ___ two cats.", "have", ["hat", "him", "her"]],
    [2, 'He ___, "Hello!"', "said", ["sand", "sad", "side"]],
    [2, "I want to ___ outside.", "play", ["plan", "pail", "park"]],
    [3, "I wear a coat ___ it is cold.", "because", ["before", "between", "below"]],
    /* The old frame here was "We play ___ after school", where "tomorrow" reads
       just as well as "together". A cloze item has to leave exactly one word that
       fits. */
    [3, "We hold hands and walk ___ to the bus.", "together", ["tomorrow", "yesterday", "under"]],
    [3, "She ___ to school every day.", "goes", ["gone", "grow", "good"]],
    [1, "The cat is ___ the box.", "in", ["it", "if", "is"]],
    [1, "Come ___ with me.", "play", ["plan", "place", "pail"]],
    [1, "I can ___ a bird.", "see", ["sit", "set", "say"]],
    [2, "We ___ to the park yesterday.", "went", ["want", "wet", "win"]],
    [2, "___ is your backpack?", "Where", ["What", "When", "There"]],
    [2, "The dog ran ___ the table.", "under", ["until", "uncle", "upon"]],
    [3, "I know ___ the sun sets.", "why", ["who", "was", "wow"]],
    [3, "They ___ a shiny rock at the beach.", "found", ["fond", "fund", "from"]],
    [3, "___ shoes are these?", "Whose", ["Where", "What", "When"]],
    [1, "The sun is ___ today.", "out", ["off", "on", "odd"]],
    [1, "I ___ my mom.", "love", ["live", "leaf", "lot"]],
    [2, "We saw a bird ___ its nest.", "build", ["built", "bald", "blend"]],
    /* "in the shelf" is something people really say, so the old frame had two
       defensible answers. A wall only takes "on". */
    [2, "The picture hangs ___ the wall.", "on", ["of", "if", "an"]],
    [3, "He knew the answer ___ he studied.", "because", ["before", "beside", "between"]],
    [3, "The team played well, ___ they lost.", "but", ["because", "both", "been"]],
    [1, "My dog can ___ fast.", "run", ["ran", "rug", "rip"]],
    [1, "I ___ six years old.", "am", ["at", "an", "as"]],
    [1, "We ___ to the park.", "go", ["got", "gas", "gum"]],
    [1, "She ___ a red hat.", "has", ["his", "ham", "hop"]],
    [1, "Look ___ me!", "at", ["an", "as", "ax"]],
    [1, "The ball is ___ me.", "for", ["fun", "fan", "fin"]],
    [2, "___ do you want for lunch?", "What", ["That", "With", "Went"]],
    [2, "The kite went ___ the trees.", "over", ["ever", "oven", "offer"]],
    [2, "My mom said we ___ leave soon.", "must", ["most", "mist", "mask"]],
    [2, "He ___ his bike to school.", "rides", ["rider", "ride", "riding"]],
    [2, "Please put your coat ___ the hook.", "on", ["in", "of", "at"]],
    [2, "We will ___ home after the game.", "come", ["came", "comb", "calm"]],
    [3, "The cat hid ___ the bed.", "under", ["upon", "until", "uncle"]],
    [3, "She ran fast, ___ she still lost the race.", "but", ["because", "before", "both"]],
    [3, "Please tell me ___ you finish.", "when", ["what", "which", "whose"]],
    [3, "We wash our hands ___ we eat.", "before", ["beside", "between", "behind"]],
    [3, "That is the same book ___ mine.", "as", ["is", "at", "an"]],
    [3, "I will wait ___ you are ready.", "until", ["under", "uncle", "upon"]]
  ];
  const OPPOSITES = [
    ["big", "small", ["tall", "round", "wide"]],
    ["hot", "cold", ["warm", "wet", "dry"]],
    ["fast", "slow", ["quick", "loud", "tall"]],
    ["up", "down", ["over", "under", "tall"]],
    ["happy", "sad", ["glad", "silly", "kind"]],
    ["day", "night", ["noon", "sun", "sky"]],
    ["open", "closed", ["wide", "round", "tall"]],
    ["loud", "quiet", ["noisy", "fast", "big"]],
    ["full", "empty", ["heavy", "tall", "deep"]],
    ["strong", "weak", ["brave", "hard", "fast"]],
    ["tall", "short", ["long", "high", "wide"]],
    ["wet", "dry", ["damp", "cold", "soft"]],
    ["first", "last", ["next", "best", "most"]],
    ["soft", "hard", ["smooth", "warm", "light"]],
    ["light", "heavy", ["bright", "tall", "thin"]],
    ["near", "far", ["close", "here", "next"]],
    ["clean", "dirty", ["tidy", "shiny", "neat"]],
    ["front", "back", ["side", "top", "middle"]]
  ];
  const CATEGORIES = [
    ["an animal", "tiger", ["chair", "apple", "truck"]],
    ["a fruit", "banana", ["dog", "sock", "ball"]],
    ["something you wear", "jacket", ["pizza", "cloud", "rock"]],
    ["something that flies", "helicopter", ["flower", "fork", "frog"]],
    ["a sport", "soccer", ["sleeping", "cooking", "singing"]],
    ["an insect", "ant", ["bird", "cow", "shark"]],
    ["a vegetable", "carrot", ["cookie", "candy", "cake"]],
    ["something cold", "ice cream", ["soup", "fire", "sun"]],
    ["a place to learn", "school", ["bathtub", "closet", "garage"]],
    ["an ocean animal", "dolphin", ["horse", "chicken", "squirrel"]],
    ["something with wheels", "bicycle", ["ladder", "pillow", "kite"]],
    ["a shape", "triangle", ["purple", "seven", "loud"]],
    ["something hot", "soup", ["snowman", "popsicle", "juice"]],
    ["a baby animal", "puppy", ["tree", "rock", "cloud"]],
    ["something round", "wheel", ["book", "door", "pencil"]]
  ];
  const SYNONYMS = [
    ["big", "huge", ["tiny", "loud", "soft"]],
    ["fast", "quick", ["slow", "tall", "cold"]],
    ["happy", "glad", ["angry", "sleepy", "sad"]],
    ["small", "tiny", ["giant", "wide", "tall"]],
    ["smart", "clever", ["silly", "slow", "loud"]],
    ["yell", "shout", ["whisper", "sleep", "walk"]],
    ["begin", "start", ["stop", "end", "wait"]],
    ["afraid", "scared", ["brave", "happy", "strong"]],
    ["cold", "chilly", ["warm", "hot", "wet"]],
    ["look", "watch", ["sleep", "eat", "run"]],
    ["pretty", "beautiful", ["ugly", "messy", "tall"]],
    ["angry", "mad", ["glad", "calm", "shy"]],
    ["jump", "leap", ["crawl", "sit", "swim"]],
    ["gift", "present", ["party", "box", "store"]],
    ["loud", "noisy", ["quiet", "soft", "slow"]],
    ["tired", "sleepy", ["awake", "hungry", "busy"]],
    ["funny", "silly", ["serious", "sad", "tall"]],
    ["wet", "soaked", ["dry", "warm", "clean"]],
    ["old", "ancient", ["new", "young", "fast"]],
    ["nice", "kind", ["mean", "rude", "loud"]]
  ];
  const CONTRACTIONS = [
    ["can not", "can't", ["can", "cat", "don't"]],
    ["do not", "don't", ["do", "dot", "can't"]],
    ["it is", "it's", ["is", "sit", "I'm"]],
    ["I am", "I'm", ["am", "in", "it's"]],
    ["is not", "isn't", ["is", "into", "wasn't"]],
    ["we will", "we'll", ["we", "will", "wall"]],
    ["you are", "you're", ["you", "yes", "we're"]],
    ["did not", "didn't", ["did", "dent", "don't"]]
  ];
  const COMPOUNDS = [
    ["sun", "shine", "sunshine", ["sunshoe", "shinesun", "sunny"]],
    ["rain", "bow", "rainbow", ["bowrain", "rainy", "raindow"]],
    ["cup", "cake", "cupcake", ["cakecup", "cupcap", "cuppy"]],
    ["base", "ball", "baseball", ["ballbase", "basebell", "basket"]],
    ["star", "fish", "starfish", ["fishstar", "starship", "stardust"]],
    ["back", "pack", "backpack", ["packback", "backpick", "sackpack"]],
    ["pan", "cake", "pancake", ["cakepan", "pincake", "pancape"]],
    ["fire", "fly", "firefly", ["flyfire", "fireflow", "flatfly"]],
    ["snow", "man", "snowman", ["mansnow", "snowmen", "sunman"]]
  ];
  const CONTEXT = [
    ["The gigantic truck was as big as a house. What does gigantic mean?", "Very big", ["Very small", "Very fast", "Very red"], 'The clue is "as big as a house."'],
    ["Sam was exhausted after the race, so he sat down to rest. What does exhausted mean?", "Very tired", ["Very hungry", "Very happy", "Very tall"], "The clue is that he needed to rest."],
    ["The hero was brave. She was not scared of anything. What does brave mean?", "Not scared", ["Very sleepy", "Very small", "Not fast"], "The next sentence tells you: not scared."],
    ["The cheetah is swift. It runs faster than any other animal. What does swift mean?", "Fast", ["Slow", "Furry", "Hungry"], 'The clue is "runs faster than any other animal."'],
    ["Maya felt proud when she won the spelling bee. What does proud mean?", "Happy about doing well", ["Mad about losing", "Scared of bees", "Sleepy at school"], "Winning made her feel good about her work."],
    ["The room was silent. Nobody made a single sound. What does silent mean?", "Very quiet", ["Very messy", "Very dark", "Very big"], "The clue is that nobody made a sound."],
    ["Leo was starving, so he ate two whole sandwiches. What does starving mean?", "Very hungry", ["Very sleepy", "Very angry", "Very fast"], "Eating two sandwiches shows how hungry he was."],
    ["The tiny ant crawled under the smallest leaf. What does tiny mean?", "Very small", ["Very slow", "Very green", "Very strong"], "The clue is the smallest leaf."],
    ["Kai was curious about the box, so he peeked inside. What does curious mean?", "Wanting to know", ["Feeling sleepy", "Feeling cold", "Wanting to leave"], "Peeking inside shows he wanted to know."],
    ["The path was slippery after the rain, so we walked slowly. What does slippery mean?", "Easy to slide on", ["Easy to see", "Very long", "Very clean"], "Rain makes paths slide-y, so we walk slowly."]
  ];
  const POSITIONS = [
    ["The star is above the box. Where is the star?", '<div style="font-size:34px;line-height:1.2">⭐<br>📦</div>', "On top of the box", ["Under the box", "Inside the box", "Behind the box"], "Above means on top."],
    ["The ball is under the chair. Where is the ball?", '<div style="font-size:34px;line-height:1.2">🪑<br>⚽</div>', "Below the chair", ["On the chair", "Far away", "In the sky"], "Under means below."],
    ["The spider is between the two webs. Where is the spider?", '<div style="font-size:34px">🕸️🕷️🕸️</div>', "In the middle", ["On the left", "On the right", "Up high"], "Between means in the middle."],
    ["The bird is next to the tree. Where is the bird?", '<div style="font-size:34px">🌳🐦</div>', "Beside the tree", ["Inside the tree", "Under the ground", "Far away"], "Next to means beside."],
    ["The frog is on top of the rock. Where is the frog?", '<div style="font-size:34px;line-height:1.2">🐸<br>🪨</div>', "Above the rock", ["Under the rock", "Behind the rock", "In the water"], "On top means above."],
    ["The apple is inside the basket. Where is the apple?", '<div style="font-size:34px">🧺🍎</div>', "In the basket", ["On the roof", "Under the table", "Next to the door"], "Inside means in."]
  ];
  const STORIES = {
    1: [
      { p: "Sam has a red ball. He kicks it far.", q: "What does Sam have?", a: "A red ball", w: ["A blue kite", "A big hat", "A soft doll"], ex: "The first sentence says Sam has a red ball." },
      { p: "The dog runs to the park. It jumps and plays.", q: "Where does the dog run?", a: "To the park", w: ["To the shop", "To the pond", "To the barn"], ex: "The story says the dog runs to the park." },
      { p: "Mia sees a bug. The bug is little and green.", q: "What color is the bug?", a: "Green", w: ["Brown", "Black", "White"], ex: "The story says the bug is green." },
      { p: "Dad and I bake a cake. It smells so good.", q: "What do they bake?", a: "A cake", w: ["A pie", "A bun", "A loaf"], ex: "They bake a cake together." },
      { p: "The cat naps on the bed. It is soft and warm.", q: "Where does the cat nap?", a: "On the bed", w: ["On the rug", "On the sofa", "In the box"], ex: "The cat naps on the bed." },
      { p: "Leo has a fast bike. He rides it to the shop.", q: "How does Leo get to the shop?", a: "He rides his bike", w: ["He takes his sled", "He pulls his wagon", "He rides his horse"], ex: "Leo rides his fast bike." },
      { p: "Ben got new red boots. He jumps in every puddle.", q: "What did Ben get?", a: "New red boots", w: ["New blue hats", "New tan socks", "New pink gloves"], ex: "The first sentence says new red boots." },
      { p: "The bus is big and yellow. It takes kids to school.", q: "Where does the bus take the kids?", a: "To school", w: ["To camp", "To town", "To daycare"], ex: "The bus takes kids to school." },
      { p: "Nia draws a sun. She uses her yellow crayon.", q: "What does Nia use?", a: "A yellow crayon", w: ["A purple crayon", "A green marker", "A brown pencil"], ex: "She uses her yellow crayon." },
      { p: "The pup digs a hole. He hides his bone in it.", q: "What does the pup hide?", a: "His bone", w: ["His ball", "His sock", "His dish"], ex: "He hides his bone in the hole." },
      { p: "Ana claps for her team. They win the big game.", q: "Who wins the game?", a: "Her team", w: ["Her coach", "Her class", "Her dad"], ex: "The story says they win." },
      { p: "It is hot today. We eat cold ice pops on the steps.", q: "What do the kids eat?", a: "Cold ice pops", w: ["Hot corn bread", "Warm apple pie", "Cold fish sticks"], ex: "The kids eat cold ice pops because it is hot." },
      { p: "Max has a red kite. The wind takes it up, up, up.", q: "What takes the kite up?", a: "The wind", w: ["The rain", "The bird", "The rope"], ex: "The wind takes the kite up." },
      { p: "The hen sits on her eggs. Soon, three chicks pop out.", q: "How many chicks pop out?", a: "Three", w: ["Seven", "Eight", "Four"], ex: "The story says three chicks." }
    ],
    2: [
      { p: "Zoe lost her tooth at lunch. She was scared at first, but her teacher smiled and gave her a tiny tooth box. Zoe felt better.", q: "How did Zoe feel at the end?", a: "Better", w: ["Scared", "Angry", "Sleepy"], ex: "She was scared at first, but the teacher helped, so she felt better." },
      { p: "First, Ben put on his cleats. Next, he grabbed his soccer ball. Last, he ran to the field for the big game.", q: "What did Ben do first?", a: "Put on his cleats", w: ["Ran to the field", "Grabbed his ball", "Played the game"], ex: 'The word "first" tells you: cleats came first.' },
      { p: "The little hedgehog wanted to be fast like the wind. He practiced running every single morning. Soon, he won the forest race.", q: "Why did the hedgehog win the race?", a: "He practiced every morning", w: ["He was born a fast runner", "He slept in every morning", "He asked the wind for help"], ex: "All that practice made him faster." },
      { p: "It rained all day, so recess was inside. Maya taught her friends a new card game, and everyone laughed a lot.", q: "Why was recess inside?", a: "It rained all day", w: ["The sun was too hot", "It snowed all day", "The card game ended"], ex: "The rain kept everyone inside." },
      { p: "Kai planted a seed and watered it every day. After many weeks, a tall sunflower grew taller than Kai.", q: "What is this story mostly about?", a: "Kai growing a sunflower", w: ["Kai baking a tall cake", "Kai counting the weeks", "Kai losing a small seed"], ex: "Every sentence is about the seed growing." },
      { p: "The firefighter heard a kitten crying in a tall tree. She climbed up, scooped the kitten gently, and brought it down safely.", q: "How did the firefighter help?", a: "She rescued the kitten from the tree", w: ["She planted a new tree in the yard", "She gave the kitten a bath at home", "She cut down the tall tree with a saw"], ex: "She climbed the tree and saved the kitten." },
      { p: "Omar forgot his lunch at home. His friend Tara shared her sandwich and an apple with him. Omar said she was a true friend.", q: "Why did Omar call Tara a true friend?", a: "She shared her lunch with him", w: ["She carried his bag for him", "She took his apple to class", "She went to his home for lunch"], ex: "Sharing her lunch showed she was a good friend." },
      { p: "The little robot could not reach the top shelf. It stacked three books, climbed up carefully, and grabbed the shiny bolt it needed.", q: "How did the robot solve its problem?", a: "It stacked books and climbed up", w: ["It read books and sat on a shelf", "It pushed the tall shelf over", "It waited for the bolt to fall"], ex: "It made steps out of books." },
      { p: "First the tadpole swims in the pond. Next it grows two back legs. Last it becomes a frog and hops onto land.", q: "What happens last?", a: "It becomes a frog", w: ["It swims in a pond", "It grows back legs", "It becomes a fish"], ex: "The word last tells you: it becomes a frog." },
      { p: "Dee planted two seeds. She watered one every day and forgot the other. Only the watered seed grew into a flower.", q: "Why did only one seed grow?", a: "Only one seed got water", w: ["Only one seed was big", "A bird ate the other seed", "Dee planted one seed late"], ex: "The watered seed grew, the forgotten one did not." },
      { p: "The wind blew off Papa's hat. It rolled down the street, bounced off a bench, and landed right on a sleeping dog.", q: "Where did the hat land?", a: "On a sleeping dog", w: ["On a wooden bench", "On a windy street", "On a tall oak tree"], ex: "The hat landed right on the dog." },
      { p: "Ruby practiced tying her shoes every night. At first the loops fell apart. On Friday, she tied a perfect bow all by herself.", q: "How did Ruby learn to tie her shoes?", a: "She practiced every night", w: ["She bought new red shoes", "She asked her mom to help", "She watched a shoe video"], ex: "Nightly practice made it work." },
      { p: "The class planted a garden. Nia watered the beans, Sam pulled the weeds, and Mr. Cole built a small fence to keep rabbits out.", q: "Why did Mr. Cole build a fence?", a: "To keep rabbits out", w: ["To water the beans", "To pull up the weeds", "To hold the garden up"], ex: "The fence kept rabbits out of the garden." },
      { p: "A storm knocked out the lights, so Papa lit candles. We told stories in the flicker and laughed so hard we forgot the dark.", q: "What did the family do when the lights went out?", a: "Told stories by candlelight", w: ["Went to the store for lights", "Fell asleep in the dark room", "Fixed the wires in the storm"], ex: "They lit candles and told stories." }
    ],
    3: [
      { p: "Cheetahs are the fastest land animals on Earth. They can run 70 miles per hour, but only for a short time. Then they must rest and catch their breath.", q: "What is the main idea?", a: "Cheetahs are very fast runners", w: ["Cheetahs love to sleep in trees", "Cheetahs run for a long time", "Cheetahs hunt only at night"], ex: "Every sentence is about how fast cheetahs are." },
      { p: "Spiders are not insects. Insects have six legs, but spiders have eight. Spiders also spin silk webs to catch their food.", q: "How are spiders different from insects?", a: "Spiders have eight legs", w: ["Spiders have six legs", "Spiders have silk wings", "Spiders are small insects"], ex: "The passage says insects have six legs and spiders have eight." },
      { p: "The sun is a star. It gives Earth light and heat. Without the sun, plants could not grow and it would be too cold to live here.", q: "Why is the sun important?", a: "It gives us light and heat", w: ["It gives us rain and snow", "It keeps the plants cold", "It comes out at night time"], ex: "The passage says the sun gives light and heat." },
      { p: "Hummingbirds are tiny birds that flap their wings about 50 times every second. They can even fly backward. Most birds cannot do that.", q: "What makes hummingbirds special?", a: "They can fly backward", w: ["They can flap one wing", "They can grow very big", "They can swim underwater"], ex: "The passage says most birds cannot fly backward, but hummingbirds can." },
      { p: "Marcus wanted to try out for the swim team, but he was nervous. His sister said being nervous means you care. Marcus tried out anyway and made the team.", q: "What lesson does this story teach?", a: "Try even when you feel nervous", w: ["Stay home when you feel nervous", "Ask your sister to swim for you", "Give up when the team is hard"], ex: "Marcus felt nervous but tried anyway, and it worked out." },
      { p: "Recycling turns old things into new things. Paper can become new paper, and plastic bottles can even become playground slides. Recycling helps keep Earth clean.", q: "What is this passage mostly about?", a: "How recycling helps Earth", w: ["How to make plastic slides", "How paper is made at home", "How to buy soda bottles"], ex: "The whole passage explains what recycling does." },
      { p: "Bats sleep all day and wake up at night. They use sound to find their way in the dark. A bat can eat hundreds of bugs in one night.", q: "What kind of writing is this?", a: "It teaches facts", w: ["It tells a joke", "It is a long poem", "It is a fairy tale"], ex: "It gives true information about real bats, so it teaches facts." },
      { p: "An octopus has eight arms and three hearts. If it loses an arm, it can grow a new one. It can even change color to hide.", q: "What can an octopus do if it loses an arm?", a: "Grow a new one", w: ["Find the lost arm", "Grow a new heart", "Lose two hearts"], ex: "The passage says it can grow a new arm." },
      { p: "Honey never goes bad. Bees make it from flower nectar and store it in wax rooms called cells. People have found honey that is thousands of years old.", q: "What do bees make honey from?", a: "Flower nectar", w: ["Sugar cubes", "Old tree bark", "Warm wax cells"], ex: "Bees make honey from flower nectar." },
      { p: "Astronauts float inside the space station because they are falling around Earth. Their food is strapped down so it does not drift away. Even their sleeping bags are tied to the wall.", q: "Why is the food strapped down?", a: "So it does not float away", w: ["So it does not get cold", "So it does not taste bad", "So the bags stay on the wall"], ex: "Everything floats, so food must be strapped down." },
      { p: "Jaya wanted the last swing, but a smaller kid was waiting too. She let him go first and pushed him high. His giant smile made her feel great.", q: "What does this story teach?", a: "Being kind feels good", w: ["Being first is better", "Pushing swings is hard", "Small kids are slower"], ex: "Letting him go first made her feel great." },
      { p: "A seed needs three things to grow: soil, water, and sunlight. The soil holds the roots. Water and sunlight give the plant energy to stretch up tall.", q: "Which is NOT something a seed needs?", a: "Wind", w: ["Soil", "Water", "Sunlight"], ex: "The passage lists only soil, water, and sunlight, so wind is not on the list." },
      { p: "Tom's kite crashed into the sand three times. He moved his hands lower on the string, ran faster, and the kite finally soared over the waves.", q: "What happened after Tom changed his grip and ran faster?", a: "The kite soared", w: ["The kite crashed", "The string broke", "The waves crashed"], ex: "His changes made the kite fly." },
      { p: "Emperor penguins take turns standing on the outside of their huddle, where the icy wind blows hardest. After a while, the outside birds rotate into the warm middle and others take their place.", q: "Why do the penguins rotate places?", a: "So everyone gets a turn in the warm middle", w: ["So the wind can blow the outside birds away", "So the birds can march in a straight line", "So they can find more fish under the ice"], ex: "Rotating shares the warm middle spot fairly." },
      { p: "Lightning is hotter than the surface of the sun, but it lasts less than a second. Thunder is the sound of air exploding outward from that heat. You see lightning first because light travels faster than sound.", q: "Why do you see lightning before you hear thunder?", a: "Light travels faster than sound", w: ["Sound travels faster than light", "Lightning is hotter than thunder", "Your eyes are faster than light"], ex: "Light reaches you faster than sound does." }
    ]
  };
  function genSounds(L) {
    if (L === 1) {
      const t1 = rint(1, 3);
      if (t1 === 1) {
        const [base, rh, no] = pick(RHYME_FAMS);
        const good2 = pick(rh);
        return q(
          "Which word rhymes with “".concat(base, "”?"),
          "",
          choicesFrom(good2, shuffle(no)),
          "".concat(cap(base), " and ").concat(good2, " end with the same sound."),
          "Which word rhymes with ".concat(base, "?")
        );
      }
      if (t1 === 3) {
        const [base, rh, no] = pick(RHYME_FAMS);
        const odd = pick(no);
        return q(
          "Which word does NOT rhyme with “".concat(base, "”?"),
          "",
          choicesFrom(odd, shuffle(rh).slice(0, 3)),
          "".concat(cap(odd), " ends with a different sound."),
          "Which word does not rhyme with ".concat(base, "?")
        );
      }
      const [w2, e, same, diff] = pick(BEGIN_SOUNDS);
      const good = pick(same);
      return q(
        "Which word starts with the same sound as “".concat(w2, "”?"),
        '<span style="font-size:44px">'.concat(e, "</span>"),
        choicesFrom(good, shuffle(diff)),
        "".concat(cap(w2), " and ").concat(good, " both start with the same sound."),
        "Which word starts with the same sound as ".concat(w2, "?")
      );
    }
    if (L === 2) {
      if (rint(0, 1)) {
        const [w3, e, wrongs] = pick(CVC);
        return q(
          'Blend the sounds: <span style="letter-spacing:6px">'.concat(w3.split("").join(" "), "</span><br>What word do they make?"),
          '<span style="font-size:40px">'.concat(e, "</span>"),
          choicesFrom(w3, wrongs),
          "Blended together, the sounds make “".concat(w3, ".”"),
          "Blend the sounds together. What word do the letters make?"
        );
      }
      const words = [["banana", 3], ["cat", 1], ["spider", 2], ["dinosaur", 3], ["sun", 1], ["basketball", 3], ["tiger", 2], ["helicopter", 4]];
      const [w2, n] = pick(words);
      return q(
        "Clap it out. How many syllables in “".concat(w2, "”?"),
        "",
        numChoices(n, [n - 1, n + 1, n + 2], 1, 5),
        "Try clapping while you say it: ".concat(w2, "."),
        "How many syllables are in the word ".concat(w2, "?")
      );
    }
    if (rint(0, 1)) {
      const sets = [["cat", "hat", "h", ["hot", "ham"]], ["run", "sun", "s", ["sit", "sad"]], ["big", "pig", "p", ["pin", "bag"]], ["make", "lake", "l", ["like", "look"]]];
      const [a, b, letter, wr] = pick(sets);
      const Q = q(
        "Change the first letter of “".concat(a, "” to “").concat(letter, ".” What new word do you get?"),
        "",
        choicesFrom(b, [a, ...wr]),
        "".concat(a, " becomes ").concat(b, "."),
        "Change the first letter of ".concat(a, " to ").concat(letter, ". What new word do you get?")
      );
      Q.nosay = true;
      return Q;
    }
    const mids = [["cat", "a"], ["dog", "o"], ["pig", "i"], ["sun", "u"], ["net", "e"]];
    const [w, v] = pick(mids);
    return q(
      "Which vowel is in the middle of “".concat(w, "”?"),
      "",
      choicesFrom(v, shuffle(["a", "e", "i", "o", "u"].filter((x) => x !== v)).slice(0, 3)),
      "".concat(w, " is spelled ").concat(w.split("").join(", "), ". The vowel ").concat(v, " is in the middle."),
      "Which vowel is in the middle of the word ".concat(w, "?")
    );
  }
  function genPhonics(L) {
    if (L === 1) {
      const t2 = rint(1, 3);
      if (t2 === 1) {
        const items = [["b", "ball", "🏀"], ["s", "sun", "☀️"], ["m", "moon", "🌙"], ["t", "tiger", "🐯"], ["d", "dog", "🐶"], ["p", "pig", "🐷"], ["r", "rocket", "🚀"], ["f", "fish", "🐟"]];
        const [ltr, word, e2] = pick(items);
        return q(
          "What letter does “".concat(word, "” start with?"),
          '<span style="font-size:44px">'.concat(e2, "</span>"),
          choicesFrom(ltr, shuffle(["b", "s", "m", "t", "d", "p", "r", "f", "k", "l"].filter((x) => x !== ltr)).slice(0, 3)),
          "".concat(cap(word), " starts with the letter ").concat(ltr, "."),
          "What letter does ".concat(word, " start with?")
        );
      }
      if (t2 === 2) {
        const caps = [["B", "b", ["d", "p", "q"]], ["D", "d", ["b", "p", "g"]], ["G", "g", ["q", "p", "j"]], ["R", "r", ["n", "m", "v"]], ["Q", "q", ["p", "g", "b"]], ["E", "e", ["a", "c", "o"]]];
        const [up, low, wr2] = pick(caps);
        return q(
          "Which is the lowercase letter ".concat(up, "?"),
          '<span style="font-size:44px;font-weight:800">'.concat(up, "</span>"),
          choicesFrom(low, wr2),
          "Big ".concat(up, " and small ").concat(low, " are the same letter."),
          "Find the small letter that matches big ".concat(up, ".")
        );
      }
      const [w, e] = pick(CVC);
      return q(
        "Which letter is at the END of “".concat(w, "”?"),
        '<span style="font-size:44px">'.concat(e, "</span>"),
        choicesFrom(w[w.length - 1], shuffle(["t", "g", "n", "d", "b", "p"].filter((x) => x !== w[w.length - 1])).slice(0, 3)),
        "".concat(w, " is spelled ").concat(w.split("").join(", "), ". It ends with ").concat(w[w.length - 1], "."),
        "Which letter is at the end of the word ".concat(w, "?")
      );
    }
    if (L === 2) {
      const t2 = rint(1, 3);
      if (t2 === 1) {
        const [w, e, wr2] = pick(CVC);
        const Q = q(
          "Which word matches the picture?",
          '<span style="font-size:48px">'.concat(e, "</span>"),
          choicesFrom(w, wr2),
          "Sound it out: ".concat(w.split("").join(", "), ". That makes ").concat(w, "."),
          "Which word matches the picture?"
        );
        Q.nosay = true;
        return Q;
      }
      if (t2 === 2) {
        const [dg, word2, wrongs2] = pick(DIGRAPHS);
        return q(
          "Which word starts with the “".concat(dg, "” sound?"),
          "",
          choicesFrom(word2, wrongs2),
          "".concat(cap(word2), " starts with ").concat(dg, "."),
          "Which word starts with the ".concat(SAY_SOUND[dg] || dg, " sound?")
        );
      }
      const [bl, word, wrongs] = pick(BLENDS);
      return q(
        "Which word starts with the “".concat(bl, "” blend?"),
        "",
        choicesFrom(word, wrongs),
        "".concat(cap(word), " starts with the ").concat(bl, " blend."),
        "Which word starts with the ".concat(bl.split("").join(", "), " blend?")
      );
    }
    const t = rint(1, 4);
    if (t === 1) {
      const [short, long, wr2] = pick(MAGIC_E);
      const Q = q(
        "Add a silent “e” to “".concat(short, ".” What word do you get?"),
        "",
        choicesFrom(long, [short, ...wr2 || []].filter((x) => x !== long)),
        "The silent e makes the vowel say its name: ".concat(long, "."),
        "Add a silent e to ".concat(short, ". What word do you get?")
      );
      Q.nosay = true;
      return Q;
    }
    if (t === 2) {
      const [tm, word, wrongs] = pick(VOWEL_TEAMS);
      return q(
        "Which word has the “".concat(tm, "” vowel team?"),
        "",
        choicesFrom(word, wrongs),
        "".concat(cap(word), " has the letters ").concat(tm, " working together."),
        "Which word has the ".concat(tm.split("").join(", "), " vowel team?")
      );
    }
    if (t === 3) {
      const [rc, word, wrongs] = pick(RCONTROL);
      const ex = RC_EXAMPLE[rc] || "her";
      return q(
        "Which word has the “".concat(rc, "” sound, like in “").concat(ex, "”?"),
        "",
        choicesFrom(word, wrongs),
        "Say ".concat(ex, " and listen to the middle. ").concat(cap(word), " has that same ").concat(rc, " sound."),
        "Which word has the ".concat(rc.split("").join(", "), " sound, the sound you hear in ").concat(ex, "?")
      );
    }
    const [base, ans, sent, wr] = pick(INFLECT);
    return q(
      'Which word finishes the sentence?<br><span class="passage">'.concat(sent.replace("__", "_____"), "</span>"),
      "",
      choicesFrom(ans, wr),
      "Try each ending out loud in the blank. “".concat(sent.replace("__", ans), "” is the one that matches the rest of the sentence."),
      "Which word finishes this sentence? ".concat(sent.replace("__", "blank"))
    );
  }
  function genSight(L) {
    const list = SIGHT[L];
    if (rint(0, 1)) {
      const w = pick(list);
      const Q = q(
        "Listen, then tap the word.",
        "",
        choicesFrom(w, shuffle(list.filter((x) => x !== w)).slice(0, 3)),
        "That word is “".concat(w, ".”"),
        "Find the word: ".concat(w, ". Tap the word ").concat(w, ".")
      );
      Q.nosay = true;
      return Q;
    }
    const items = CLOZE.filter((c) => c[0] === L);
    const [, sent, ans, wr] = pick(items.length ? items : CLOZE);
    return q(
      'Which word finishes the sentence?<br><span class="passage">'.concat(sent, "</span>"),
      "",
      choicesFrom(ans, wr),
      "Say the whole sentence with each word dropped in. Only one keeps it making sense: “".concat(sent.replace("___", ans), "”"),
      "Which word finishes this sentence? ".concat(sent.replace("___", "blank"))
    );
  }
  function genVocab(L) {
    if (L === 1) {
      const t0 = rint(1, 3);
      if (t0 === 1) {
        const [cat2, good, wrongs] = pick(CATEGORIES);
        return q(
          "Which one is ".concat(cat2, "?"),
          "",
          choicesFrom(cap(good), wrongs.map(cap)),
          "".concat(cap(good), " is ").concat(cat2, "."),
          "Which one is ".concat(cat2, "?")
        );
      }
      if (t0 === 3) {
        const sets = [["apple", "banana", "grape", "truck", "fruits"], ["dog", "cat", "horse", "chair", "animals"], ["red", "blue", "green", "seven", "colors"], ["sock", "shoe", "hat", "pizza", "things you wear"]];
        const [a2, b2, c, odd, label] = pick(sets);
        return q(
          "Which one does NOT belong?",
          "",
          choicesFrom(cap(odd), [a2, b2, c].map(cap)),
          "".concat(cap(a2), ", ").concat(b2, ", and ").concat(c, " are ").concat(label, ". ").concat(cap(odd), " is not."),
          "Which one does not belong? ".concat(a2, ", ").concat(b2, ", ").concat(c, ", or ").concat(odd, "?")
        );
      }
      const [a, b, wr2] = pick(OPPOSITES);
      return q(
        "What is the opposite of “".concat(a, "”?"),
        "",
        choicesFrom(b, wr2),
        "".concat(cap(a), " and ").concat(b, " are opposites."),
        "What is the opposite of ".concat(a, "?")
      );
    }
    if (L === 2) {
      const t2 = rint(1, 3);
      if (t2 === 1) {
        const [text, vis, ans, wr3, ex] = pick(POSITIONS);
        return q(text, vis, choicesFrom(ans, wr3), ex, text);
      }
      if (t2 === 2) {
        const [p1, p2, ans, wr3] = pick(COMPOUNDS);
        const Q2 = q(
          "Put the words together: ".concat(p1, " + ").concat(p2, " = ?"),
          "",
          choicesFrom(ans, wr3),
          "".concat(p1, " and ").concat(p2, " make ").concat(ans, "."),
          "Put the words together. ".concat(p1, " plus ").concat(p2, " makes what word?")
        );
        Q2.nosay = true;
        return Q2;
      }
      const [a, b, wr2] = pick(OPPOSITES);
      return q(
        "What is the opposite of “".concat(a, "”?"),
        "",
        choicesFrom(b, wr2),
        "".concat(cap(a), " and ").concat(b, " are opposites."),
        "What is the opposite of ".concat(a, "?")
      );
    }
    const t = rint(1, 3);
    if (t === 1) {
      const [a, b, wr2] = pick(SYNONYMS);
      return q(
        "Which word means the same as “".concat(a, "”?"),
        "",
        choicesFrom(b, wr2),
        "".concat(cap(a), " and ").concat(b, " mean almost the same thing."),
        "Which word means the same as ".concat(a, "?")
      );
    }
    if (t === 2) {
      const [text, ans, wr2, ex] = pick(CONTEXT);
      return q(text, "", choicesFrom(ans, wr2), ex, text);
    }
    const [long, short, wr] = pick(CONTRACTIONS);
    const Q = q(
      "Which word is a short way to say “".concat(long, "”?"),
      "",
      choicesFrom(short, wr),
      "“".concat(long, "” squeezes into “").concat(short, ".”"),
      "Which word is a short way to say ".concat(long, "?")
    );
    Q.nosay = true;
    return Q;
  }
  function genStory(L) {
    const s = pick(STORIES[L]);
    const spoken = "Listen to the story. ".concat(s.p, " Now here is the question. ").concat(s.q);
    return q(
      '<span class="passage">'.concat(s.p, "</span>").concat(s.q),
      "",
      choicesFrom(s.a, s.w),
      s.ex || "",
      spoken
    );
  }
  function genNum2(L) {
    const t = rint(1, 7);
    if (t === 1) {
      const tens2 = rint(2, 9), ones = rint(0, 9);
      const n2 = tens2 * 10 + ones;
      return q(
        "What number do the blocks show?",
        mpBaseTen(n2),
        numChoices(n2, [tens2 + ones, n2 + 10, n2 - 1, ones * 10 + tens2], 1, 120),
        "".concat(tens2, " tall rods are ").concat(tens2 * 10).concat(ones ? ", and ".concat(ones, " little cubes make ").concat(n2) : "", "."),
        "Look at the blocks. Each tall rod is one ten and each little cube is one. What number do the blocks show?"
      );
    }
    if (t === 2) {
      const tens2 = rint(2, 9), ones = rint(1, 9);
      const n2 = tens2 * 10 + ones;
      return q(
        "".concat(tens2, " tens and ").concat(ones, " ones. What number is that?"),
        "",
        numChoices(n2, [tens2 + ones, ones * 10 + tens2, n2 + 1], 1, 120),
        "".concat(tens2, " tens is ").concat(tens2 * 10, ". Add ").concat(ones, " more and you have ").concat(n2, "."),
        "".concat(tens2, " tens and ").concat(ones, " ones. What number is that?")
      );
    }
    if (t === 3) {
      const ones = rint(1, 9);
      const n2 = 10 + ones;
      return q(
        "".concat(n2, " is 1 ten and how many ones?"),
        tenFrame(10) + tenFrame(ones),
        numChoices(ones, [n2, ones + 1, 10], 0, 20),
        "Fill one whole ten frame first. That is 10. The ".concat(ones, " left over are the ones."),
        "".concat(n2, " is 1 ten and how many ones?")
      );
    }
    if (t === 4) {
      const n2 = rint(15, 105);
      const more = rint(0, 1) === 1;
      return q(
        "What is 10 ".concat(more ? "more" : "less", " than ").concat(n2, "?"),
        "",
        numChoices(more ? n2 + 10 : n2 - 10, [more ? n2 + 1 : n2 - 1, n2, more ? n2 + 20 : n2 - 20], 1, 120),
        "Ten ".concat(more ? "more" : "less", " changes only the tens digit. ").concat(n2, " becomes ").concat(more ? n2 + 10 : n2 - 10, "."),
        "What is 10 ".concat(more ? "more" : "less", " than ").concat(n2, "?")
      );
    }
    if (t === 5) {
      const base = rint(21, 79);
      const key = base + rint(3, 18);
      const set2 = [];
      let g2 = 0;
      while (set2.length < 3 && g2++ < 300) {
        const v = base - rint(1, Math.min(19, base - 2));
        if (v > 0 && v !== base && v !== key && set2.indexOf(v) < 0) set2.push(v);
      }
      return q(
        "Which number is greater than ".concat(base, "?"),
        "",
        choicesFrom(String(key), set2.map(String)),
        "".concat(key, " is bigger than ").concat(base, ". Compare the tens digit first, then the ones."),
        "Which number is greater than ".concat(base, "?")
      );
    }
    if (t === 6) {
      const n2 = rint(37, 116);
      return q(
        "Count on. ".concat(n2 - 2, ", ").concat(n2 - 1, ", ").concat(n2, ", what comes next?"),
        "",
        numChoices(n2 + 1, [n2 + 2, n2 - 3, n2 + 10], 1, 125),
        "Counting on by one: after ".concat(n2, " comes ").concat(n2 + 1, "."),
        "Count on. ".concat(n2 - 2, ", ").concat(n2 - 1, ", ").concat(n2, ". What comes next?")
      );
    }
    const tens = rint(2, 9);
    const n = tens * 10 + rint(0, 9);
    const set = [];
    let g = 0;
    while (set.length < 3 && g++ < 300) {
      const t2 = rint(1, 9);
      if (t2 === tens) continue;
      const v = t2 * 10 + rint(0, 9);
      if (v !== n && set.indexOf(v) < 0) set.push(v);
    }
    return q(
      "Which number has ".concat(tens, " tens?"),
      "",
      choicesFrom(String(n), set.map(String)),
      "".concat(n, " is ").concat(tens, " tens and ").concat(n % 10, " ones, so the tens digit is ").concat(tens, "."),
      "Which number has ".concat(tens, " tens?")
    );
  }
  function genOps2(L) {
    const t = rint(1, 7);
    if (t === 1) {
      const a = rint(5, 12), b = rint(3, Math.min(8, 20 - a));
      return q(
        "What is the sum?",
        mpColumn([a, b], "+"),
        numChoices(a + b, [a + b - 1, a + b + 1, a + b - 10], 0, 25),
        "Add the ones: ".concat(a, " and ").concat(b, " make ").concat(a + b, "."),
        "What is ".concat(a, " plus ").concat(b, "?")
      );
    }
    if (t === 2) {
      const a = rint(11, 20), b = rint(3, 9);
      return q(
        "What is the difference?",
        mpColumn([a, b], MP_MINUS),
        numChoices(a - b, [a - b + 1, a - b - 1, a + b], 0, 25),
        "Start at ".concat(a, " and count back ").concat(b, " to land on ").concat(a - b, "."),
        "What is ".concat(a, " minus ").concat(b, "?")
      );
    }
    if (t === 3) {
      const a = pick([7, 8, 9]);
      const need = 10 - a;
      const b = rint(need + 1, 9);
      const rest = b - need;
      return q(
        "".concat(a, " + ").concat(b, ". First make a ten: ").concat(a, " + ").concat(need, " = 10. How many are left to add?"),
        "",
        numChoices(rest, [b, need, rest + 1], 0, 10),
        "".concat(b, " splits into ").concat(need, " and ").concat(rest, ". The ").concat(need, " finishes the ten, so ").concat(rest, " is left, and ").concat(a, " plus ").concat(b, " is ").concat(a + b, "."),
        "".concat(a, " plus ").concat(b, ". First make a ten. ").concat(a, " plus ").concat(need, " equals 10. How many are left to add?")
      );
    }
    if (t === 4) {
      const x = rint(3, 9);
      let y = rint(3, 9);
      const sum = x + y;
      return q(
        "".concat(x, " + ").concat(y, " = ").concat(sum, ". Which one is also true?"),
        "",
        choicesFrom(
          "".concat(sum, " ").concat(MP_MINUS, " ").concat(y, " = ").concat(x),
          ["".concat(sum, " + ").concat(y, " = ").concat(x), "".concat(x, " ").concat(MP_MINUS, " ").concat(y, " = ").concat(sum), "".concat(y, " ").concat(MP_MINUS, " ").concat(sum, " = ").concat(x)]
        ),
        "They are a fact family. If ".concat(x, " and ").concat(y, " join to make ").concat(sum, ", then taking ").concat(y, " back off ").concat(sum, " leaves ").concat(x, "."),
        "".concat(x, " plus ").concat(y, " equals ").concat(sum, ". Which one is also true?")
      );
    }
    if (t === 5) {
      const n = rint(11, 89);
      return q(
        "".concat(n, " + 10 = ?"),
        "",
        numChoices(n + 10, [n + 1, n + 20, n - 10], 1, 120),
        "Adding a ten changes only the tens digit, so ".concat(n, " becomes ").concat(n + 10, "."),
        "What is ".concat(n, " plus 10?")
      );
    }
    if (t === 6) {
      const a = rint(4, 9) * 10, b = rint(1, 3) * 10;
      return q(
        "".concat(a, " ").concat(MP_MINUS, " ").concat(b, " = ?"),
        "",
        numChoices(a - b, [a - b - 10, a - b + 10, a + b], 0, 100),
        "".concat(a / 10, " tens take away ").concat(b / 10, " tens leaves ").concat((a - b) / 10, " tens, which is ").concat(a - b, "."),
        "What is ".concat(a, " minus ").concat(b, "?")
      );
    }
    const who = pick(KID_NAMES);
    const part = rint(3, 9);
    const total = rint(part + 3, 20);
    const thing = pick(["stickers", "marbles", "shells", "buttons", "beads", "acorns"]);
    return q(
      "".concat(who, " needs ").concat(total, " ").concat(thing, " in all and already has ").concat(part, ". How many more are needed?"),
      "",
      numChoices(total - part, [total + part, total, part], 0, 25),
      "Count on from ".concat(part, " up to ").concat(total, ". That is ").concat(total - part, " more."),
      "".concat(who, " needs ").concat(total, " ").concat(thing, " in all and already has ").concat(part, ". How many more are needed?")
    );
  }
  function genNum3() {
    const t = rint(1, 7);
    if (t === 1) {
      const h2 = rint(1, 9), te = rint(0, 9), o = rint(0, 9);
      const n2 = h2 * 100 + te * 10 + o;
      const which = pick([["hundreds", h2 * 100, h2], ["tens", te * 10, te], ["ones", o, o]].filter((x) => x[2] > 0));
      return q(
        "In ".concat(n2, ", what is the digit in the ").concat(which[0], " place worth?"),
        mpBaseTen(n2),
        numChoices(which[1], [which[2], n2, which[1] === 0 ? 1 : which[1] * 10], 0, 1e3),
        "The ".concat(which[2], " sits in the ").concat(which[0], " place, so it is worth ").concat(which[1], "."),
        "In the number ".concat(n2, ", what is the digit in the ").concat(which[0], " place worth?")
      );
    }
    if (t === 2) {
      const n2 = rint(120, 880);
      const step = pick([10, 100]);
      const more = rint(0, 1) === 1;
      return q(
        "What is ".concat(step, " ").concat(more ? "more" : "less", " than ").concat(n2, "?"),
        "",
        numChoices(more ? n2 + step : n2 - step, [more ? n2 + 1 : n2 - 1, n2, more ? n2 + step * 2 : n2 - step * 2], 0, 1e3),
        "".concat(step, " ").concat(more ? "more" : "less", " changes only the ").concat(step === 10 ? "tens" : "hundreds", " digit."),
        "What is ".concat(step, " ").concat(more ? "more" : "less", " than ").concat(n2, "?")
      );
    }
    if (t === 3) {
      const a = rint(100, 999);
      let b = a;
      if (rint(1, 6) > 1) {
        while (Math.abs(b - a) < 5) b = rint(100, 999);
      }
      const sym = a > b ? ">" : a < b ? "<" : "=";
      return q(
        "Which sign makes this true?<br>".concat(a, ' <b style="padding:0 12px">__</b> ').concat(b),
        "",
        choicesFrom(sym, ["<", ">", "="], { n: 3 }),
        a === b ? "".concat(a, " and ").concat(b, " are the same number, so they are equal.") : "".concat(a, " is ").concat(a > b ? "bigger" : "smaller", " than ").concat(b, ". Compare hundreds first, then tens, then ones. The open side faces the bigger number."),
        "".concat(a, ", blank, ").concat(b, ". Which sign makes it true? Greater than, less than, or equals?")
      );
    }
    if (t === 4) {
      const step = pick([5, 10, 25, 100]);
      const s0 = step === 100 ? rint(1, 6) * 100 : step === 25 ? rint(1, 8) * 25 : rint(2, 9) * step;
      return q(
        "Count by ".concat(step, "s. ").concat(s0, ", ").concat(s0 + step, ", ").concat(s0 + step * 2, ", what comes next?"),
        "",
        numChoices(s0 + step * 3, [s0 + step * 2 + 1, s0 + step * 4, s0 + step * 3 + step - 1], 0, 1e3),
        "Each jump adds ".concat(step, "."),
        "Count by ".concat(step, "s. ").concat(s0, ", ").concat(s0 + step, ", ").concat(s0 + step * 2, ". What comes next?")
      );
    }
    if (t === 5) {
      const half = rint(4, 12);
      const n2 = half * 2;
      return q(
        "".concat(n2, " is an even number. Which two equal numbers add up to ").concat(n2, "?"),
        "",
        choicesFrom("".concat(half, " + ").concat(half), ["".concat(half + 1, " + ").concat(half - 1), "".concat(half, " + ").concat(half + 1), "".concat(half - 1, " + ").concat(half - 1)]),
        "Even means it splits into two equal groups. Half of ".concat(n2, " is ").concat(half, ", and ").concat(half, " plus ").concat(half, " is ").concat(n2, "."),
        "".concat(n2, " is an even number. Which two equal numbers add up to ").concat(n2, "?")
      );
    }
    if (t === 6) {
      const s0 = rint(11, 29) * 10;
      return q(
        "Count back by tens. ".concat(s0, ", ").concat(s0 - 10, ", ").concat(s0 - 20, ", what comes next?"),
        "",
        numChoices(s0 - 30, [s0 - 29, s0 - 40, s0 - 31], 0, 400),
        "Each jump takes away one ten.",
        "Count back by tens. ".concat(s0, ", ").concat(s0 - 10, ", ").concat(s0 - 20, ". What comes next?")
      );
    }
    const h = rint(1, 9), r = rint(1, 99);
    const n = h * 100 + r;
    return q(
      "Which number is “".concat(mpWords(n), "”?"),
      "",
      numChoices(n, [h * 100 + r % 10 * 10 + Math.floor(r / 10), h * 100, n + 100], 100, 999),
      "".concat(cap(mpWords(n)), " is written ").concat(n, "."),
      "Which number is ".concat(mpWords(n), "?")
    );
  }
  function genOps3() {
    const t = rint(1, 6);
    if (t === 1) {
      const g = rint(2, 5), n = rint(2, 5);
      const e = pick(COUNT_EMOJI);
      return q(
        "".concat(g, " groups of ").concat(n, ". How many in all?"),
        '<div style="font-size:24px">'.concat(Array(g).fill(group(e, n)).join(" "), "</div>"),
        numChoices(g * n, [g + n, g * n + n, g * n - n], 1, 30),
        "Add one group at a time: ".concat(mpRepeat(n, g), " makes ").concat(g * n, "."),
        "".concat(g, " groups of ").concat(n, " ").concat(nameOf(e), "s. How many in all?")
      );
    }
    if (t === 2) {
      let rows = rint(2, 5), cols = rint(2, 5);
      let guard = 0;
      while (cols === rows && guard++ < 40) cols = rint(2, 5);
      if (cols === rows) cols = rows === 5 ? 4 : rows + 1;
      return q(
        "Which addition sentence matches the rows in this array?",
        mpArraySVG(rows, cols),
        choicesFrom(mpRepeat(cols, rows), [mpRepeat(rows, cols), mpRepeat(cols, rows + 1), mpRepeat(rows + 1, cols)]),
        "There are ".concat(rows, " rows with ").concat(cols, " in each row, so you add ").concat(cols, " a total of ").concat(rows, " times. That makes ").concat(rows * cols, "."),
        "Look at the array. Which addition sentence matches the rows?"
      );
    }
    if (t === 3) {
      const a = rint(15, 79);
      let b = rint(13, 49);
      if (a % 10 + b % 10 < 10) b = b - b % 10 + Math.max(10 - a % 10, 1);
      if (a + b > 99) b = Math.max(13, 99 - a);
      return q(
        "What is the sum?",
        mpColumn([a, b], "+"),
        numChoices(a + b, [a + b - 10, a + b + 10, a + b - 1], 10, 150),
        "Add the ones first. ".concat(a % 10, " and ").concat(b % 10, " make ").concat(a % 10 + b % 10, ", which is more than ten, so one ten moves over to the tens column."),
        "What is ".concat(a, " plus ").concat(b, "?")
      );
    }
    if (t === 4) {
      let a = rint(31, 95);
      let b = rint(12, Math.max(13, a - 10));
      if (a % 10 > b % 10) {
        const swap = b % 10;
        b = b - swap + (a % 10 + rint(1, 9 - a % 10));
      }
      if (b >= a) b = a - rint(11, 20);
      if (b < 10) b = rint(12, Math.max(13, a - 5));
      return q(
        "What is the difference?",
        mpColumn([a, b], MP_MINUS),
        numChoices(a - b, [a - b + 10, a - b - 10, Math.abs(a % 10 - b % 10) + Math.abs(Math.floor(a / 10) - Math.floor(b / 10)) * 10], 0, 100),
        "There are not enough ones to take ".concat(b % 10, " away, so open one ten from the tens place and turn it into ten ones first."),
        "What is ".concat(a, " minus ").concat(b, "?")
      );
    }
    if (t === 5) {
      const who = pick(KID_NAMES);
      const a = rint(20, 45), b = rint(10, 25), spent = rint(5, 15);
      const thing = pick(["stickers", "marbles", "shells", "trading cards", "beads", "stamps"]);
      return q(
        "".concat(who, " had ").concat(a, " ").concat(thing, ", earned ").concat(b, " more, then gave ").concat(spent, " away. How many now?"),
        "",
        numChoices(a + b - spent, [a + b, a + b + spent, a - spent], 0, 120),
        "Do it in two steps. First ".concat(a, " plus ").concat(b, " is ").concat(a + b, ". Then take ").concat(spent, " off, which leaves ").concat(a + b - spent, "."),
        "".concat(who, " had ").concat(a, " ").concat(thing, ", earned ").concat(b, " more, then gave ").concat(spent, " away. How many now?")
      );
    }
    const w1 = pick(KID_NAMES);
    let w2 = w1;
    while (w2 === w1) w2 = pick(KID_NAMES);
    const big = rint(35, 80), gap = rint(6, 19);
    return q(
      "".concat(w1, " read ").concat(big, " pages. ").concat(w2, " read ").concat(big - gap, " pages. How many more pages did ").concat(w1, " read?"),
      "",
      numChoices(gap, [big, big - gap, gap + 10], 1, 100),
      "Line them up and count the extra. ".concat(big, " take away ").concat(big - gap, " leaves ").concat(gap, "."),
      "".concat(w1, " read ").concat(big, " pages. ").concat(w2, " read ").concat(big - gap, " pages. How many more pages did ").concat(w1, " read?")
    );
  }
  function genPat3() {
    const t = rint(1, 5);
    if (t === 1) {
      const step = pick([5, 10, 20, 25]);
      const add = rint(0, 1) === 1;
      const x = rint(10, 60);
      let y = x;
      while (y === x) y = rint(10, 60);
      const f = (v) => add ? v + step : Math.max(0, v - step);
      return q(
        "The machine ".concat(add ? "adds" : "takes away", " ").concat(step, " every time. Put in ").concat(x, ", out comes ").concat(f(x), ". Put in ").concat(y, ". What comes out?"),
        "",
        numChoices(f(y), [y, add ? y + step * 2 : y - step * 2, f(y) + 1], 0, 150),
        "The rule is ".concat(add ? "add" : "subtract", " ").concat(step, ", so ").concat(y, " becomes ").concat(f(y), "."),
        "The machine ".concat(add ? "adds" : "takes away", " ").concat(step, " every time. If ").concat(y, " goes in, what comes out?")
      );
    }
    if (t === 2) {
      const step = pick([4, 6, 7, 9, 11]);
      const s0 = rint(3, 25);
      return q(
        "".concat(s0, ", ").concat(s0 + step, ", ").concat(s0 + step * 2, ", what comes next?"),
        "",
        numChoices(s0 + step * 3, [s0 + step * 2 + step - 1, s0 + step * 4, s0 + step * 3 + 1], 0, 120),
        "Each number is ".concat(step, " bigger than the one before it."),
        "".concat(s0, ", ").concat(s0 + step, ", ").concat(s0 + step * 2, ". What comes next?")
      );
    }
    if (t === 3) {
      const step = pick([3, 4, 6, 7, 9]);
      const s0 = step * 4 + rint(2, 20);
      return q(
        "".concat(s0, ", ").concat(s0 - step, ", ").concat(s0 - step * 2, ", what comes next?"),
        "",
        numChoices(s0 - step * 3, [s0 - step * 2 - step + 1, s0 - step * 4, s0 - step * 3 - 1], 0, 120),
        "Each number is ".concat(step, " smaller than the one before it."),
        "".concat(s0, ", ").concat(s0 - step, ", ").concat(s0 - step * 2, ". What comes next?")
      );
    }
    if (t === 4) {
      const step = pick([3, 5, 6, 8, 10]);
      const add = rint(0, 1) === 1;
      const s0 = add ? rint(4, 20) : step * 4 + rint(4, 20);
      const seq = [0, 1, 2, 3].map((i) => add ? s0 + step * i : s0 - step * i);
      return q(
        "".concat(seq.join(", "), ". What is the rule?"),
        "",
        choicesFrom(
          "".concat(add ? "Add" : "Subtract", " ").concat(step),
          ["".concat(add ? "Subtract" : "Add", " ").concat(step), "".concat(add ? "Add" : "Subtract", " ").concat(step + 1), "".concat(add ? "Add" : "Subtract", " ").concat(Math.max(1, step - 1))]
        ),
        "Look at the jump between any two numbers in a row. It is always ".concat(step, ", and the numbers go ").concat(add ? "up" : "down", "."),
        "".concat(seq.join(", "), ". What is the rule?")
      );
    }
    const a = rint(12, 40), b = rint(3, 9);
    const c = rint(5, Math.min(20, a + b - 2));
    return q(
      "".concat(a, " + ").concat(b, " = ").concat(c, ' + <b style="padding:0 6px">__</b>'),
      "",
      numChoices(a + b - c, [a + b, c, a + b - c + 1], 0, 60),
      "The equals sign means both sides must be worth the same. The left side is ".concat(a + b, ", so the right side needs ").concat(c, " and ").concat(a + b - c, " more."),
      "".concat(a, " plus ").concat(b, " equals ").concat(c, " plus what?")
    );
  }
  function genShp3() {
    const t = rint(1, 5);
    const PART_WORD = { 2: "halves", 3: "thirds", 4: "fourths", 6: "sixths" };
    if (t === 1) {
      const n = pick([2, 3, 4, 6]);
      return q(
        "This rectangle is split into equal parts. What are the parts called?",
        mpGridSVG(1, n),
        choicesFrom(PART_WORD[n], [2, 3, 4, 6].filter((x) => x !== n).map((x) => PART_WORD[x])),
        "Count the equal pieces. ".concat(n, " equal pieces are called ").concat(PART_WORD[n], "."),
        "This rectangle is split into equal parts. What are the parts called?"
      );
    }
    if (t === 2) {
      const sym = ["A", "H", "M", "T", "U", "V", "W", "X", "Y", "O"];
      const asym = ["F", "G", "J", "L", "N", "P", "Q", "R", "S", "Z"];
      const k = pick(sym);
      const wr = shuffle(asym).slice(0, 3);
      const Q = q(
        "Which letter can be folded in half so both sides match exactly?",
        "",
        shuffle([k].concat(wr)).map((x) => ({ label: '<span style="font:900 34px system-ui">'.concat(x, "</span>"), correct: x === k, html: true, say: x })),
        "Fold ".concat(k, " down the middle and the two halves land right on top of each other. That fold line is called a line of symmetry."),
        "Which letter can be folded in half so both sides match exactly?"
      );
      Q.nosay = true;
      return Q;
    }
    if (t === 3) {
      const data = [["triangle", 3], ["pentagon", 5], ["hexagon", 6], ["octagon", 8]];
      const [name2, n] = pick(data);
      return q(
        "How many straight sides does ".concat(artA(name2), " have?"),
        "",
        numChoices(n, [n - 1, n + 1, n + 2], 3, 10),
        "".concat(cap(artA(name2)), " has exactly ").concat(n, " straight sides."),
        "How many straight sides does ".concat(artA(name2), " have?")
      );
    }
    if (t === 4) {
      const data = [[3, "Triangle"], [5, "Pentagon"], [6, "Hexagon"], [8, "Octagon"]];
      const [n, name2] = pick(data);
      return q(
        "A shape has ".concat(n, " straight sides and ").concat(n, " corners. What is it called?"),
        "",
        balancedChoices(name2, ["Triangle", "Pentagon", "Hexagon", "Octagon", "Rhombus", "Oval"], 4),
        "".concat(name2, "s always have ").concat(n, " sides."),
        "A shape has ".concat(n, " straight sides and ").concat(n, " corners. What is it called?")
      );
    }
    const solids = [["⚽", "Sphere"], ["🎲", "Cube"], ["🍦", "Cone"], ["🥫", "Cylinder"], ["📦", "Rectangular prism"]];
    const [e, name] = pick(solids);
    return q(
      "What solid shape is this most like?",
      '<span style="font-size:46px">'.concat(e, "</span>"),
      balancedChoices(name, solids.map((x) => x[1]).filter((x) => x !== name).concat(["Pyramid"]), 4),
      "A ".concat(name.toLowerCase(), " is the solid shape you see."),
      "What solid shape is this most like?"
    );
  }
  function genMea3() {
    const t = rint(1, 6);
    const hrs = (v) => v === 1 ? "1 hour" : v + " hours";
    if (t === 1) {
      const h = rint(1, 12);
      const m = pick([5, 10, 15, 20, 25, 35, 40, 45, 50, 55]);
      const two = (x) => x < 10 ? "0" + x : "" + x;
      const alt = (m + 5) % 60;
      const altH = alt === 0 ? h % 12 + 1 : h;
      return q(
        "What time is it?",
        clockSVG(h, m),
        choicesFrom("".concat(h, ":").concat(two(m)), ["".concat(altH, ":").concat(two(alt)), "".concat(h % 12 + 1, ":").concat(two(m)), "".concat(h, ":").concat(two((m + 30) % 60))]),
        "The long hand counts by fives around the clock. It has gone ".concat(m, " minutes past ").concat(h, "."),
        "Look at the clock. What time does it show?"
      );
    }
    if (t === 2) {
      const st = rint(1, 9);
      const len = rint(1, 3);
      return q(
        "Practice starts at ".concat(st, ":00 and ends at ").concat(st + len, ":00. How long is practice?"),
        "",
        choicesFrom(hrs(len), [hrs(len + 1), hrs(st), hrs(len + 2)]),
        "Count up from ".concat(st, " o'clock to ").concat(st + len, " o'clock. That is ").concat(hrs(len), "."),
        "Practice starts at ".concat(st, " o'clock and ends at ").concat(st + len, " o'clock. How long is practice?")
      );
    }
    if (t === 3) {
      const sets = [
        ["a quarter and a dime", 35],
        ["two quarters", 50],
        ["a quarter, a dime, and a nickel", 40],
        ["three dimes and a penny", 31],
        ["two dimes and a nickel", 25],
        ["a quarter and three pennies", 28],
        ["three quarters", 75],
        ["a quarter, two dimes, and two pennies", 47],
        ["five nickels", 25],
        ["six dimes and two nickels", 70],
        ["two quarters and four pennies", 54],
        ["four dimes and a nickel", 45]
      ];
      const [txt, val] = pick(sets);
      return q(
        "How many cents is ".concat(txt, "?"),
        "",
        numChoices(val, [val - 5, val + 5, val - 10, val + 10], 5, 99).map((c) => ({ label: c.label + "¢", correct: c.correct })),
        "A quarter is 25, a dime is 10, a nickel is 5, and a penny is 1. Add them all up.",
        "How many cents is ".concat(txt, "?")
      );
    }
    if (t === 4) {
      const thing = pick(["ribbon", "string", "straw", "stick", "rope", "scarf"]);
      const a = rint(6, 18);
      const gap = rint(2, 7);
      return q(
        "One ".concat(thing, " is ").concat(a, " inches long. Another ").concat(thing, " is ").concat(a - gap, " inches long. How much longer is the first one?"),
        "",
        numChoices(gap, [a, a - gap, a + a - gap], 1, 40),
        "Take the shorter length off the longer one. ".concat(a, " minus ").concat(a - gap, " leaves ").concat(gap, " inches."),
        "One ".concat(thing, " is ").concat(a, " inches long. Another ").concat(thing, " is ").concat(a - gap, " inches long. How much longer is the first one?")
      );
    }
    if (t === 5) {
      const pool2 = [["Soccer", "⚽"], ["Reading", "📗"], ["Music", "🎵"], ["Art", "🎨"], ["Running", "👟"], ["Puzzles", "🧩"]];
      const rows2 = shuffle(pool2).slice(0, rint(3, 4));
      const counts2 = shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, rows2.length);
      const most = rint(0, 1) === 1;
      let idx = 0;
      counts2.forEach((c, i) => {
        if (most ? c > counts2[idx] : c < counts2[idx]) idx = i;
      });
      const vis2 = '<div style="background:#fff;border:2px solid #D9E4F7;border-radius:14px;padding:10px 12px;margin:8px auto;max-width:330px;text-align:left">' + rows2.map((r, i) => '<div style="display:flex;align-items:center;gap:8px;margin:4px 0"><span style="min-width:78px;font-weight:800;font-size:14px">'.concat(r[0], '</span><span style="font-size:19px;letter-spacing:2px">').concat(r[1].repeat(counts2[i]), "</span></div>")).join("") + '<div style="font-size:12px;color:#5A6B8C;margin-top:6px">Each picture stands for 1 vote.</div></div>';
      return q(
        "Which activity got the ".concat(most ? "most" : "fewest", " votes?"),
        vis2,
        choicesFrom(rows2[idx][0], rows2.filter((_, i) => i !== idx).map((r) => r[0]), { n: rows2.length }),
        "".concat(rows2[idx][0], " has ").concat(counts2[idx], " pictures, which is the ").concat(most ? "longest" : "shortest", " row on the graph."),
        "Look at the picture graph. Which activity got the ".concat(most ? "most" : "fewest", " votes? Each picture stands for one vote.")
      );
    }
    const pool = [["Dogs", "🐶"], ["Cats", "🐱"], ["Fish", "🐟"], ["Birds", "🐦"], ["Rabbits", "🐰"]];
    const rows = shuffle(pool).slice(0, 3);
    const counts = shuffle([3, 4, 6, 7, 8, 9, 11, 12, 13]).slice(0, 3);
    const tally = (n) => {
      let s = "";
      const fives = Math.floor(n / 5), rem = n % 5;
      for (let i = 0; i < fives; i++) s += '<span style="display:inline-block;margin-right:10px;text-decoration:line-through;text-decoration-thickness:2.5px;font:800 20px ui-monospace,Menlo,monospace">||||</span>';
      if (rem) s += '<span style="display:inline-block;font:800 20px ui-monospace,Menlo,monospace">' + "|".repeat(rem) + "</span>";
      return s;
    };
    const pickIdx = rint(0, 2);
    const vis = '<div style="background:#fff;border:2px solid #D9E4F7;border-radius:14px;padding:10px 12px;margin:8px auto;max-width:330px;text-align:left">' + rows.map((r, i) => '<div style="display:flex;align-items:center;gap:10px;margin:5px 0"><span style="min-width:78px;font-weight:800;font-size:14px">'.concat(r[0], "</span><span>").concat(tally(counts[i]), "</span></div>")).join("") + '<div style="font-size:12px;color:#5A6B8C;margin-top:6px">Each bundle with a line through it is 5.</div></div>';
    return q(
      "How many votes did ".concat(rows[pickIdx][0], " get?"),
      vis,
      numChoices(counts[pickIdx], [counts[pickIdx] - 1, counts[pickIdx] + 1, counts[pickIdx] + 5], 1, 20),
      "Count each full bundle as 5, then add the single marks. That makes ".concat(counts[pickIdx], "."),
      "Look at the tally chart. Every bundle with a line through it stands for 5. How many votes did ".concat(rows[pickIdx][0], " get?")
    );
  }
  function genSnd3() {
    const t = rint(1, 2);
    if (t === 1) {
      const words = [["butterfly", 3], ["alligator", 4], ["celebrate", 3], ["information", 4], ["remember", 3], ["fantastic", 3], ["electricity", 5], ["champion", 3]];
      const [w, n] = pick(words);
      return q("Clap it out. How many syllables in “".concat(w, "”?"), "", numChoices(n, [n - 1, n + 1, n + 2], 1, 6), "Try it: ".concat(w, "."), "How many syllables are in the word ".concat(w, "?"));
    }
    const sets = [["sunset", "sun", "set"], ["cupcake", "cup", "cake"], ["rainbow", "rain", "bow"], ["baseball", "base", "ball"]];
    const [whole, p1, p2] = pick(sets);
    return q(
      "Say “".concat(whole, "” without “").concat(p1, ".” What is left?"),
      "",
      choicesFrom(p2, [p1, whole, p2[0] + p2]),
      "Take away ".concat(p1, " and ").concat(p2, " is left."),
      "Say ".concat(whole, " without ").concat(p1, ". What is left?")
    );
  }
  function genPhn3() {
    const t = rint(1, 3);
    if (t === 1) {
      const px = [["un", "not", "unhappy means not happy"], ["re", "again", "reread means read again"], ["pre", "before", "preheat means heat before"]];
      const [p, meaning, ex] = pick(px);
      return q(
        "The prefix “".concat(p, "” means what?"),
        "",
        choicesFrom(cap(meaning), ["Big", "After", "Always"].filter((x) => x.toLowerCase() !== meaning)),
        "".concat(cap(ex), "."),
        "The prefix ".concat(p.split("").join(", "), " means what?")
      );
    }
    if (t === 2) {
      const sx = [
        ["ful", "Full of", "joyful means full of joy", ["Without", "A person who", "Before"]],
        ["less", "Without", "fearless means without fear", ["Full of", "A person who", "Very"]],
        ["er", "A person who", "teacher means a person who teaches", ["Full of", "Without", "Again"]]
      ];
      const [x, meaning, ex, wrongs] = pick(sx);
      return q(
        "The ending “-".concat(x, "” means what?"),
        "",
        choicesFrom(meaning, wrongs),
        "".concat(cap(ex), "."),
        "The word ending ".concat(x.split("").join(", "), " means what?")
      );
    }
    const silent = [
      ["knee", "k", "n,b,t"],
      ["lamb", "b", "l,a,m"],
      ["wrist", "w", "r,s,t"],
      ["comb", "b", "c,o,m"],
      ["knot", "k", "n,o,t"],
      ["thumb", "b", "t,h,m"],
      ["wrap", "w", "r,a,p"]
    ];
    const [w, ltr, alt] = pick(silent);
    return q(
      "Which letter is SILENT in “".concat(w, "”?"),
      "",
      choicesFrom(ltr, alt.split(",")),
      "You do not hear the ".concat(ltr, " in ").concat(w, "."),
      "Which letter is silent in the word ".concat(w, "?")
    );
  }
  function genSgt3() {
    const words = ["through", "thought", "enough", "beautiful", "different", "important", "favorite", "probably", "usually", "answer", "question", "friend", "people", "learn", "early"];
    if (rint(0, 1)) {
      const w = pick(words);
      const Q = q(
        "Listen, then tap the word.",
        "",
        choicesFrom(w, shuffle(words.filter((x) => x !== w)).slice(0, 3)),
        "That word is “".concat(w, ".”"),
        "Find the word: ".concat(w, ". Tap the word ").concat(w, ".")
      );
      Q.nosay = true;
      return Q;
    }
    const cloze = [
      ["We walked ___ the tunnel.", "through", ["thought", "though", "threw"]],
      ["She had a great ___ about the project.", "thought", ["through", "taught", "tough"]],
      ["Everyone is ___ in their own way.", "different", ["difference", "differ", "defend"]],
      ["My ___ color is blue.", "favorite", ["flavor", "favor", "fever"]]
    ];
    const [sent, ans, wr] = pick(cloze);
    return q(
      'Which word finishes the sentence?<br><span class="passage">'.concat(sent, "</span>"),
      "",
      choicesFrom(ans, wr),
      "All four choices sound close, so go by meaning, not by sound. “".concat(sent.replace("___", ans), "” is the one that says what the sentence means."),
      "Which word finishes this sentence? ".concat(sent.replace("___", "blank"))
    );
  }
  function genVoc3() {
    const t = rint(1, 2);
    if (t === 1) {
      const multi = [
        ["bat", "I saw a bat fly out of the cave at night.", "An animal with wings", ["A stick for baseball", "A kind of hat", "A loud sound"]],
        ["ring", "Did you hear the phone ring?", "Make a sound", ["A circle of gold", "A boxing stage", "A tree circle"]],
        ["bark", "The dog began to bark at the mail truck.", "The sound a dog makes", ["The outside of a tree", "A small boat", "A kind of candy"]],
        ["trip", "Do not trip over the toys on the floor.", "Stumble and almost fall", ["A fun vacation", "A dance move", "A short nap"]]
      ];
      const [w, sent, ans, wr2] = pick(multi);
      return q(
        "“".concat(sent, "”<br>What does “").concat(w, "” mean HERE?"),
        "",
        choicesFrom(ans, wr2),
        "In this sentence, ".concat(w, " means: ").concat(ans.toLowerCase(), "."),
        "".concat(sent, " Now here is the question. What does ").concat(w, " mean in this sentence?")
      );
    }
    const syn = [
      ["rapid", "fast", ["slow", "loud", "rare"]],
      ["enormous", "giant", ["tiny", "round", "angry"]],
      ["fragile", "easy to break", ["strong", "sticky", "shiny"]],
      ["ancient", "very old", ["brand new", "very tall", "very cold"]],
      ["brief", "short", ["long", "loud", "bright"]]
    ];
    const [a, b, wr] = pick(syn);
    return q(
      "Which words mean the same as “".concat(a, "”?"),
      "",
      choicesFrom(cap(b), wr.map(cap)),
      "".concat(cap(a), " means ").concat(b, "."),
      "Which choice means the same as ".concat(a, "?")
    );
  }
  const STORIES3 = [
    { d: 0, p: "Maple trees make a sweet liquid called sap. In late winter, farmers drill small holes in the trees and collect the sap in buckets. Then they boil it for hours until it thickens into maple syrup. It takes about forty gallons of sap to make just one gallon of syrup.", q: "Why do farmers boil the sap?", a: "To thicken it into syrup", w: ["To drill holes in trees", "To collect sap in buckets", "To count forty gallons"], ex: "Boiling thickens the sap into syrup." },
    { d: 1, p: "Rosa wanted to enter the science fair, but her volcano model cracked the night before. Instead of quitting, she studied the crack and realized it showed exactly how real volcanoes split. She relabeled her poster and won second place for creativity.", q: "How did Rosa turn her problem into a win?", a: "She used the crack to teach something real", w: ["She built a brand new volcano that night", "She quit the science fair and went home early", "She won first place for her neat poster"], ex: "She turned the accident into part of her project." },
    { d: 0, p: "Coral reefs look like colorful rocks, but they are built by tiny living animals called polyps. Reefs give food and shelter to about a quarter of all ocean fish. When the water gets too warm, corals turn white and can die, which puts many fish in danger.", q: "Why does warm water put fish in danger?", a: "It can kill the reefs fish depend on", w: ["It makes the polyps build new rocks", "It turns all the ocean fish white", "It washes the colorful rocks away"], ex: "Fish depend on reefs, and warm water can kill reefs." },
    { d: 0, p: "The first traffic light was used before cars were common, to guide horse carriages in London. It burned gas and once exploded, hurting the officer running it. Electric traffic lights, much safer, appeared about fifty years later in America.", q: "What was one problem with the first traffic light?", a: "It burned gas and exploded", w: ["It guided horse carriages", "It first appeared in London", "It ran on electric power"], ex: "The gas-powered light exploded." },
    { d: 1, p: "Jamal practiced piano twenty minutes every morning while his friends slept in. At the spring concert, his song flowed perfectly, and his friends asked how he got so good. Jamal smiled and said his secret had four letters: work.", q: "What is the lesson of this story?", a: "Steady practice pays off", w: ["Some kids are born good", "Keep your talents secret", "Concerts are hard to play"], ex: "His daily practice made the concert easy." },
    { d: 0, p: "A shadow forms when something blocks light. Your shadow is long in the early morning, shrinks to almost nothing at noon, then stretches long again in the evening. That happens because the sun changes its place in the sky through the day.", q: "Why is your shadow short at noon?", a: "The sun is high overhead", w: ["The sun hides behind you", "The shadow blocks the light", "The sky is warmer at noon"], ex: "When the sun is high, the blocked light makes a short shadow." }
  ];
  function genSto3() {
    const st = pick(STORIES3);
    const Q = q(
      '<span class="passage">'.concat(st.p, "</span>").concat(st.q),
      "",
      choicesFrom(st.a, st.w),
      st.ex,
      "".concat(st.d ? "Listen to the story." : "Listen to this.", " ").concat(st.p, " Now here is the question. ").concat(st.q)
    );
    Q.domain = st.d ? LIT_D : INF_D;
    return Q;
  }
  const STORIES_INFO = {
    1: [
      {
        p: "Bees live in a hive. They fly out to find flowers. They sip sweet nectar and carry it home. Inside the hive, the nectar turns into honey. The bees eat it when the weather is cold.",
        q: "Why do bees store honey?",
        a: "To eat when it is cold",
        w: ["To share it with birds", "To make the hive smell", "To feed the flowers"],
        ex: "The last sentence tells why. When a sentence starts with when or because, that part usually holds the reason."
      },
      {
        p: "The sun is a big star. Earth spins around one time each day. When our side faces the sun, we have daytime. When our side turns away, we have night.",
        q: "What makes day turn into night?",
        a: "Earth spinning around",
        w: ["The sun going to sleep", "The moon pushing the sun", "Clouds covering the sky"],
        ex: "Two sentences both start with the word when. Those two tell you the cause. Look for words that repeat."
      },
      {
        p: "Penguins are birds, but they cannot fly. Their wings work like paddles. Penguins zoom through cold water to catch fish. On land they waddle slowly and slide on their bellies.",
        q: "How do penguin wings help them?",
        a: "They help them swim",
        w: ["They help them fly high", "They keep the fish away", "They help them dig holes"],
        ex: "The passage says the wings work like paddles. Think about what a paddle is for, then pick the match."
      },
      {
        p: "Water in a puddle warms up and floats into the sky. Up high it cools and makes clouds. When the clouds get heavy with water, rain falls down. Then the puddles fill up again.",
        q: "What happens right before rain falls?",
        a: "Clouds get heavy",
        w: ["Puddles dry up fast", "The sun goes down", "Wind blows the clouds"],
        ex: "Find the word when in the passage. It often points to the step that comes right before something else."
      },
      {
        p: "Firefighters wear thick coats and hard hats. The heavy coat keeps heat away from their skin. They ride a big truck that carries long hoses and tall ladders. They also help people who are hurt.",
        q: "Why do firefighters wear thick coats?",
        a: "To keep heat away",
        w: ["To look the same", "To carry the hose", "To stay dry in rain"],
        ex: "The sentence right after the word coats explains the reason. For a why question, read the very next sentence."
      },
      {
        p: "Dinosaurs lived long before people. Nobody ever saw one alive. We know about them from bones buried in rock. Scientists dig the bones out and fit them together like a puzzle.",
        q: "How do we know about dinosaurs?",
        a: "From bones in rock",
        w: ["From old photographs", "From people who saw them", "From dinosaur eggs today"],
        ex: "One sentence says nobody saw one alive. That crosses out any answer about people watching them."
      },
      {
        p: "The ocean is very big and very salty. You cannot drink the water. Fish, crabs, and whales all live in it. Near the shore the water is shallow. Far out it is deep and dark.",
        q: "Which part of the ocean is deepest?",
        a: "Far from the shore",
        w: ["Right by the sand", "Where the crabs are", "Close to the beach"],
        ex: "The last two sentences compare near and far. When a passage compares two places, match each word to its place."
      },
      {
        p: "A butterfly starts as a tiny egg. Out comes a caterpillar that eats leaves all day. Then it makes a hard case and rests inside. At last it comes out with wings.",
        q: "What comes out of the egg?",
        a: "A caterpillar",
        w: ["A small butterfly", "A tiny green leaf", "A hard case shell"],
        ex: "Follow the order words: starts, then, at last. Line the steps up and pick the one right after the egg."
      },
      {
        p: "A crane lifts heavy things high in the air. A long arm reaches up and a strong rope hangs down. Workers hook the load to the rope. The crane pulls it up to the top floor.",
        q: "What is a crane used for?",
        a: "Lifting heavy loads",
        w: ["Digging deep holes", "Washing tall windows", "Pushing dirt around"],
        ex: "The first sentence usually tells the topic. Read it again and say it back in your own words."
      },
      {
        p: "In fall the air turns cool. Leaves change to red, orange, and yellow. Then they drop off the trees. Squirrels hurry to hide nuts before the cold winter comes. People rake the leaves into piles.",
        q: "Why do squirrels hide nuts in fall?",
        a: "To have food in winter",
        w: ["To play a fun game", "To keep the yard clean", "To help the trees grow"],
        ex: "The word before points to what is coming next. Ask yourself what winter is like for a squirrel."
      },
      {
        p: "Your bones hold your body up. Without them you would be floppy. Bones are hard on the outside and softer inside. Your ribs curve around your chest to guard your heart and lungs.",
        q: "What do the ribs do?",
        a: "Guard the heart",
        w: ["Help you run fast", "Hold up your head", "Keep your hands warm"],
        ex: "The last sentence names one bone and its job. Find the bone from the question, then read that same sentence."
      },
      {
        p: "The moon goes around Earth. It has no light of its own. Sunlight shines on it and bounces back to us. Some nights we see a round moon. Other nights we see only a thin slice.",
        q: "Why can we see the moon at night?",
        a: "Sunlight bounces off it",
        w: ["It makes its own fire", "It is close to the stars", "It has a light inside"],
        ex: "One sentence says the moon has no light of its own. The word no is a clue that crosses out two answers."
      },
      {
        p: "In soccer, players run and kick a ball down the field. They may not pick the ball up with their hands. Only the goalie may use hands. Each team tries to kick the ball into the net.",
        q: "Who is allowed to use hands?",
        a: "The goalie",
        w: ["Every player", "The runners", "Nobody at all"],
        ex: "The word only marks a special rule. When you hear only, slow down, because that sentence holds the answer."
      },
      {
        p: "Ants live together in big groups called colonies. They dig tunnels under the ground. Ants are small but strong. One ant can carry a crumb much bigger than itself back to the nest.",
        q: "What is surprising about ants?",
        a: "They are very strong",
        w: ["They can fly at night", "They live all alone", "They are the biggest bug"],
        ex: "Look for the word but. It often points to the part the author thinks is surprising."
      },
      {
        p: "A doctor helps you stay well. She listens to your heart with a tool called a stethoscope. She checks your ears and your throat. If you feel sick, she tells you what will help.",
        q: "What does a stethoscope do?",
        a: "It listens to your heart",
        w: ["It checks your ears too", "It makes medicine fast", "It looks in your throat"],
        ex: "The word called tells you a name is coming. Read the words just before called to learn what the tool does."
      },
      {
        p: "Wind is moving air. You cannot see it, but you can see what it does. Wind pushes clouds across the sky and spins the blades on a windmill. A strong wind can even bend a tree.",
        q: "How can you tell the wind is blowing?",
        a: "You see things move",
        w: ["You look at the air", "You count the clouds", "You listen for rain"],
        ex: "The passage says you cannot see wind but you can see what it does. The examples that follow are your proof."
      },
      {
        p: "A rainbow needs sun and rain at the same time. Sunlight goes into each raindrop and bends. The bending splits the light into many colors. A rainbow always curves in a big arc.",
        q: "What two things make a rainbow?",
        a: "Sun and rain",
        w: ["Wind and clouds", "Snow and sun", "Rain and night"],
        ex: "The first sentence tells what is needed. Sentences with the word needs often list the whole answer."
      },
      {
        p: "Bread starts as wheat growing in a field. A machine cuts the wheat and takes the seeds. The seeds are ground into flour. A baker mixes flour with water and yeast, then bakes it.",
        q: "What is flour made from?",
        a: "Wheat seeds",
        w: ["Yeast bubbles", "Cold water", "Fresh milk"],
        ex: "Follow the steps in order. Find where flour first shows up, then read the sentence just before it."
      },
      {
        p: "A frog has strong back legs for jumping. Its damp skin helps it breathe. Frogs like ponds and wet places. A frog catches bugs by flicking out its long, sticky tongue.",
        q: "How does a frog catch bugs?",
        a: "With its tongue",
        w: ["With its back legs", "By hopping on them", "With its damp skin"],
        ex: "Scan for the word catches. The rest of that same sentence tells you how it is done."
      },
      {
        p: "An airplane has long, flat wings. When the plane speeds down the runway, air rushes over the wings. That rushing air lifts the plane up. Wings do not flap like a bird.",
        q: "What lifts an airplane up?",
        a: "Air over the wings",
        w: ["Flapping the wings", "The wheels turning", "A push from birds"],
        ex: "The last sentence says what wings do not do. Cross out any answer that matches the not sentence."
      },
      {
        p: "Your front teeth are flat and sharp for biting. Your back teeth are wide and bumpy for chewing. Brushing keeps them clean. Kids lose baby teeth, and new grown up teeth push in.",
        q: "Which teeth are best for chewing?",
        a: "The back teeth",
        w: ["The front teeth", "The sharp teeth", "The baby teeth"],
        ex: "The passage tells about two kinds of teeth. Match the job in the question to the right kind of tooth."
      },
      {
        p: "A turtle carries its shell everywhere. The shell is part of its body, the way your fingernails are part of you. When a turtle feels afraid, it tucks its head and legs inside.",
        q: "Why does a turtle tuck inside its shell?",
        a: "To feel safe",
        w: ["To take a nap", "To grow bigger", "To swim faster"],
        ex: "Find the word when in the last sentence. It tells you what the turtle is feeling right at that moment."
      }
    ],
    2: [
      {
        p: "An octopus has eight arms covered with round suckers. The suckers grip rocks and pry open shells. An octopus can also squeeze its soft body through a hole no bigger than its eye. It has no bones at all, so nothing gets stuck.",
        q: "Why can an octopus fit through a tiny hole?",
        a: "It has no bones",
        w: ["It is very slippery", "Its arms fold flat", "It pushes really hard"],
        ex: "The last sentence gives a reason with the word so. Read the part before so to find the cause."
      },
      {
        p: "Mars is called the red planet because its dust is full of rust. Rust is the same stuff that turns an old nail orange. Mars has two small moons and the tallest volcano in our solar system. Robot rovers drive around Mars taking pictures.",
        q: "Why does Mars look red?",
        a: "Rusty dust covers it",
        w: ["It is close to the sun", "Its two moons glow red", "A rover painted it red"],
        ex: "The word because signals a reason. Slide your eyes to the words that come right after because."
      },
      {
        p: "Thunder and lightning happen at the same moment, but you see the flash before you hear the boom. That is because light travels much faster than sound. You can guess how far away a storm is by counting the seconds between the flash and the rumble.",
        q: "Why does the flash reach you first?",
        a: "Light is faster than sound",
        w: ["Thunder starts much later", "The flash is much brighter", "Sound has farther to go"],
        ex: "The middle sentence starts with That is because. Those words point straight at the reason."
      },
      {
        p: "The first bicycles had no pedals. Riders pushed the ground with their feet to roll along. Later, someone added pedals, and then someone else added a chain. Each new idea made the bicycle easier to ride. Good inventions often grow one small change at a time.",
        q: "What is the main idea of this passage?",
        a: "Bikes got better slowly",
        w: ["Bikes are hard to ride", "The first bikes were best", "Pedals came before wheels"],
        ex: "The last sentence often states the big idea in nonfiction. Check it against every sentence above it."
      },
      {
        p: "Muscles pull, but they cannot push. That is why they come in pairs. When you bend your arm, one muscle on top shortens and pulls the bone up. To straighten your arm again, the muscle underneath does the pulling. Your body always keeps a partner muscle ready.",
        q: "Why do muscles work in pairs?",
        a: "Each one can only pull",
        w: ["One is always resting", "Pairs make you stronger", "Bones need two helpers"],
        ex: "The second sentence says That is why. Read the sentence just before it to find the reason."
      },
      {
        p: "When a honeybee finds a good patch of flowers, it flies home and dances. The bee wiggles in a figure eight. The angle of the dance tells the other bees which way to fly, and a longer wiggle means the flowers are farther away. Nobody says a word.",
        q: "What does the bee dance tell the hive?",
        a: "Where the flowers are",
        w: ["How sweet the nectar is", "Which bee is the leader", "When the sun will set"],
        ex: "Two details follow the word tells: the angle and the wiggle. Both point to one idea. Name that idea."
      },
      {
        p: "A camel hump is not full of water. It is full of fat. When food is hard to find, the camel lives off that fat, and the hump gets floppy. Camels also have two rows of long eyelashes that keep blowing sand out of their eyes.",
        q: "What is inside a camel hump?",
        a: "Stored fat",
        w: ["Fresh water", "Soft sand", "Thick fur"],
        ex: "The passage opens by saying what the hump is not. When you hear not, the true answer is usually next."
      },
      {
        p: "A baseball pitcher does not just throw hard. Some pitches curve, some drop, and some float in slowly. The pitcher picks which one to throw so the batter cannot guess. If a batter knew what was coming every time, hitting would be much easier.",
        q: "Why does the pitcher change pitches?",
        a: "To fool the batter",
        w: ["To rest the arm", "To throw faster", "To help the catcher"],
        ex: "Look for the word so. It links what someone does to the reason they do it."
      },
      {
        p: "A tree drinks water through its roots and pulls it all the way up to the leaves. In autumn, the tree seals off its leaves to save water for the cold months. The green fades, and the orange and yellow that were hiding all along finally show.",
        q: "Where were the orange and yellow colors before autumn?",
        a: "Hiding in the leaves",
        w: ["Down in the roots", "Inside the tree trunk", "Up in the sunlight"],
        ex: "The last sentence uses the words all along. That phrase means it was there the whole time."
      },
      {
        p: "An owl can turn its head almost all the way around. That helps, because an owl cannot roll its eyes the way you can. Its eyes point straight ahead and stay put. Special soft feathers also let an owl fly without making a sound.",
        q: "Why does an owl turn its head so far?",
        a: "Its eyes cannot move",
        w: ["Its neck is very long", "It likes to look around", "Its feathers are soft"],
        ex: "The word because sits in the second sentence. The answer to a why question hides right after it."
      },
      {
        p: "Many bridges are built with triangles. A square can lean over and squash flat, but a triangle holds its shape when you push on it. Builders join many triangles into a strong frame called a truss. That is why bridges often look like rows of tall letters.",
        q: "Why do builders use triangles?",
        a: "They keep their shape",
        w: ["They are easier to cut", "They look nice from far", "They cost a little less"],
        ex: "The passage compares a square and a triangle. When two things are compared, the difference is the answer."
      },
      {
        p: "A river begins small, high in the hills. Rain and melting snow trickle into it. As the river runs downhill, other little streams join in, and the river grows wider and stronger. At the end of its long trip, the river empties into a lake or the sea.",
        q: "Why does a river get wider as it flows?",
        a: "Streams keep joining it",
        w: ["The rain falls harder", "The hills push it out", "It slows down at sea"],
        ex: "Find the sentence that starts with As. It shows two things changing together, which is cause and effect."
      },
      {
        p: "A chef plans the whole meal before cooking starts. Vegetables are chopped, sauces are stirred, and the oven is heated, all before the first order comes in. That way, when a family sits down hungry, the food is ready in minutes instead of hours.",
        q: "Why does a chef get ready early?",
        a: "To serve food quickly",
        w: ["To use fewer pans", "To keep the kitchen neat", "To make the food hotter"],
        ex: "Look at the last sentence for the words that way. They tell you the purpose of everything before."
      },
      {
        p: "A mother sea turtle crawls onto the beach at night and buries her eggs in the warm sand. Then she swims away. Weeks later the babies hatch and scramble toward the brightest light, which should be the moon shining on the water. Beach lamps confuse them.",
        q: "Why do baby turtles head for the brightest light?",
        a: "It usually means the sea",
        w: ["It keeps them warmer", "Their mother waits there", "It shows them the sand"],
        ex: "The word should is a hint that something can go wrong. Read what that light is supposed to be."
      },
      {
        p: "A magnet pulls on iron and steel, but not on wood, paper, or plastic. Every magnet has two ends called poles. Two of the same pole push each other away, while opposite poles snap together. Even Earth itself acts like one giant magnet.",
        q: "What happens when two of the same pole meet?",
        a: "They push apart",
        w: ["They snap together", "They get warm", "They stop working"],
        ex: "The passage names two opposite results. Match the words same and opposite to the right result."
      },
      {
        p: "Sound travels in waves through the air. The waves go into your ear and hit your eardrum, a tight patch of skin that shivers like a tiny drum. Little bones pass the shivers along, and your brain turns them into the sound that you hear.",
        q: "What does the eardrum do when sound hits it?",
        a: "It shakes back and forth",
        w: ["It makes the sound louder", "It stores the sound inside", "It opens to let air out"],
        ex: "The passage says it shivers like a tiny drum. Look for a choice that means the same as shivers."
      },
      {
        p: "A desert is any place that gets very little rain. Most deserts bake in the daytime, but the same desert can turn chilly at night because no clouds hold in the heat. Not every desert is sandy. Some are rocky, and one is covered in ice.",
        q: "What makes a place a desert?",
        a: "It gets little rain",
        w: ["It has hot sand", "It has no clouds", "It is very rocky"],
        ex: "The first sentence gives the definition. Definitions usually come first, so start your lookback there."
      },
      {
        p: "Every popcorn kernel holds one drop of water inside a hard shell. When the kernel heats up, that water turns to steam and pushes harder and harder until the shell bursts. The soft white inside puffs out. Other corn will not pop because its shell leaks.",
        q: "What makes a kernel pop?",
        a: "Steam pushing inside",
        w: ["A very hot shell", "Air from the pan", "Salt on the outside"],
        ex: "Trace the steps: heat, then steam, then burst. Pick the step that comes right before the pop."
      },
      {
        p: "A basketball player who is shorter can still be hard to guard. Quick feet, a fast first step, and good passing matter as much as height. Some of the best players ever were shorter than everyone else on the floor. Practice builds what size cannot give you.",
        q: "What is the author trying to tell you?",
        a: "Skill counts, not just size",
        w: ["Tall players always win games", "Passing is the only skill", "Short players never play"],
        ex: "The last sentence carries the author message. Ask what the writer wants you to believe at the end."
      },
      {
        p: "Water is one of the few things that gets bigger when it freezes. That is why an ice cube floats instead of sinking, and why a full bottle left in the freezer can crack. In winter, ice floating on a pond lets the fish stay alive underneath.",
        q: "Why does an ice cube float?",
        a: "Ice takes up more room",
        w: ["Ice is colder than water", "The water pushes it up", "Ice is made of air"],
        ex: "The passage says that is why right after the key fact. The fact before those words is your reason."
      },
      {
        p: "A letter takes a long trip. A mail carrier picks it up and brings it to a sorting center, where machines read the address and send it toward the right city. Trucks and planes carry it the rest of the way. Then a carrier walks it to the door.",
        q: "What do the machines at the center do?",
        a: "Sort mail by address",
        w: ["Drive it to the city", "Write the address on", "Fold the letters up"],
        ex: "Find the word machines in the passage, then read the words right after it. That is the machine job."
      },
      {
        p: "A firefly makes its own light inside its body. The light is cool, so it never burns the bug. Fireflies blink in patterns, and each kind has its own pattern, like a secret code. That is how a firefly finds another firefly of the same kind in the dark.",
        q: "Why does each kind blink its own pattern?",
        a: "To find its own kind",
        w: ["To scare off big birds", "To light up the grass", "To stay warm at night"],
        ex: "The last sentence begins with That is how. Those words answer a why or how question directly."
      }
    ],
    3: [
      {
        p: "The blue whale is the largest animal that has ever lived, larger even than any dinosaur. Its heart alone is about the size of a small car. Yet this giant eats some of the tiniest creatures in the sea. It gulps an enormous mouthful of water and pushes it back out through bristly plates, trapping tons of shrimp like krill inside.",
        q: "What is surprising about how the blue whale eats?",
        a: "The biggest animal eats tiny food",
        w: ["It swallows the water it gulps", "It eats only one meal a year", "It hunts animals larger than cars"],
        ex: "The word Yet warns you a surprise is coming. Compare the sentence before Yet with the one after it."
      },
      {
        p: "Saturn is circled by bright rings that look solid from far away. Through a telescope, though, the rings turn out to be billions of separate chunks of ice and rock. Some pieces are as small as a grain of sand, and others are as wide as a house. They all race around Saturn, staying in neat bands.",
        q: "What are Saturn rings actually made of?",
        a: "Loose chunks of ice and rock",
        w: ["One smooth sheet of solid ice", "A cloud of colorful bright gas", "Dust that fell from its moons"],
        ex: "The word though signals that the first idea gets corrected. Trust the sentence that comes after though."
      },
      {
        p: "Your brain never really rests. Even while you sleep, it sorts through the day and files what matters into memory. That is one reason a good night of sleep helps you remember what you studied. Your brain also runs your breathing and your heartbeat without ever asking you, which is lucky, because you would forget.",
        q: "Why does sleep help you remember things?",
        a: "The brain files memories then",
        w: ["The brain finally shuts off", "Studying happens while asleep", "Your heartbeat slows way down"],
        ex: "Find the words That is one reason. The sentence right before them explains what the reason is."
      },
      {
        p: "Twice a day the ocean creeps up the beach and then slides back down. This is the tide, and the moon causes it. The moon pulls on Earth, and the water, being loose, bulges slightly toward it. As Earth spins, each shore passes through the bulge, so the water seems to rise and fall.",
        q: "What causes the tides?",
        a: "The pull of the moon",
        w: ["Wind blowing the waves", "Rivers filling the sea", "Earth heating the water"],
        ex: "A cause and effect passage names the cause early. Look for the sentence with the word causes in it."
      },
      {
        p: "A fossil forms only when things go just right. An animal must be buried quickly, before it can rot away or be scattered. Over thousands of years, minerals seep into the buried bone and slowly replace it, turning it to stone. That is why fossils are rare, and why most animals that ever lived left no trace.",
        q: "Why are fossils rare?",
        a: "Burial must happen fast",
        w: ["Bones are too soft", "Minerals are hard to find", "Animals lived long ago"],
        ex: "The passage says only when things go just right. List what has to happen, then pick the hardest step."
      },
      {
        p: "A lever is a stiff bar that turns on a fixed point. Push down on one end and the other end lifts. The farther your hands are from the turning point, the less effort you need, though you must move your end a longer way. A seesaw, a wheelbarrow, and a pair of scissors all work this way.",
        q: "What do you trade for the easier push?",
        a: "You move a longer way",
        w: ["You lift a lighter load", "You need a longer bar", "You push a little faster"],
        ex: "The word though signals a trade. Read what comes after though to learn the cost of the easy part."
      },
      {
        p: "Maple syrup begins as clear sap inside a tree, and it barely tastes sweet at first. Farmers tap the trunk in early spring, when cold nights and warm days make the sap run. Then they boil it for hours. About forty buckets of sap boil down into a single bucket of thick syrup.",
        q: "Why must the sap be boiled?",
        a: "To cook the water off",
        w: ["To warm it for spring", "To clean out the bark", "To turn it clear again"],
        ex: "Notice the numbers at the end: forty buckets become one. Ask yourself what left the pot while it boiled."
      },
      {
        p: "The Arctic tern makes the longest migration of any bird. Each year it flies from the top of the world to the bottom and back again, chasing summer at both ends. Over a lifetime, a single tern may travel far enough to reach the moon and return. It rests on the wind and sleeps as it glides.",
        q: "Why does the tern fly so far each year?",
        a: "It follows the summer",
        w: ["It is chasing the moon", "It cannot find its nest", "It races the other birds"],
        ex: "The phrase chasing summer at both ends explains the whole trip. Turn that phrase into your own words."
      },
      {
        p: "A library is not just a room full of books. A librarian arranges every book by subject so that anything about space sits beside everything else about space. Librarians also help people search for facts, run story hours for young children, and lend out tools, seeds, and instruments in some towns.",
        q: "Why are books grouped by subject?",
        a: "So like topics sit together",
        w: ["So the shelves look tidy", "So the newest books show", "So each shelf holds ten"],
        ex: "The word so tells you the purpose. Read the example about space and say what that example shows."
      },
      {
        p: "No two snowflakes are exactly alike. Each one begins as a speck of dust with water freezing around it, and as it tumbles through the cloud it meets slightly different air at every moment. Those tiny differences shape its arms. Every snowflake has six arms, though, because of the way water locks together.",
        q: "Why does every snowflake have six arms?",
        a: "Water always locks that way",
        w: ["Dust specks come in sixes", "Six arms fall the fastest", "Cold air has six corners"],
        ex: "The passage explains what is different and what is always the same. Match the question to the same part."
      },
      {
        p: "A marathon runner does not sprint. Running slower than your top speed lets your body burn fuel steadily instead of using it all at once. Runners who start too fast often slow to a walk near the end, while runners who hold back pass them in the final miles. Pacing wins the race.",
        q: "Why do some fast starters finish poorly?",
        a: "They burn fuel too soon",
        w: ["They train the hardest", "They start in the back", "They run the wrong path"],
        ex: "The passage contrasts two kinds of runners. Find the pair of ideas joined by the word while."
      },
      {
        p: "One inventor came home from a walk and found prickly seed pods stuck all over his dog. Instead of brushing them off and forgetting about them, he looked at one under a microscope. Each pod was covered with thousands of tiny hooks. He copied those hooks, added soft loops, and invented a sticky fastener.",
        q: "What did the inventor do that most people would not?",
        a: "He studied the stuck pods",
        w: ["He walked his dog daily", "He threw the pods away", "He bought a microscope"],
        ex: "Look for the words Instead of. They tell you how this person acted differently from everyone else."
      },
      {
        p: "A coral reef looks like colorful stone, but it is built by animals. Each coral is a soft creature no bigger than a pencil eraser, and it makes a hard cup around itself. When one dies, the next builds on top. After thousands of years, those stacked cups become a reef that shelters countless fish.",
        q: "How does a reef get so large?",
        a: "New coral builds on old",
        w: ["One coral keeps growing", "Waves pile the rocks up", "Fish carry stones there"],
        ex: "Two sentences describe one small step that repeats. Think about what happens after thousands of years."
      },
      {
        p: "A roller coaster has no engine. A chain hauls the train up the first hill, and after that the whole ride is a trade. Rolling downhill turns height into speed, and speed carries the train up the next hill. Because a little energy is lost to rubbing each time, every hill after the first must be shorter.",
        q: "Why does each hill get shorter?",
        a: "Some energy is lost",
        w: ["The track runs out", "The engine slows down", "Riders get too heavy"],
        ex: "The last sentence starts with Because. That word introduces the reason, so read what follows it."
      }
    ]
  };
  const POEMS = {
    1: [
      {
        p: "My little seed is in the ground.<br>I water it and look around.<br>I wait all week. I wait all day.<br>Then one green leaf says hello, hey!",
        q: 'Which word in the poem rhymes with "ground"?',
        a: "around",
        w: ["little", "water", "green"],
        ex: "Rhyming words end with the same sound. Say ground out loud, then try each word and listen to the ending."
      },
      {
        p: "Rain, rain, on my hat.<br>Rain, rain, on the cat.<br>Rain, rain, in the street.<br>Rain, rain, on my feet.",
        q: "Which words are said again at the start of every line?",
        a: "Rain, rain",
        w: ["On my hat", "In the street", "On my feet"],
        ex: "A repeated line is one you hear more than once. Listen to the first words of each line and find the match."
      },
      {
        p: "The moon is round and bright and high.<br>It floats up in the quiet sky.<br>It does not make a single sound.<br>It only sails the whole night round.",
        q: "How does this poem make you feel?",
        a: "Calm and quiet",
        w: ["Silly and giggly", "Scared and shaky", "Busy and rushed"],
        ex: "Look for feeling words in the poem, like quiet and floats. Soft words usually build a calm feeling."
      },
      {
        p: "I have a dog. His name is Pete.<br>He wags his tail and licks my feet.<br>He drops his ball right by the door.<br>He wants to play a little more.",
        q: 'Which word rhymes with "door"?',
        a: "more",
        w: ["ball", "play", "feet"],
        ex: "The rhyme usually sits at the end of the very next line. Read the last word of each line and listen."
      },
      {
        p: "Buzz goes the bee in the tall pink flower.<br>Buzz goes the bee for hour after hour.<br>Buzz goes the bee with pollen on her knees.<br>Buzz goes the bee back home through the trees.",
        q: "What sound word starts every line?",
        a: "Buzz",
        w: ["Bee", "Hour", "Pink"],
        ex: "A poem often repeats a word to keep a beat. Listen to the very first word of each line."
      },
      {
        p: "Snow came down all through the night.<br>The yard woke up all soft and white.<br>I pull my boots on, one and two.<br>There is a whole white world to do!",
        q: "What time of year is this poem about?",
        a: "Winter",
        w: ["Summer", "Spring", "Fall"],
        ex: "Poems do not always name the season. Find clue words like snow and white, then think when that happens."
      },
      {
        p: "My little seed is in the ground.<br>I water it and look around.<br>I wait all week. I wait all day.<br>Then one green leaf says hello, hey!",
        q: "What is this poem mostly about?",
        a: "Waiting for a seed",
        w: ["Playing in water", "Counting the days", "Picking green leaves"],
        ex: "Ask what every single line is about. The choice that fits all four lines is the topic."
      },
      {
        p: "Rain, rain, on my hat.<br>Rain, rain, on the cat.<br>Rain, rain, in the street.<br>Rain, rain, on my feet.",
        q: "Which two words in the poem rhyme?",
        a: "Hat and cat",
        w: ["Rain and hat", "Street and rain", "Cat and street"],
        ex: "Rhymes sit at the ends of lines. Say the last word of line one and line two together and listen."
      },
      {
        p: "The moon is round and bright and high.<br>It floats up in the quiet sky.<br>It does not make a single sound.<br>It only sails the whole night round.",
        q: 'Which word rhymes with "high"?',
        a: "sky",
        w: ["sound", "round", "night"],
        ex: "Listen only to the ending sound of each word. Ignore how the words are spelled."
      },
      {
        p: "I have a dog. His name is Pete.<br>He wags his tail and licks my feet.<br>He drops his ball right by the door.<br>He wants to play a little more.",
        q: "How does the speaker feel about the dog?",
        a: "Fond of him",
        w: ["Afraid of him", "Bored with him", "Angry at him"],
        ex: "Look at what the speaker chooses to notice. Warm little details usually show a warm feeling."
      },
      {
        p: "Snow came down all through the night.<br>The yard woke up all soft and white.<br>I pull my boots on, one and two.<br>There is a whole white world to do!",
        q: "Which words rhyme in this poem?",
        a: "Night and white",
        w: ["Snow and yard", "Boots and world", "Soft and two"],
        ex: "Rhyming words sit at the ends of the lines. Check the end of line one and line two first."
      }
    ],
    2: [
      {
        p: "The wind is a broom that sweeps the street.<br>It tumbles the leaves around my feet.<br>It rattles the gate and shakes the tree,<br>then hurries off without asking me.",
        q: "What is the wind compared to in this poem?",
        a: "A broom",
        w: ["A brown gate", "A tall tree", "A dry leaf"],
        ex: "When a poem says one thing is another thing, that is a word picture. Look closely at the first line."
      },
      {
        p: 'Every single morning, rain or sun,<br>my grandma says, "Today will be fun."<br>Every single evening, late and gray,<br>my grandma says, "That was a good day."',
        q: "Which words repeat in this poem?",
        a: "Every single",
        w: ["Rain or sun", "Late and gray", "A good day"],
        ex: "Read the first two words of line one and line three. Poets repeat words to tie the parts together."
      },
      {
        p: "I lost my library book today.<br>I looked in every place I play.<br>I checked the couch. I checked the stair.<br>It was inside my own school chair.",
        q: "How does the speaker feel at the start of the poem?",
        a: "Worried",
        w: ["Sleepy", "Excited", "Proud"],
        ex: "The first line tells what went wrong. Ask yourself how you would feel if that happened to you."
      },
      {
        p: "Clap your hands and stomp your feet.<br>Clap your hands and find the beat.<br>Faster now and faster yet,<br>slow it down, do not forget.",
        q: "What makes this poem feel like music?",
        a: "It keeps a steady beat",
        w: ["It has very long words", "It tells a sad story", "It uses no rhyming words"],
        ex: "Clap along while you listen. If your claps land evenly, the poem has a steady rhythm."
      },
      {
        p: "A garden needs a bit of rain.<br>A garden needs the sun again.<br>A garden needs a patient hand<br>to press the seeds into the land.",
        q: "What does this poem say a garden needs?",
        a: "Rain, sun, and care",
        w: ["Only rocks and shade", "Wind and cold nights", "Nothing much at all"],
        ex: "Three lines begin the same way. Collect what comes after each one, then put them all together."
      },
      {
        p: "My shadow copies all I do.<br>It hops the moment that I hop, too.<br>But when a cloud slides over me,<br>my shadow hides where I cannot see.",
        q: "What happens to the shadow when a cloud comes?",
        a: "It goes away",
        w: ["It gets bigger", "It hops faster", "It turns dark"],
        ex: "The word But signals a change. Read the lines after But to find out what is different."
      },
      {
        p: "The wind is a broom that sweeps the street.<br>It tumbles the leaves around my feet.<br>It rattles the gate and shakes the tree,<br>then hurries off without asking me.",
        q: "What does the wind do to the leaves?",
        a: "It tumbles them",
        w: ["It stacks them up", "It paints them red", "It hides them away"],
        ex: "Find the word leaves in the poem, then read the words that come right before it."
      },
      {
        p: 'Every single morning, rain or sun,<br>my grandma says, "Today will be fun."<br>Every single evening, late and gray,<br>my grandma says, "That was a good day."',
        q: "What kind of person does the grandma seem to be?",
        a: "Hopeful",
        w: ["Grumpy", "Worried", "Confused"],
        ex: "Read what a character says out loud. Their own words show what kind of person they are."
      },
      {
        p: "I lost my library book today.<br>I looked in every place I play.<br>I checked the couch. I checked the stair.<br>It was inside my own school chair.",
        q: "Where was the book all along?",
        a: "In her chair",
        w: ["On the stair", "Under a couch", "Behind the door"],
        ex: "Listen to the very last line. A poem often saves its answer for the ending."
      },
      {
        p: "Clap your hands and stomp your feet.<br>Clap your hands and find the beat.<br>Faster now and faster yet,<br>slow it down, do not forget.",
        q: "What does this poem want you to do?",
        a: "Move along with it",
        w: ["Sit still and read", "Sing a sad song", "Count to one hundred"],
        ex: "Notice the action words at the start of each line. They tell you what the poem is asking of you."
      },
      {
        p: "A garden needs a bit of rain.<br>A garden needs the sun again.<br>A garden needs a patient hand<br>to press the seeds into the land.",
        q: "Which words start three of the lines?",
        a: "A garden needs",
        w: ["A bit of rain", "Into the land", "The patient hand"],
        ex: "Listen to the first three words of each line. A repeated phrase is easy to hear if you listen for it."
      },
      {
        p: "My shadow copies all I do.<br>It hops the moment that I hop, too.<br>But when a cloud slides over me,<br>my shadow hides where I cannot see.",
        q: 'Which word rhymes with "me"?',
        a: "see",
        w: ["do", "too", "cloud"],
        ex: "Say each choice right after the word me and listen for the matching ending sound."
      }
    ]
  };
  const LIT_PASSAGES = {
    1: [
      {
        p: 'Priya could not find her red mitten. She looked under the bed and behind the door. "Try the coat pocket," said her brother Theo. The mitten was right there. Priya smiled and pulled it on.',
        name: "Priya",
        char: { a: "Priya", w: ["Theo", "Her mom", "The teacher"] },
        prob: { a: "Her mitten was lost", w: ["Her brother was late", "The door would not shut", "She had no warm coat"] },
        said: { quote: "Try the coat pocket", a: "Theo", w: ["Priya", "Her mom", "A neighbor"] }
      },
      {
        p: 'Diego wanted to ride the tall slide, but the ladder looked very high. His friend Mei climbed up first. "I will wait for you at the top," she called. Diego took a deep breath and climbed.',
        name: "Diego",
        char: { a: "Diego", w: ["Mei", "A teacher", "The slide"] },
        feel: { a: "Nervous", w: ["Angry", "Sleepy", "Cheerful"], ex: "Watch what the character does with his body. A deep breath is a clue about how he feels inside." },
        evid: { a: "He took a deep breath", w: ["He ran up the ladder", "He called out to Mei", "He slid down quickly"] },
        pred: { a: "He will slide down", w: ["He will walk back home", "He will take a long nap", "He will climb back down"] }
      },
      {
        p: "It was the first hot day of summer. Amara set up a lemonade stand at the end of her street. Nobody came for a long time. Then a whole soccer team walked by, and every cup was gone.",
        name: "Amara",
        set: { a: "On her street", w: ["At a big school", "Inside a store", "In the park"] },
        beg: { a: "She sets up a stand", w: ["She sells every cup", "A soccer team walks by", "She counts her money"] },
        prob: { a: "No one bought any", w: ["She spilled the jug", "The stand fell over", "She lost her money"] },
        end: { a: "She sold it all", w: ["She went home sad", "She made more signs", "She closed up early"] }
      },
      {
        p: 'Jonah brought a book about sharks to school. His friend Sofia brought a book about horses. "Want to trade?" asked Sofia. Jonah learned about hooves, and Sofia learned about fins.',
        name: "Jonah",
        name2: "Sofia",
        cmp: { a: "They like different animals", w: ["They both brought the same book", "Only one of them can read", "They both like horses only"] },
        said: { quote: "Want to trade?", a: "Sofia", w: ["Jonah", "The teacher", "A librarian"] },
        set: { a: "At school", w: ["At a farm", "In a barn", "At the zoo"] }
      },
      {
        p: 'Kwame planted beans in a paper cup. Every morning he checked the dirt. Nothing happened for six days. On the seventh day, a tiny green loop pushed up. "You did it!" said his teacher, Ms. Lopez.',
        name: "Kwame",
        prob: { a: "Nothing was growing", w: ["His cup broke apart", "He forgot the water", "The dirt was too wet"] },
        les: { a: "Patience pays off", w: ["Beans do not grow", "Cups are for drinking", "Mornings are too long"] },
        said: { quote: "You did it", a: "Ms. Lopez", w: ["Kwame", "His father", "A classmate"] }
      },
      {
        p: 'Lila and her grandpa walked to the pond every Saturday. They counted ducks and tossed small stones. One Saturday the pond was frozen. "The ducks are resting," Grandpa said. "They will come back in spring."',
        name: "Lila",
        set: { a: "At a pond", w: ["On a boat", "In a barn", "At a lake"] },
        pov: { a: "A narrator", w: ["Lila herself", "Her grandpa", "The ducks"] },
        char: { a: "Lila", w: ["Her grandpa", "The ducks", "A neighbor"] },
        said: { quote: "The ducks are resting", a: "Her grandpa", w: ["Lila", "Her mother", "A park worker"] },
        pred: { a: "The ducks come back", w: ["The pond stays frozen", "The ducks fly to a farm", "Lila stops going there"] }
      },
      {
        p: 'Owen spilled paint on the art table. He froze. Then he grabbed a rag and wiped it clean before anyone slipped. "Thank you for fixing that," said Mr. Dunn.',
        name: "Owen",
        sol: { a: "He wiped it up", w: ["He ran outside", "He hid the rag", "He asked for help"] },
        feel: { a: "Worried", w: ["Cheerful", "Silly", "Bored"] },
        said: { quote: "Thank you for fixing that", a: "Mr. Dunn", w: ["Owen", "A friend", "The painter"] }
      },
      {
        p: "Nadia could not sleep. The wind rattled her window all night. She pulled her blanket up and hummed the song her mom sings. Soon her eyes closed and the wind sounded like the sea.",
        name: "Nadia",
        prob: { a: "She could not sleep", w: ["She lost her blanket", "Her window was open", "She forgot the words"] },
        sol: { a: "She hummed a song", w: ["She shut the window", "She called for help", "She turned on a lamp"] },
        feel: { a: "Uneasy", w: ["Angry", "Hungry", "Excited"] }
      },
      {
        p: 'The class hamster got out of its cage. Ravi looked behind the bookshelf. Ellie looked under the rug. "Here he is!" whispered Ellie, pointing at a shoe by the door.',
        name: "Ravi",
        name2: "Ellie",
        said: { quote: "Here he is", a: "Ellie", w: ["Ravi", "The hamster", "Their teacher"] },
        prob: { a: "The hamster escaped", w: ["A shoe went missing", "The rug got dirty", "The cage door broke"] },
        cmp: { a: "They searched other spots", w: ["Only Ellie liked the pet", "They both looked at rugs", "Neither of them looked"] }
      },
      {
        p: "Marcus wanted to jump rope with the big kids, but the rope spun too fast. His sister Yuki turned the rope slowly for him. After many tries, Marcus jumped ten times in a row.",
        name: "Marcus",
        beg: { a: "Marcus cannot jump in", w: ["Marcus jumps ten times", "Yuki slows the rope", "Marcus buys a new rope"] },
        mid: { a: "Yuki slows the rope", w: ["Marcus jumps ten times", "The rope spins too fast", "Marcus goes home sad"] },
        end: { a: "Marcus jumps ten times", w: ["The rope spins too fast", "Yuki turns the rope slow", "Marcus watches the kids"] }
      },
      {
        p: 'Zara found a wallet on the sidewalk near the market. She could see money inside. She carried it straight to the market desk. "Someone is going to be very glad," said Ms. Ruiz at the desk.',
        name: "Zara",
        les: { a: "Do the honest thing", w: ["Keep what you find", "Money buys happiness", "Never walk to markets"] },
        sol: { a: "She turned it in", w: ["She kept the money", "She left it there", "She hid it at home"] },
        said: { quote: "Someone is going to be very glad", a: "Ms. Ruiz", w: ["Zara", "Her mother", "A shopper"] }
      },
      {
        p: "Finn wore his boots to the park because the weather report said rain. The sun stayed out all day. His friends teased him a little. Then a big puddle from yesterday showed up, and only Finn could stomp in it.",
        name: "Finn",
        pred: { a: "Finn will stomp away", w: ["Finn will take off his boots", "His friends will go home", "The rain will start soon"] },
        les: { a: "Being ready helps", w: ["Never trust a report", "Boots are only for rain", "Friends are always right"] },
        char: { a: "Finn", w: ["His friends", "The puddle", "A reporter"] }
      },
      {
        p: 'I could not find my library book anywhere. I looked in my backpack and under my bed. "Check the car, Andre," said my dad. It was on the back seat, under my soccer bag.',
        name: "Andre",
        pov: { a: "Andre himself", w: ["A narrator", "His dad", "The librarian"] },
        prob: { a: "His book was missing", w: ["His bag was too small", "His dad was late", "The car was locked"] },
        sol: { a: "He looked in the car", w: ["He bought a new book", "He borrowed a book", "He stayed home"] },
        said: { quote: "Check the car, Andre", a: "His dad", w: ["Andre", "The librarian", "His teacher"] }
      },
      {
        p: 'I was the last one picked for the kickball team. I kicked the ball anyway and it flew over everybody. "Nice one, Tomas!" my friend Ben yelled. I ran all the way around the bases.',
        name: "Tomas",
        pov: { a: "Tomas himself", w: ["A narrator", "Ben", "The coach"] },
        end: { a: "He runs the bases", w: ["He gets picked first", "He drops the ball", "He walks off the field"] },
        said: { quote: "Nice one, Tomas", a: "Ben", w: ["Tomas", "The coach", "His father"] }
      },
      {
        p: 'My kitten hid under the porch and would not come out. I called and called. "Try her food bowl, Mateo," Mom said. So I set the bowl on the step and sat very still. In a little while the kitten walked out and ate.',
        name: "Mateo",
        pov: { a: "Mateo himself", w: ["A narrator", "His mom", "The kitten"] },
        prob: { a: "His kitten would not come out", w: ["His kitten would not eat", "He could not find the bowl", "The porch step was broken"] },
        sol: { a: "He set out her food", w: ["He crawled under the porch", "He called her much louder", "He shut the porch door"] },
        said: { quote: "Try her food bowl, Mateo", a: "His mom", w: ["Mateo", "His sister", "A neighbor"] }
      }
    ],
    2: [
      {
        p: "Camila had practiced her song for weeks, but when she stepped onto the stage the words flew out of her head. She stared at the lights. Then she found her uncle in the third row, tapping the beat on his knee. Camila watched his hand, caught the rhythm, and started to sing.",
        name: "Camila",
        feel: { a: "Frightened", w: ["Delighted", "Confused", "Impatient"] },
        evid: { a: "The words left her", w: ["She sang right away", "She waved at the crowd", "She tapped her own knee"] },
        sol: { a: "Her uncle kept time", w: ["She left the stage", "The lights turned off", "She read from a page"] }
      },
      {
        p: 'Ade and his neighbor Rosa both wanted the one basketball hoop in the courtyard. Ade liked to shoot free throws alone. Rosa liked to play games with a crowd. They argued for a while. Then Rosa said, "You take the first half hour, I take the second." After that they took turns every day.',
        name: "Ade",
        name2: "Rosa",
        cmp: { a: "They play in other ways", w: ["They both shoot alone", "Neither of them shares", "They like the same game"] },
        sol: { a: "They share by turns", w: ["They found a new hoop", "They stopped playing", "They flipped for it"] },
        said: { quote: "You take the first half hour", a: "Rosa", w: ["Ade", "A neighbor", "The coach"] }
      },
      {
        p: "The old apple tree in the schoolyard was going to be cut down because a branch had cracked. Noor asked if a tree doctor could come first. The principal was not sure, but she called one. The tree doctor trimmed the cracked branch and said the rest of the tree was healthy. The tree stayed.",
        name: "Noor",
        prob: { a: "A branch had cracked", w: ["The apples tasted bad", "No one watered the tree", "The yard was too small"] },
        sol: { a: "An expert trimmed it", w: ["They cut it all down", "They planted a new one", "Noor watered it daily"] },
        les: { a: "Ask before you act", w: ["Old trees are useless", "Never trust a doctor", "Cutting is always best"] }
      },
      {
        p: "Every Tuesday, Tomas rode with his mother to the food pantry where she volunteered. At first he only stacked cans. One Tuesday a girl his age came in with her father, and Tomas noticed she was staring at her shoes. He walked over and asked if she wanted to help stack. She did.",
        name: "Tomas",
        set: { a: "At a food pantry", w: ["At a grocery store", "Inside a classroom", "On a school bus"] },
        feel: { who: "the girl", a: "Shy", w: ["Angry", "Proud", "Bored"] },
        evid: { who: "the girl", a: "She looked down", w: ["She yelled loudly", "She stacked cans", "She ran outside"] }
      },
      {
        p: "The kite string snapped and Aisha watched her kite sail over the fence into a yard she did not know. She stood at the gate for a long minute. Finally she knocked. An old man named Mr. Petrov answered, listened, and walked with her to the flower bed where the kite had landed.",
        name: "Aisha",
        prob: { a: "Her kite went over", w: ["Her string was too long", "She lost the gate key", "The wind stopped blowing"] },
        feel: { a: "Unsure", w: ["Angry", "Joyful", "Sleepy"] },
        sol: { a: "She knocked and asked", w: ["She climbed the fence", "She waited for wind", "She bought a new kite"] }
      },
      {
        p: "Leo told everyone he had cleaned the classroom guinea pig cage, but he had only changed the water. By Friday the cage smelled. His teacher did not scold him. She just handed him a fresh bag of bedding and stayed while he did the whole job. Leo did it right every week after that.",
        name: "Leo",
        prob: { a: "Leo skipped the job", w: ["The guinea pig ran off", "The bedding bag was gone", "The teacher was absent"] },
        les: { a: "Do the whole job", w: ["Never clean a cage", "Teachers should scold", "Pets are too much work"] },
        pred: { a: "Leo keeps his word", w: ["Leo quits the class", "The pig gets a new cage", "Leo tells more stories"] }
      },
      {
        p: "Grace and her cousin Bo built a fort out of couch cushions. Grace wanted a tall tower. Bo wanted a long tunnel. The tower kept falling on the tunnel. At last they built the tunnel first and set the tower at the far end, where nothing could knock it over.",
        name: "Grace",
        name2: "Bo",
        cmp: { a: "They wanted other shapes", w: ["They both wanted towers", "Neither one built at all", "They used different rooms"] },
        beg: { a: "They start a fort", w: ["The tower falls down", "They finish the tunnel", "They put cushions back"] },
        mid: { a: "The tower kept falling", w: ["They build a long tunnel", "They gather the cushions", "They finish a big fort"] },
        sol: { a: "They built both parts", w: ["They stopped building", "They took the tower down", "Grace built it alone"] }
      },
      {
        p: "Elena moved to a new town in the middle of the school year. On her first morning she sat alone with her lunch. A boy named Malik sat down across from her and asked what her old school was like. Elena talked for the whole lunch. By the end of the week she had four names in her notebook.",
        name: "Elena",
        pov: { a: "A narrator", w: ["Elena", "Malik", "The teacher"] },
        set: { a: "At a new school", w: ["At her old school", "Inside her own house", "On a long car ride"] },
        prob: { a: "She knew nobody yet", w: ["She lost her lunch box", "Her notebook went missing", "Malik would not talk"] },
        feel: { a: "Lonely", w: ["Angry", "Bored", "Excited"] },
        end: { a: "She made friends", w: ["She moved away again", "She ate alone all week", "She lost her notebook"] }
      },
      {
        p: "The soccer game was tied and Ivan had a clear shot. Out of the corner of his eye he saw Hana standing wide open, closer to the goal. Ivan had never scored a goal all season. He passed anyway. Hana scored, and the whole team lifted them both onto their shoulders.",
        name: "Ivan",
        prob: { a: "Ivan wanted a goal", w: ["The game was rained out", "Hana was hurt badly", "The team had no ball"] },
        les: { a: "The team comes first", w: ["Never pass the ball", "Scoring is all that counts", "Only stars win games"] },
        pred: { a: "Ivan will pass again", w: ["Ivan will quit the team", "Hana will stop playing", "The team will not talk"] }
      },
      {
        p: "Yuki wanted a dog more than anything. Her parents said a dog was a lot of work. So Yuki made a chart and walked the neighbor dog every day for two months, rain or shine. She never missed one day. On her birthday her parents took her to meet a puppy.",
        name: "Yuki",
        prob: { a: "She wanted a dog", w: ["Her chart went missing", "The neighbor moved out", "She had too many pets"] },
        sol: { a: "She proved herself", w: ["She begged every day", "She bought a puppy", "She made a new chart"] },
        les: { a: "Show, do not just ask", w: ["Charts are boring work", "Parents always say yes", "Puppies are free gifts"] }
      },
      {
        p: "It was pouring, and the school bus was late. Ms. Whitfield stood at the curb holding one wide umbrella over as many first graders as would fit. Water ran off the edge and down her sleeve. When the bus finally pulled up, she was soaked and every child was dry.",
        name: "Ms. Whitfield",
        set: { a: "Outside in rain", w: ["Inside the gym", "On a warm bus", "At a dry desk"] },
        les: { a: "Care about others", w: ["Stay dry yourself", "Buses are never late", "Umbrellas break fast"] },
        evid: { a: "She got wet for them", w: ["She held one umbrella", "She waited for a bus", "She stood at the curb"], ex: "Evidence has to prove the point, not just be true. Pick the detail that shows what it cost her." }
      },
      {
        p: "Marcus and his little brother Sam shared a room. Marcus liked the light on to read. Sam could not fall asleep with it on. They tried arguing, which helped nobody. Then Marcus found a small clip lamp that pointed only at his book. Sam slept, and Marcus finished his chapter.",
        name: "Marcus",
        name2: "Sam",
        cmp: { a: "They need other things", w: ["They both love reading", "They sleep at odd hours", "Neither one shares well"] },
        sol: { a: "A small clip lamp", w: ["They stop arguing", "Sam moves rooms", "Marcus stops reading"] },
        pov: { a: "A narrator", w: ["Marcus", "Sam", "Their mother"] },
        prob: { a: "The light kept Sam awake", w: ["They had no lamp at all", "Marcus could not read yet", "Sam wanted his own room"] },
        end: { a: "Both of them got what they needed", w: ["Sam went to sleep on the couch", "Marcus stopped reading at night", "They argued until morning"] }
      },
      {
        p: 'I had wanted a dog for two whole years, so when my mom said we were driving to the shelter I could not sit still in the car. Every dog there was barking except one. She was small and gray, and she just watched me through the wire. "That one has been waiting a long time, Ruby," the man said. We named her Pepper, and she rode home in my lap.',
        name: "Ruby",
        pov: { a: "Ruby herself", w: ["A narrator", "Her mom", "The man at the shelter"] },
        sol: { a: "She picked the quiet dog", w: ["She picked the loudest dog", "She came back another day", "She went home with no dog"] },
        said: { quote: "That one has been waiting a long time", a: "The man at the shelter", w: ["Ruby", "Her mom", "A dog walker"] }
      },
      {
        p: 'My grandfather taught me to fish off the dock behind his house. For a whole hour nothing happened and my arms got tired. "The waiting is the part most people skip, Isaiah," he said. So I held on. Then the line pulled hard, and I brought up a bass longer than my forearm.',
        name: "Isaiah",
        pov: { a: "Isaiah himself", w: ["A narrator", "His grandfather", "The fish"] },
        les: { a: "Waiting is part of the work", w: ["Fishing is always easy", "Skip the boring parts", "Big fish come first"] },
        said: { quote: "The waiting is the part most people skip", a: "His grandfather", w: ["Isaiah", "His father", "A neighbor"] }
      },
      {
        p: 'I am the slowest reader in my group, and for a long time I pretended I was not. When my turn came I counted ahead to my sentence and practiced it in my head so it would sound easy. Then Mrs. Aguilar asked me to stay after and read to her alone. "Take all the time you want, Jordan," she said, and she meant it. Now I read to her every Thursday, and I do not count ahead anymore.',
        name: "Jordan",
        pov: { a: "Jordan himself", w: ["A narrator", "Mrs. Aguilar", "The reading group"] },
        prob: { a: "He was hiding how he read", w: ["He had lost his reading book", "His group met far too early", "Mrs. Aguilar read too fast"] },
        les: { a: "Getting help beats hiding", w: ["Reading fast is the goal", "Never read out loud again", "Practice only at home"] },
        said: { quote: "Take all the time you want, Jordan", a: "Mrs. Aguilar", w: ["Jordan", "His mother", "A classmate"] }
      }
    ],
    3: [
      {
        p: "Nia had wanted the lead in the class play since September. When the list went up, her name sat beside a smaller part, and Priya had the lead. Nia felt her face go hot. She went home and did not open her script for two days. On the third day she read it anyway and found that her small part had the funniest line in the whole show. At the performance, the audience laughed loudest at her.",
        name: "Nia",
        feel: { a: "Disappointed", w: ["Enthusiastic", "Confused", "Grateful"] },
        evid: { a: "Her face went hot", w: ["She read her script", "She learned the lines", "She laughed out loud"] },
        mid: { a: "She ignored the script", w: ["She got the lead role", "The audience laughed", "She read the whole play"] },
        les: { a: "Small parts matter", w: ["Never join a play", "Only leads get laughs", "Always quit early"] }
      },
      {
        p: "Every summer, Ravi visited his grandmother in a town where the power went out during storms. Ravi hated the dark. His grandmother kept a shelf of candles, but she never lit them right away. First she asked Ravi to name every sound he could hear. Crickets. A dripping gutter. The neighbors laughing. By the time she struck the match, Ravi had stopped gripping the arm of the chair.",
        name: "Ravi",
        prob: { a: "Ravi feared the dark", w: ["The candles were gone", "The storm broke a gate", "His grandmother was ill"] },
        sol: { a: "She had him listen", w: ["She lit every candle", "They drove into town", "He slept through it"] },
        evid: { a: "He let go of the chair", w: ["He counted the candles", "He ran to the window", "He asked for a match"] },
        pov: { a: "A narrator", w: ["Ravi", "His grandmother", "The neighbors"] },
        set: { a: "Where his grandmother lives", w: ["Where he goes to school", "Inside a candle shop", "On a long bus ride"] },
        les: { a: "Noticing beats fearing", w: ["Candles are dangerous", "Storms go on forever", "Never visit in summer"] }
      },
      {
        p: "The fifth graders ran the school recycling program, and this year they asked the first graders to help. Amara was given the job of flattening boxes, which sounded dull. Then she noticed that the stack tipped over every time it passed her knee. She built a low frame from two crates so the boxes leaned back instead of forward. The fifth graders started calling it the Amara Rack.",
        name: "Amara",
        prob: { a: "The stack kept tipping", w: ["No one saved the boxes", "The crates were missing", "Her job was too hard"] },
        sol: { a: "She made a frame", w: ["She stacked them low", "She asked for help", "She quit the program"] },
        char: { a: "Amara", w: ["The fifth graders", "The school janitor", "The teacher"] },
        les: { a: "Small jobs can matter", w: ["Dull work is useless", "Only big kids can lead", "Never build with crates"] }
      },
      {
        p: "Diego and Malik both entered the science fair. Diego spent three weeks testing which paper airplane design flew farthest, throwing each one forty times and writing down every number. Malik built a beautiful model volcano the night before. The judges gave Diego the ribbon. Malik was upset until Diego showed him the notebook full of numbers, and Malik asked if they could work together next year.",
        name: "Diego",
        name2: "Malik",
        cmp: { a: "One rushed, one did not", w: ["They both made volcanoes", "Neither one entered it", "They took the same time"] },
        les: { a: "Careful work pays off", w: ["Pretty things always win", "Never enter a fair", "Rushing is a fine plan"] },
        pred: { a: "They will team up", w: ["They will stop talking", "Malik will win alone", "Diego will quit science"] },
        end: { a: "Malik asks to team up", w: ["Diego gives the ribbon", "Malik builds a volcano", "Diego throws the plane"] }
      },
      {
        p: "The library on Sixth Street was small and always warm. Mr. Petrov ran it alone. When the town wanted to close it to save money, Sofia and her class wrote letters describing what the library did for them. Sofia counted: her class alone had borrowed nine hundred books that year. The town council read the letters, looked at the number, and voted to keep the library open.",
        name: "Sofia",
        prob: { a: "It might be closed", w: ["Mr. Petrov moved away", "The books were all lost", "The room was too cold"] },
        sol: { a: "They wrote letters", w: ["They bought the books", "They found new money", "They moved the shelves"] },
        les: { a: "Speaking up works", w: ["Libraries never close", "Numbers are boring", "Only adults decide"] },
        set: { a: "In a small town", w: ["On a big farm", "In a large city", "At a busy port"] }
      },
      {
        p: "Hana had trained all winter for the mile. On race day the wind pushed hard against the runners on the back stretch. Hana had planned to lead the whole way, but after two laps her legs burned. She dropped in behind a taller runner and let that runner block the wind. With one lap left, Hana stepped out and passed her. Afterward she wrote in her notebook: plans can change.",
        name: "Hana",
        prob: { a: "The wind slowed her", w: ["She started too late", "Her shoes came apart", "She forgot her plan"] },
        sol: { a: "She tucked in behind", w: ["She stopped to rest", "She ran a new race", "She sped up at once"] },
        les: { a: "Change plans if needed", w: ["Never follow anyone", "Always lead the race", "Wind should stop you"] },
        pov: { a: "A narrator", w: ["Hana", "The taller runner", "Her coach"] },
        feel: { a: "Determined", w: ["Frightened", "Careless", "Sleepy"] },
        end: { a: "She passes the taller runner", w: ["She drops out of the race", "She follows to the finish", "She trains all winter long"] }
      },
      {
        p: 'Two mice lived near the same farm. The town mouse visited the country mouse and laughed at her plain meal of seeds. "Come to town," he said, "and eat cake every night." The country mouse went along. The cake was wonderful, but a cat padded through the kitchen and they had to hide three times before morning. At dawn the country mouse thanked him and walked home to her quiet seeds.',
        name: "the country mouse",
        name2: "the town mouse",
        les: { a: "Peace beats fancy food", w: ["Cake is always better", "Town mice are unkind", "Seeds taste like cake"] },
        said: { quote: "Come to town", a: "The town mouse", w: ["The country mouse", "A farmer", "The cat"] },
        cmp: { a: "Each likes her own food", w: ["They both live in town", "Neither of them eats", "They share one kitchen"] },
        end: { a: "She goes back home", w: ["She stays in the town", "She chases off the cat", "She bakes her own cake"] }
      },
      {
        p: "A crow found a pitcher with a little water at the bottom. Her beak could not reach it. She tried tipping the pitcher over, but it was far too heavy. Then she noticed pebbles scattered on the path. One by one she dropped them in, and with each pebble the water climbed a little higher, until at last it reached the top and she drank.",
        name: "the crow",
        les: { a: "Thinking beats forcing", w: ["Water is hard to find", "Pitchers are too heavy", "Crows can lift anything"] },
        prob: { a: "She could not reach", w: ["The pitcher was empty", "The path had no stones", "Another bird took it"] },
        sol: { a: "She added pebbles", w: ["She tipped it over", "She flew to a pond", "She broke the pitcher"] },
        mid: { a: "Tipping did not work", w: ["She spots the pebbles", "She drinks the water", "She finds the pitcher"] }
      },
      {
        p: "I moved to a new school in the middle of March, which is the worst time to move, because everybody already has a seat and a partner and a joke they all understand. For two weeks I ate lunch alone and read the same book over and over. Then a girl named Delia sat down across from me. “Wait until chapter nine, Kofi,” she said. “It gets good.” By April I had somebody to save a seat for.",
        name: "Kofi",
        pov: { a: "Kofi himself", w: ["A narrator", "Delia", "A lunch teacher"] },
        prob: { a: "He had no friends yet", w: ["He lost his library book", "He kept missing the bus", "His seat was taken"] },
        end: { a: "He has someone to sit with", w: ["He changes schools again", "He finishes the book alone", "He stops going to lunch"] },
        said: { quote: "Wait until chapter nine, Kofi", a: "Delia", w: ["Kofi", "His teacher", "His mother"] }
      },
      {
        p: 'My little sister broke the model plane I had spent a month building. She is three, and she did not know what it was. I carried the pieces to my room, shut the door, and stayed in there until dinner. When I came out she had lined every piece up on the table in rows, smallest to biggest, waiting for me. "Fix it, Elan?" she asked. We glued the wings back on together, and it flies crooked now, which I have decided I like.',
        name: "Elan",
        pov: { a: "Elan himself", w: ["A narrator", "His little sister", "His father"] },
        sol: { a: "They glue it back together", w: ["He builds a second plane", "He hides all the pieces", "He stays in his room"] },
        les: { a: "Forgiving is worth it", w: ["Never share your things", "Glue fixes everything", "Keep the door shut"] },
        said: { quote: "Fix it, Elan", a: "His little sister", w: ["Elan", "His mother", "A friend"] }
      },
      {
        p: 'I told my whole class that I had ridden a horse, which was not true. I had only sat on one at a fair while a man held the rope. For a week I kept adding pieces to the story until it had a name and a barn and a jump. Then my cousin Ana, who really does ride, asked me one question. "Which barn, Theo?" I looked at the floor and said I had made it up. She told me the true version was more interesting anyway, and asked whether I wanted to come to her lesson on Saturday.',
        name: "Theo",
        pov: { a: "Theo himself", w: ["A narrator", "His cousin Ana", "His whole class"] },
        les: { a: "The truth holds up better", w: ["Never talk about horses", "Keep a good story going", "Cousins ask too much"] },
        pred: { a: "He will go to the lesson", w: ["He will tell a bigger story", "He will avoid Ana at school", "He will drop out of class"] },
        said: { quote: "Which barn, Theo", a: "His cousin Ana", w: ["Theo", "His teacher", "A classmate"] }
      }
    ]
  };
  const plain = (t) => String(t).replace(/<br\s*\/?>/gi, "").replace(/<[^>]*>/g, " ").replace(/[ \t]*\u0001[ \t\u0001]*/g, "").replace(/([.!?,;:])\u0001/g, "$1 ").replace(/\u0001/g, ", ").replace(/([.!?,;:])\s*\.(\s|$)/g, "$1 ").replace(/\s+/g, " ").trim();
  const lvOf = (bank, L) => bank[L] ? L : bank[2] ? 2 : 1;
  function genInfo(L) {
    const s = pick(STORIES_INFO[lvOf(STORIES_INFO, L)]);
    return q(
      '<span class="passage">'.concat(s.p, "</span>").concat(s.q),
      "",
      choicesFrom(s.a, s.w),
      s.ex,
      "Listen to this. ".concat(plain(s.p), " Now here is the question. ").concat(s.q)
    );
  }
  function genPoem(L) {
    const s = pick(POEMS[lvOf(POEMS, L)]);
    return q(
      '<span class="passage">'.concat(s.p, "</span>").concat(s.q),
      "",
      choicesFrom(s.a, s.w),
      s.ex,
      "Listen to this poem. ".concat(plain(s.p), " Now here is the question. ").concat(s.q)
    );
  }
  const TF_PAGES = [
    {
      title: "All About Bats",
      h1: "What Bats Eat",
      b1: "One small bat can catch hundreds of insects in a single night.",
      bold: "nocturnal",
      bd: "awake at night",
      h2: "Where Bats Rest",
      b2: "Most bats sleep in caves and hang upside down by their feet.",
      fig: "Parts of a Bat Wing",
      cap: "The drawing shows the long finger bones inside a wing.",
      lookQ: "what bats have for dinner",
      lookA: "h1"
    },
    {
      title: "Where Rain Comes From",
      h1: "Water Goes Up",
      b1: "The sun warms puddles until the water floats up into the sky.",
      bold: "evaporate",
      bd: "to dry up into the air",
      h2: "Water Comes Down",
      b2: "When a cloud gets heavy, the water falls back to the ground.",
      fig: "The Water Cycle",
      cap: "Arrows show the water rising and then falling again.",
      lookQ: "how water gets into the sky",
      lookA: "h1"
    },
    {
      title: "The Busy Honeybee",
      h1: "Inside the Hive",
      b1: "Thousands of bees share one hive, and every bee has a job to do.",
      bold: "nectar",
      bd: "the sweet juice inside flowers",
      h2: "Making Honey",
      b2: "Bees turn nectar into honey and store it in little wax rooms.",
      fig: "Parts of a Bee",
      cap: "Labels point to the head, the wings, and the legs.",
      lookQ: "how honey gets made",
      lookA: "h2"
    },
    {
      title: "How Mountains Grow",
      h1: "Pushing Plates",
      b1: "Huge pieces of Earth push against each other and crumple upward.",
      bold: "crust",
      bd: "the hard outer layer of Earth",
      h2: "Wearing Down",
      b2: "Wind, ice, and rain slowly grind the highest peaks away.",
      fig: "Layers of a Mountain",
      cap: "The drawing shows rock layers stacked in bands.",
      lookQ: "why mountains get smaller",
      lookA: "h2"
    },
    {
      title: "Meet a Firefighter",
      h1: "Gear They Wear",
      b1: "Thick coats, hard hats, and heavy boots keep firefighters safe.",
      bold: "gear",
      bd: "the tools and clothes for a job",
      h2: "The Fire Truck",
      b2: "The truck carries long hoses, tall ladders, and a water tank.",
      fig: "Parts of a Fire Truck",
      cap: "Labels show the ladder, the hose, and the seats.",
      lookQ: "what a firefighter wears",
      lookA: "h1"
    },
    {
      title: "Our Solar System",
      h1: "The Rocky Planets",
      b1: "The four planets closest to the sun are made of rock and metal.",
      bold: "orbit",
      bd: "the path around the sun",
      h2: "The Gas Giants",
      b2: "The outer planets are enormous balls of gas with many moons.",
      fig: "Planets in Order",
      cap: "The picture shows the planets from the sun outward.",
      lookQ: "about the huge gas planets",
      lookA: "h2"
    },
    {
      title: "How a Seed Grows",
      h1: "What a Seed Needs",
      b1: "A seed needs soil, water, and sunlight before it can start.",
      bold: "sprout",
      bd: "to send up a first small shoot",
      h2: "From Shoot to Plant",
      b2: "Roots reach down while a green stem pushes up toward the light.",
      fig: "Inside a Seed",
      cap: "The drawing shows the tiny plant curled up inside.",
      lookQ: "what a seed must have",
      lookA: "h1"
    },
    {
      title: "Life in the Ocean",
      h1: "Near the Shore",
      b1: "Crabs, clams, and sea stars live where the water is shallow.",
      bold: "tide",
      bd: "the daily rise and fall of the sea",
      h2: "The Deep Water",
      b2: "Far out the water is dark and cold, and some fish glow.",
      fig: "Ocean Zones",
      cap: "The chart shows how the water darkens as it deepens.",
      lookQ: "about animals in shallow water",
      lookA: "h1"
    },
    {
      title: "How a Bicycle Works",
      h1: "Pedals and Chain",
      b1: "Your feet turn the pedals, and the chain turns the back wheel.",
      bold: "chain",
      bd: "a loop of linked metal rings",
      h2: "Stopping Safely",
      b2: "Squeezing the brake lever presses soft pads against the wheel.",
      fig: "Parts of a Bicycle",
      cap: "Labels point to the pedals, the chain, and the brakes.",
      lookQ: "how a bike slows down",
      lookA: "h2"
    },
    {
      title: "Tools for Weather",
      h1: "Measuring Rain",
      b1: "A rain gauge is a straight tube that catches and measures rain.",
      bold: "gauge",
      bd: "a tool that measures an amount",
      h2: "Measuring Wind",
      b2: "A wind meter spins faster and faster as the wind blows harder.",
      fig: "A Rain Gauge",
      cap: "Marks on the side show how many inches fell.",
      lookQ: "how wind speed is checked",
      lookA: "h2"
    }
  ];
  function tfPage(t) {
    return '<div style="text-align:left;font-size:13px;line-height:1.45;background:#ffffff;border:2px solid #cfd6e6;border-radius:14px;padding:12px 14px;max-width:430px;margin:0 auto;color:#1b2440">' + '<div style="font-size:19px;font-weight:900;color:#22306b;margin-bottom:6px">'.concat(t.title, "</div>") + '<div style="font-size:14px;font-weight:900;color:#3a5bd9;margin:6px 0 3px">'.concat(t.h1, "</div>") + "<div>".concat(t.b1, ' A <b style="background:#ffe9a8;padding:0 3px;border-radius:4px">').concat(t.bold, "</b> is ").concat(t.bd, ".</div>") + '<div style="font-size:14px;font-weight:900;color:#3a5bd9;margin:9px 0 3px">'.concat(t.h2, "</div>") + "<div>".concat(t.b2, "</div>") + '<div style="border:1.5px dashed #b9c3da;border-radius:10px;padding:8px;margin-top:10px;background:#f5f8ff">' + '<div style="font-weight:900;font-size:12px;color:#40507e">'.concat(t.fig, "</div>") + '<div style="font-size:11px;color:#5a6685;margin-top:3px">'.concat(t.cap, "</div></div></div>");
  }
  function tfShort(title, body) {
    return '<div style="text-align:left;font-size:13.5px;line-height:1.5;background:#ffffff;border:2px solid #cfd6e6;border-radius:14px;padding:12px 14px;max-width:430px;margin:0 auto;color:#1b2440">' + '<div style="font-size:18px;font-weight:900;color:#22306b;margin-bottom:6px">'.concat(title, "</div>") + "<div>".concat(body, "</div></div>");
  }
  const TF_PURPOSE = [
    { t: "Ten Facts About Volcanoes", s: "A volcano forms where hot rock pushes up through a crack in the ground.", a: "To teach real facts" },
    { t: "How Ants Build a Nest", s: "Ants carry one grain of dirt at a time until the tunnel is finished.", a: "To teach real facts" },
    { t: "What Lives in a Pond", s: "Frogs, snails, and water bugs all share the same shallow water.", a: "To teach real facts" },
    { t: "The Day My Hat Ran Away", s: "My hat hopped off my head, skipped down the hill, and waved goodbye.", a: "To make you laugh" },
    { t: "Grandpa and the Talking Toaster", s: "Every morning the toaster told Grandpa a joke, and every morning he groaned.", a: "To make you laugh" },
    { t: "The Cat Who Slept in a Boot", s: "Nobody could find the cat until a very loud snore came from the closet.", a: "To make you laugh" },
    { t: "Our School Needs a Garden", s: "A garden would give every class fresh food and a great place to learn.", a: "To change your mind" },
    { t: "Bring Back Longer Recess", s: "Kids think better after they move, so recess should be twice as long.", a: "To change your mind" },
    { t: "Everyone Should Have a Library Card", s: "A card costs nothing and opens up thousands of books for you.", a: "To change your mind" }
  ];
  const TF_REASONS = [
    { claim: "Our school should plant a garden.", a: "Kids would eat fresh food", w: ["Gardens need lots of water", "The gym floor is being waxed", "Rain fell last Tuesday"] },
    { claim: "Kids should ride bikes to school.", a: "Riding makes you stronger", w: ["Bikes cost money to fix", "Buses have softer seats", "Some streets are very long"] },
    { claim: "Everyone should read before bed.", a: "Reading calms you down", w: ["Books can be heavy to hold", "Some lamps are too bright", "Libraries close at six"] },
    { claim: "Our class should get a pet fish.", a: "A fish teaches care", w: ["Fish tanks can be noisy", "Blue is a nice color", "Water spills sometimes"] },
    { claim: "Recess should be a little longer.", a: "Moving helps kids focus", w: ["The bell is very loud", "Some kids like tag best", "The field was mowed today"] },
    { claim: "People should turn off extra lights.", a: "It saves power and money", w: ["Light bulbs come in packs", "Dark rooms feel cozy", "Switches are easy to reach"] }
  ];
  function genTextFeature(L) {
    const t = pick(TF_PAGES);
    const page = tfPage(t);
    const say = "Here is a page from a book. The title is ".concat(t.title, ". The first heading says, ").concat(t.h1, ". ").concat(t.b1, " A ").concat(t.bold, " is ").concat(t.bd, ". The next heading says, ").concat(t.h2, ". ").concat(t.b2, " There is a picture box called ").concat(t.fig, ". Under it, it says, ").concat(t.cap, " Now here is the question. ");
    const n = rint(1, 14);
    if (n === 1) return q(
      "What does the title of this page tell you?",
      page,
      choicesFrom("What the page is about", ["Who is reading it", "How many pages there are", "Where the book was made"]),
      "The title sits at the very top in the biggest letters. It names the topic of the whole page.",
      say + "What does the title of this page tell you?"
    );
    if (n === 2) return q(
      'What does the heading "'.concat(t.h1, '" tell you?'),
      page,
      choicesFrom("What that part is about", ["Who wrote that part", "How long the part is", "Where to find the index"]),
      "A heading is a small title for one chunk of the page. Read it first to decide if that chunk has what you need.",
      say + "What does the heading, ".concat(t.h1, ", tell you?")
    );
    if (n === 3) return q(
      "What is the small line of words under the picture box for?",
      page,
      choicesFrom("It explains the picture", ["It names who took it", "It gives the page number", "It starts a new chapter"]),
      "That line is a caption. Read the caption whenever a picture leaves you wondering what you are looking at.",
      say + "What is the small line of words under the picture box for?"
    );
    if (n === 4) return q(
      'Why is the word "'.concat(t.bold, '" printed in dark letters?'),
      page,
      choicesFrom("It is an important word", ["It is the last word", "It is hard to spell", "It should be read louder"]),
      "Bold letters mark a word the author wants you to learn. The meaning is usually right beside it.",
      say + "Why is the word ".concat(t.bold, " printed in dark letters?")
    );
    if (n === 5) return q(
      'Using the page, what does "'.concat(t.bold, '" mean?'),
      page,
      choicesFrom(cap(t.bd), ["A kind of weather up high", "A place people go to rest", "A tool used for writing words down"]),
      "When a bold word appears, keep reading the same sentence. Authors almost always explain it right there.",
      say + "Using the page, what does ".concat(t.bold, " mean?")
    );
    if (n === 6) return q(
      "Which part of a book tells you what a hard word means?",
      page,
      choicesFrom("The glossary", ["The title page", "The contents", "The cover"]),
      "A glossary is a word list in the back of a book. Go there when a word stops you, not to the front.",
      say + "Which part of a book tells you what a hard word means?"
    );
    if (n === 7) return q(
      "Which part tells you what page a chapter starts on?",
      page,
      choicesFrom("The contents", ["The glossary", "The last page", "The picture"]),
      "The table of contents is near the front and lists parts in order. Use it to jump straight to what you need.",
      say + "Which part of a book tells you what page a chapter starts on?"
    );
    if (n === 8) return q(
      "Which part lists page numbers for each topic, from A to Z?",
      page,
      choicesFrom("The index", ["The cover", "The story", "The caption"]),
      "An index is an alphabet list in the back. Look up your topic there instead of flipping page by page.",
      say + "Which part of a book lists page numbers for each topic, from A to Z?"
    );
    if (n === 9) return q(
      'The picture box is called "'.concat(t.fig, '". What does a diagram like that show?'),
      page,
      choicesFrom("Where each part is", ["How a story ends", "Why people like it", "When it was made"]),
      "A diagram is a drawing with labels. It answers where and what, not why. Use it to picture the parts.",
      say + "The picture box is called ".concat(t.fig, ". What does a diagram like that show?")
    );
    if (n === 10) return q(
      "What do the labels on a diagram do?",
      page,
      choicesFrom("They name each part", ["They tell a story", "They number the pages", "They rhyme the words"]),
      "Labels are short words with a line pointing at something. Follow the line to see what the word names.",
      say + "What do the labels on a diagram do?"
    );
    if (n === 11) return q(
      "Which part of the page would tell you ".concat(t.lookQ, "?"),
      page,
      choicesFrom(t[t.lookA], [t[t.lookA === "h1" ? "h2" : "h1"], t.fig, "The caption"]),
      "Do not read the whole page. Read only the headings, then dive into the one that matches your question.",
      say + "Which part of the page would tell you ".concat(t.lookQ, "?")
    );
    if (n === 12) {
      const p = pick(TF_PURPOSE);
      return q(
        "Why did the author write this?",
        tfShort(p.t, p.s),
        choicesFrom(p.a, ["To teach real facts", "To make you laugh", "To change your mind", "To give cooking steps"].filter((x) => x !== p.a).slice(0, 3)),
        "Ask what the author wants from you. Facts teach, funny bits entertain, and opinions try to change your mind.",
        "A page says: ".concat(p.t, ". ").concat(p.s, " Now here is the question. Why did the author write this?")
      );
    }
    if (n === 13) {
      const r = pick(TF_REASONS);
      return q(
        'The author says: "'.concat(r.claim, '" Which reason best supports that?'),
        tfShort("The Author Says", r.claim),
        choicesFrom(r.a, r.w),
        "A reason has to answer the word why. Try saying the point, then because, then the choice, and hear if it fits.",
        "The author says, ".concat(r.claim, " Now here is the question. Which reason best supports that?")
      );
    }
    return q(
      "Is this page real facts, or a made-up story?",
      page,
      choicesFrom("Real facts", ["A made-up tale", "A silly poem", "A song to sing"]),
      "Ask if the things on the page could really happen. Headings, labels, and captions are signs of a facts page.",
      say + "Is this page real facts, or a made-up story?"
    );
  }
  const LIT_KEYS = ["char", "set", "prob", "sol", "beg", "mid", "end", "pov", "feel", "evid", "cmp", "pred", "les", "said"];
  const LIT_EX = {
    char: "The main character is the one the story follows from start to finish. Notice whose name comes up the most.",
    set: "Setting means where and when a story happens. Listen for a place word, usually near the beginning.",
    prob: "The problem is the trouble that gets the story going. Listen for something going wrong early on.",
    sol: "The solution is the action that fixes the problem. Find what a character does right after the trouble.",
    beg: "Stories go in order. The beginning is what happens first, before anyone tries to fix anything.",
    mid: "The middle is the trying part. Skip past the very first event, and stop before the very last one.",
    end: "The ending is the last thing that happens. Listen again to the final sentence and say it back.",
    pov: "Listen for the naming words. A story that says I and my is being told by someone who is in it. A story that says he or she is being told by someone standing outside it.",
    feel: "Feelings are usually shown, not stated. Watch what the character does with hands, face, and feet.",
    evid: "Evidence means the exact words from the story. Pick the detail you could point to on the page.",
    cmp: "To compare, find one fact about each person, then say how those two facts are not the same.",
    pred: "A good prediction uses clues already in the story. Ask what the character has been trying to do.",
    les: "The lesson is what the character learns. Compare how things were at the start and at the end.",
    said: "Look at the words right after the quotation. They almost always name the person who spoke."
  };
  function litStem(k, s, d) {
    const who = d.who || s.name;
    if (k === "char") return "Who is this story mostly about?";
    if (k === "set") return "Where does this story take place?";
    if (k === "prob") return "What problem happens in this story?";
    if (k === "sol") return "How does the problem get fixed?";
    if (k === "beg") return "What happens at the beginning of the story?";
    if (k === "mid") return "What happens in the middle of the story?";
    if (k === "end") return "What happens at the end of the story?";
    if (k === "pov") return "Who is telling this story?";
    if (k === "feel") return "How does ".concat(who, " feel in this story?");
    if (k === "evid") return "Which part of the story shows how ".concat(who, " feels?");
    if (k === "cmp") return "How are ".concat(s.name, " and ").concat(s.name2, " different?");
    if (k === "pred") return "What will most likely happen next?";
    if (k === "les") return "What lesson does this story teach?";
    return 'Who said, "'.concat(d.quote, '"?');
  }
  function genLitSkill(L) {
    const s = pick(LIT_PASSAGES[lvOf(LIT_PASSAGES, L)]);
    const keys = LIT_KEYS.filter((k2) => s[k2]);
    const k = pick(keys);
    const d = s[k];
    const stem = litStem(k, s, d);
    return q(
      '<span class="passage">'.concat(s.p, "</span>").concat(stem),
      "",
      choicesFrom(d.a, d.w),
      d.ex || LIT_EX[k],
      "Listen to this story. ".concat(plain(s.p), " Now here is the question. ").concat(plain(stem))
    );
  }
  const SAY_SOUND = {
    b: "buh",
    c: "kuh",
    d: "duh",
    f: "fff",
    g: "guh",
    h: "huh",
    j: "juh",
    k: "kuh",
    l: "lll",
    m: "mmm",
    n: "nnn",
    p: "puh",
    qu: "kwuh",
    r: "rrr",
    s: "sss",
    t: "tuh",
    v: "vvv",
    w: "wuh",
    x: "ks",
    y: "yuh",
    z: "zzz",
    sh: "shhh",
    ch: "chuh",
    th: "thh",
    wh: "wh",
    ng: "ng",
    nk: "nk",
    a: "aaa",
    e: "eh",
    i: "ih",
    o: "ah",
    u: "uh",
    oi: "oy",
    ow: "ow",
    ee: "eee",
    oo: "oo",
    ai: "ay",
    at: "at",
    an: "an",
    ap: "ap",
    ad: "ad",
    ag: "ag",
    et: "et",
    en: "en",
    ed: "ed",
    ig: "ig",
    in: "in",
    ip: "ip",
    it: "it",
    op: "op",
    ot: "ot",
    og: "og",
    ob: "ob",
    ug: "ug",
    un: "un",
    ut: "ut",
    ub: "ub",
    ack: "ack",
    ell: "ell",
    ill: "ill",
    ock: "ock",
    uck: "uck",
    and: "and",
    ing: "ing",
    ank: "ank",
    ump: "ump",
    est: "est",
    ast: "ast",
    ish: "ish",
    ake: "ake",
    ame: "ame",
    ine: "ine",
    ide: "ide",
    ope: "ope",
    ain: "ain",
    eep: "eep",
    oat: "oat"
  };
  const sayS = (p) => SAY_SOUND[p] || p;
  const PA_COUNT = [
    ["cat", 3],
    ["dog", 3],
    ["sun", 3],
    ["map", 3],
    ["bed", 3],
    ["pig", 3],
    ["cup", 3],
    ["leg", 3],
    ["net", 3],
    ["pin", 3],
    ["rug", 3],
    ["van", 3],
    ["wig", 3],
    ["zip", 3],
    ["bug", 3],
    ["hat", 3],
    ["jet", 3],
    ["log", 3],
    ["mop", 3],
    ["nut", 3],
    ["pot", 3],
    ["sit", 3],
    ["top", 3],
    ["web", 3],
    ["fan", 3],
    ["gum", 3],
    ["hen", 3],
    ["lid", 3],
    ["man", 3],
    ["tap", 3],
    ["bus", 3],
    ["dish", 3],
    ["ship", 3],
    ["chin", 3],
    ["thing", 3],
    ["king", 3],
    ["ring", 3],
    ["sing", 3],
    ["long", 3],
    ["fish", 3],
    ["wish", 3],
    ["bath", 3],
    ["path", 3],
    ["rich", 3],
    ["much", 3],
    ["chop", 3],
    ["shop", 3],
    ["when", 3],
    ["tree", 3],
    ["sheep", 3],
    ["train", 4],
    ["box", 4],
    ["fox", 4],
    ["six", 4],
    ["wax", 4],
    ["tax", 4],
    ["duck", 3],
    ["sock", 3],
    ["lamp", 4],
    ["hand", 4],
    ["jump", 4],
    ["milk", 4],
    ["desk", 4],
    ["nest", 4],
    ["stop", 4],
    ["frog", 4],
    ["clap", 4],
    ["sled", 4],
    ["truck", 4],
    ["bank", 4],
    ["pink", 4],
    ["sink", 4],
    ["junk", 4],
    ["tank", 4],
    ["belt", 4],
    ["melt", 4],
    ["gift", 4],
    ["left", 4],
    ["soft", 4],
    ["lift", 4],
    ["mask", 4],
    ["dusk", 4],
    ["silk", 4],
    ["lunch", 4],
    ["bench", 4],
    ["plant", 5],
    ["stamp", 5],
    ["stand", 5]
  ];
  const PA_DELETE = [
    ["stop", "s", "top"],
    ["spot", "s", "pot"],
    ["slip", "s", "lip"],
    ["snail", "s", "nail"],
    ["clap", "c", "lap"],
    ["bring", "b", "ring"],
    ["brush", "b", "rush"],
    ["plate", "p", "late"],
    ["play", "p", "lay"],
    ["train", "t", "rain"],
    ["trip", "t", "rip"],
    ["track", "t", "rack"],
    ["grow", "g", "row"],
    ["flake", "f", "lake"],
    ["spin", "s", "pin"],
    ["sled", "s", "led"],
    ["swing", "s", "wing"],
    ["drip", "d", "rip"],
    ["stick", "s", "tick"],
    ["smile", "s", "mile"],
    ["snap", "s", "nap"],
    ["spill", "s", "pill"],
    ["stall", "s", "tall"],
    ["scar", "s", "car"],
    ["brag", "b", "rag"],
    ["crib", "c", "rib"],
    ["crush", "c", "rush"],
    ["glow", "g", "low"],
    ["blow", "b", "low"],
    ["blend", "b", "lend"],
    ["crate", "c", "rate"],
    ["prank", "p", "rank"],
    ["gray", "g", "ray"],
    ["fright", "f", "right"],
    ["ghost", "g", "host"],
    ["blame", "b", "lame"],
    ["clean", "c", "lean"],
    ["clock", "c", "lock"],
    ["flap", "f", "lap"],
    ["flight", "f", "light"],
    ["scold", "s", "cold"],
    ["spark", "s", "park"]
  ];
  const PA_ONSET = [
    ["c", "at", "cat", ["bat", "can", "mat"]],
    ["h", "at", "hat", ["ham", "bat", "hop"]],
    ["m", "ap", "map", ["man", "cap", "mop"]],
    ["s", "un", "sun", ["sub", "fun", "sit"]],
    ["b", "ed", "bed", ["bet", "red", "bad"]],
    ["p", "ig", "pig", ["pin", "big", "peg"]],
    ["d", "og", "dog", ["dot", "log", "dig"]],
    ["c", "up", "cup", ["cut", "pup", "cap"]],
    ["r", "ug", "rug", ["run", "bug", "rag"]],
    ["n", "et", "net", ["nut", "pet", "nap"]],
    ["f", "an", "fan", ["fat", "man", "fin"]],
    ["j", "et", "jet", ["jam", "pet", "job"]],
    ["l", "ock", "lock", ["lot", "rock", "lick"]],
    ["s", "ack", "sack", ["sad", "back", "sick"]],
    ["b", "ell", "bell", ["bed", "well", "ball"]],
    ["h", "ill", "hill", ["hit", "mill", "hall"]],
    ["t", "ake", "take", ["tape", "bake", "time"]],
    ["g", "ame", "game", ["gate", "name", "gum"]],
    ["s", "ing", "sing", ["sit", "ring", "song"]],
    ["b", "ank", "bank", ["band", "tank", "bunk"]],
    ["j", "ump", "jump", ["just", "bump", "jam"]],
    ["n", "est", "nest", ["neck", "best", "nose"]],
    ["f", "ish", "fish", ["fin", "dish", "fun"]],
    ["r", "ain", "rain", ["ran", "pain", "robe"]],
    ["sh", "eep", "sheep", ["shed", "jeep", "ship"]],
    ["g", "oat", "goat", ["got", "coat", "gate"]]
  ];
  const PA_BLEND = [
    ["cat", ["c", "a", "t"], ["cap", "cot", "can"]],
    ["dog", ["d", "o", "g"], ["dot", "dig", "log"]],
    ["sun", ["s", "u", "n"], ["sit", "sub", "fun"]],
    ["bed", ["b", "e", "d"], ["bad", "bet", "red"]],
    ["pig", ["p", "i", "g"], ["peg", "pin", "big"]],
    ["mop", ["m", "o", "p"], ["map", "mob", "top"]],
    ["cup", ["c", "u", "p"], ["cap", "cut", "pup"]],
    ["leg", ["l", "e", "g"], ["log", "led", "beg"]],
    ["hat", ["h", "a", "t"], ["hot", "ham", "bat"]],
    ["net", ["n", "e", "t"], ["nut", "neck", "pet"]],
    ["fan", ["f", "a", "n"], ["fun", "fat", "man"]],
    ["rug", ["r", "u", "g"], ["rag", "run", "bug"]],
    ["jet", ["j", "e", "t"], ["jam", "job", "pet"]],
    ["van", ["v", "a", "n"], ["vet", "fan", "man"]],
    ["ship", ["sh", "i", "p"], ["shop", "shed", "chip"]],
    ["chin", ["ch", "i", "n"], ["chop", "chick", "shin"]],
    ["thing", ["th", "i", "ng"], ["thin", "think", "ring"]],
    ["fish", ["f", "i", "sh"], ["fin", "wish", "fresh"]],
    ["stop", ["s", "t", "o", "p"], ["step", "shop", "spot"]],
    ["hand", ["h", "a", "n", "d"], ["hang", "band", "held"]],
    ["jump", ["j", "u", "m", "p"], ["jam", "bump", "lump"]],
    ["milk", ["m", "i", "l", "k"], ["mask", "silk", "melt"]],
    ["nest", ["n", "e", "s", "t"], ["best", "next", "nose"]],
    ["desk", ["d", "e", "s", "k"], ["dusk", "disk", "mask"]]
  ].map((r) => [r[0], r[1], r[2].filter((w) => w !== r[0])]);
  const PA_FINAL = [
    ["bus", "s", ["glass", "grass", "class"], ["bug", "bun", "bat"]],
    ["cat", "t", ["hat", "boat", "light"], ["cab", "can", "cap"]],
    ["dog", "g", ["bag", "pig", "frog"], ["dot", "dip", "den"]],
    ["pin", "n", ["sun", "man", "rain"], ["pit", "pig", "pop"]],
    ["map", "p", ["cup", "top", "sheep"], ["mat", "mad", "man"]],
    ["book", "k", ["duck", "rock", "lake"], ["boot", "ball", "bone"]],
    ["leaf", "f", ["roof", "cliff", "laugh"], ["leap", "lead", "lean"]],
    ["bell", "l", ["tail", "pool", "mail"], ["bed", "beg", "bet"]],
    ["dish", "sh", ["fish", "brush", "wash"], ["ditch", "dig", "dim"]],
    ["much", "ch", ["beach", "watch", "lunch"], ["mud", "mug", "mop"]],
    ["ring", "ng", ["song", "wing", "strong"], ["rip", "rib", "rid"]],
    ["nose", "z", ["rose", "buzz", "cheese"], ["note", "nope", "nod"]]
  ];
  const PA_CAT = [
    ["s", ["sun", "sock", "sand", "seven"], ["moon", "ball", "table", "dog"]],
    ["b", ["ball", "bike", "bed", "bag"], ["sun", "cat", "fish", "rope"]],
    ["m", ["moon", "map", "milk", "mouse"], ["nose", "ball", "tree", "duck"]],
    ["t", ["top", "table", "ten", "tiger"], ["dog", "sun", "apple", "rope"]],
    ["f", ["fish", "fan", "four", "farm"], ["van", "sun", "bike", "moon"]],
    ["p", ["pig", "pen", "pot", "park"], ["bat", "sun", "moon", "cake"]],
    ["d", ["dog", "desk", "duck", "doll"], ["ten", "bag", "fish", "moon"]],
    ["r", ["rope", "red", "rain", "rock"], ["lamp", "sun", "bike", "cat"]],
    ["l", ["lamp", "leg", "lion", "lake"], ["rope", "sun", "duck", "ten"]],
    ["c", ["cat", "cup", "cold", "corn"], ["gate", "sun", "ball", "fish"]],
    ["h", ["hat", "hand", "horse", "hill"], ["fan", "sun", "duck", "moon"]],
    ["g", ["goat", "gum", "game", "gate"], ["cat", "sun", "duck", "rope"]],
    ["sh", ["ship", "shell", "shop", "shark"], ["chip", "sun", "duck", "moon"]],
    ["ch", ["chin", "chair", "cheese", "chop"], ["ship", "sun", "duck", "moon"]]
  ];
  const PA_MEDIAL = [
    ["short a", ["cat", "bag", "map", "hand"], ["cake", "game", "rain", "tape"]],
    ["long a", ["cake", "game", "rain", "tape"], ["cat", "bag", "map", "hand"]],
    ["short e", ["bed", "net", "ten", "pen"], ["tree", "sheep", "feet", "leaf"]],
    ["long e", ["tree", "sheep", "feet", "leaf"], ["bed", "net", "ten", "pen"]],
    ["short i", ["pig", "fish", "win", "lip"], ["bike", "kite", "five", "ride"]],
    ["long i", ["bike", "kite", "five", "ride"], ["pig", "fish", "win", "lip"]],
    ["short o", ["dog", "pot", "sock", "box"], ["boat", "rope", "bone", "coat"]],
    ["long o", ["boat", "rope", "bone", "coat"], ["dog", "pot", "sock", "box"]],
    ["short u", ["bug", "cup", "sun", "duck"], ["mule", "cube", "tube", "flute"]],
    ["long u", ["mule", "cube", "tube", "flute"], ["bug", "cup", "sun", "duck"]]
  ];
  const PA_SUBST = [
    ["cat", "h", "hat", ["cap", "bat", "hut"]],
    ["sun", "f", "fun", ["sit", "bun", "fan"]],
    ["man", "p", "pan", ["map", "can", "pin"]],
    ["big", "p", "pig", ["bag", "dig", "peg"]],
    ["dog", "l", "log", ["dig", "fog", "lag"]],
    ["top", "m", "mop", ["tap", "hop", "map"]],
    ["ten", "h", "hen", ["tan", "pen", "hat"]],
    ["rug", "b", "bug", ["rag", "hug", "bag"]],
    ["sock", "r", "rock", ["sick", "lock", "rack"]],
    ["bell", "w", "well", ["ball", "tell", "wall"]],
    ["ring", "k", "king", ["rang", "sing", "kick"]],
    ["band", "h", "hand", ["bend", "land", "hint"]],
    ["cake", "l", "lake", ["cook", "bake", "like"]],
    ["rain", "p", "pain", ["ran", "main", "pin"]],
    ["ship", "ch", "chip", ["shop", "chop", "shed"]],
    ["nest", "b", "best", ["next", "rest", "bust"]]
  ];
  function genSegment(L) {
    const t = rint(1, 8);
    if (t === 1) {
      const pool = PA_COUNT.filter((w3) => L === 1 ? w3[1] <= 3 : L === 2 ? w3[1] <= 4 : true);
      const [w2, n] = pick(pool.length ? pool : PA_COUNT);
      return q(
        "How many sounds do you hear in <b>".concat(w2, "</b>?"),
        "",
        numChoices(n, [n - 1, n + 1, n + 2], 1, 6),
        "Stretch the word out slowly and tap one finger for each sound. Letters and sounds are not always the same number.",
        "How many sounds do you hear in the word ".concat(w2, "? Say it slowly and count the sounds.")
      );
    }
    if (t === 2) {
      const [w2, drop, res2] = pick(PA_DELETE);
      const wr2 = shuffle([...new Set(PA_DELETE.filter((r) => r[2] !== res2 && r[2].length <= res2.length + 1).map((r) => r[2]))]).slice(0, 3);
      const Q2 = q(
        "Say <b>".concat(w2, "</b>. Now say it without the /").concat(drop, "/ sound."),
        "",
        choicesFrom(res2, wr2),
        "Say the whole word, then say it again and leave that one sound out. What is left over is the answer.",
        "Say ".concat(w2, ". Now say ").concat(w2, " again, but leave out the ").concat(sayS(drop), " sound. What word is left?")
      );
      Q2.nosay = true;
      return Q2;
    }
    if (t === 3) {
      const [on, rime, w2, wr2] = pick(PA_ONSET);
      const Q2 = q(
        "Put the parts together: /".concat(on, "/ ... /").concat(rime, "/. What word is that?"),
        "",
        choicesFrom(w2, wr2),
        "Hold the first sound, then slide it into the rest of the word without stopping in between.",
        "Put these parts together. ".concat(sayS(on), " ... ").concat(sayS(rime), ". What word is that?")
      );
      Q2.nosay = true;
      return Q2;
    }
    if (t === 4) {
      const [w2, ph, wr2] = pick(PA_BLEND.filter((r) => L === 1 ? r[1].length === 3 : true));
      const Q2 = q(
        "Listen to the sounds. What word do they make?",
        "",
        choicesFrom(w2, wr2),
        "Say each sound with no pause between them and let them run together into one word.",
        "Listen. ".concat(ph.map(sayS).join(" ... "), ". What word do those sounds make?")
      );
      Q2.nosay = true;
      return Q2;
    }
    if (t === 5) {
      const [base, snd, same, diff] = pick(PA_FINAL);
      const good = pick(same);
      return q(
        "Which word ends with the same sound as <b>".concat(base, "</b>?"),
        "",
        choicesFrom(good, shuffle(diff).slice(0, 3)),
        "Say each choice and listen only to the very last sound. The spelling can look different and still sound the same.",
        "Which word ends with the same sound as ".concat(base, "?")
      );
    }
    if (t === 6) {
      const [snd, same, diff] = pick(PA_CAT);
      const odd = pick(diff);
      return q(
        "Which one does NOT start with the /".concat(snd, "/ sound?"),
        "",
        choicesFrom(odd, shuffle(same).slice(0, 3)),
        "Say each word out loud and stop after the very first sound. Three will match and one will not.",
        "Which one does not start with the ".concat(sayS(snd), " sound?")
      );
    }
    if (t === 7) {
      const [lbl, same, diff] = pick(PA_MEDIAL);
      const good = pick(same);
      return q(
        "Which word has the ".concat(lbl, " sound in the middle?"),
        "",
        choicesFrom(good, shuffle(diff).slice(0, 3)),
        "A long vowel says its own letter name. A short vowel does not. Say the word and listen to the middle.",
        "Which word has the ".concat(lbl, " sound in the middle?")
      );
    }
    const [w, ns, res, wr] = pick(PA_SUBST);
    const Q = q(
      "Say <b>".concat(w, "</b>. Change the first sound to /").concat(ns, "/. What is the new word?"),
      "",
      choicesFrom(res, wr),
      "Keep everything after the first sound exactly the same and only swap the beginning.",
      "Say ".concat(w, ". Now change the first sound to ").concat(sayS(ns), ". What is the new word?")
    );
    Q.nosay = true;
    return Q;
  }
  const ALPHA = [
    ["a", ["apple", "ant", "alligator", "astronaut"], ["e", "i", "o", "u"]],
    ["b", ["ball", "bear", "bike", "banana", "bug"], ["d", "p", "q", "v"]],
    ["c", ["cat", "cow", "cup", "candle", "car"], ["s", "g", "o", "e"]],
    ["d", ["dog", "duck", "desk", "dinosaur", "doll"], ["b", "p", "q", "t"]],
    ["e", ["elephant", "egg", "elbow", "engine"], ["a", "i", "o", "u"]],
    ["f", ["fish", "fan", "frog", "farm", "four"], ["v", "t", "l", "e"]],
    ["g", ["goat", "gate", "gum", "garden", "guitar"], ["j", "q", "c", "p"]],
    ["h", ["hat", "horse", "house", "hand", "hill"], ["n", "b", "k", "r"]],
    ["i", ["igloo", "insect", "ink", "inch"], ["a", "e", "o", "u"]],
    ["j", ["jet", "jam", "jump", "jacket", "jar"], ["g", "i", "l", "y"]],
    ["k", ["kite", "king", "key", "kangaroo", "kitten"], ["c", "h", "x", "r"]],
    ["l", ["lion", "lamp", "leaf", "ladder", "log"], ["i", "j", "t", "r"]],
    ["m", ["moon", "map", "mouse", "milk", "monkey"], ["n", "w", "h", "u"]],
    ["n", ["nest", "nose", "net", "nurse", "night"], ["m", "u", "w", "h"]],
    ["o", ["octopus", "otter", "ostrich", "olive"], ["a", "e", "i", "u"]],
    ["p", ["pig", "pen", "pizza", "pumpkin", "panda"], ["b", "q", "d", "g"]],
    ["q", ["queen", "quilt", "question", "quarter"], ["p", "g", "b", "o"]],
    ["r", ["rabbit", "rope", "rain", "robot", "ring"], ["n", "h", "w", "k"]],
    ["s", ["sun", "sock", "snake", "saddle", "soup"], ["c", "z", "x", "f"]],
    ["t", ["tiger", "table", "ten", "turtle", "tree"], ["f", "l", "i", "d"]],
    ["u", ["umbrella", "under", "uncle", "up"], ["a", "e", "i", "o"]],
    ["v", ["violin", "van", "vest", "vase", "vine"], ["w", "u", "y", "f"]],
    ["w", ["wagon", "window", "watch", "wolf", "web"], ["m", "v", "u", "y"]],
    ["x", ["x-ray"], ["k", "s", "z", "y"]],
    ["y", ["yarn", "yellow", "yo-yo", "yak"], ["v", "w", "j", "u"]],
    ["z", ["zebra", "zoo", "zipper", "zero"], ["s", "x", "c", "n"]]
  ];
  const CASE_PAIRS = [
    ["A", "a", ["e", "o", "c"]],
    ["B", "b", ["d", "p", "q"]],
    ["C", "c", ["e", "o", "s"]],
    ["D", "d", ["b", "p", "q"]],
    ["E", "e", ["a", "c", "o"]],
    ["F", "f", ["t", "l", "j"]],
    ["G", "g", ["q", "p", "j"]],
    ["H", "h", ["n", "b", "k"]],
    ["I", "i", ["j", "l", "t"]],
    ["J", "j", ["i", "g", "y"]],
    ["K", "k", ["h", "x", "r"]],
    ["L", "l", ["i", "j", "t"]],
    ["M", "m", ["n", "w", "u"]],
    ["N", "n", ["m", "u", "w"]],
    ["O", "o", ["a", "c", "e"]],
    ["P", "p", ["q", "b", "d"]],
    ["Q", "q", ["p", "g", "b"]],
    ["R", "r", ["n", "h", "k"]],
    ["S", "s", ["z", "c", "x"]],
    ["T", "t", ["f", "l", "i"]],
    ["U", "u", ["n", "v", "w"]],
    ["V", "v", ["w", "u", "y"]],
    ["W", "w", ["m", "v", "u"]],
    ["X", "x", ["k", "y", "z"]],
    ["Y", "y", ["v", "w", "j"]],
    ["Z", "z", ["s", "x", "n"]]
  ];
  const SAY_LETTER = {
    a: "ay",
    b: "bee",
    c: "see",
    d: "dee",
    e: "ee",
    f: "eff",
    g: "jee",
    h: "aitch",
    i: "eye",
    j: "jay",
    k: "kay",
    l: "ell",
    m: "em",
    n: "en",
    o: "oh",
    p: "pee",
    q: "cue",
    r: "ar",
    s: "ess",
    t: "tee",
    u: "you",
    v: "vee",
    w: "double you",
    x: "ex",
    y: "why",
    z: "zee"
  };
  const sayL = (c) => SAY_LETTER[String(c).toLowerCase()] || c;
  const ABC = "abcdefghijklmnopqrstuvwxyz".split("");
  function genLetters(L) {
    const t = rint(1, 6);
    if (t === 1) {
      const [ltr, words, wr2] = pick(ALPHA);
      const w = pick(words);
      return q(
        "What letter does <b>".concat(w, "</b> start with?"),
        "",
        choicesFrom(ltr, shuffle(wr2).slice(0, 3)),
        "Say the word out loud and stop right after the first sound, then find the letter that makes that sound.",
        "What letter does ".concat(w, " start with?")
      );
    }
    if (t === 2) {
      const [up, low, wr2] = pick(CASE_PAIRS);
      return q(
        "Which one is the lowercase letter ".concat(up, "?"),
        '<span style="font-size:52px;font-weight:800">'.concat(up, "</span>"),
        choicesFrom(low, wr2),
        "Big letters and small letters are partners. Some small letters look like each other, so check which way the tall line and the round part face.",
        "Find the small letter that matches the big letter ".concat(sayL(up), ".")
      );
    }
    if (t === 3) {
      const [up, low, wr2] = pick(CASE_PAIRS);
      const upWrongs = wr2.map((x) => x.toUpperCase());
      return q(
        "Which one is the uppercase letter ".concat(low, "?"),
        '<span style="font-size:52px;font-weight:800">'.concat(low, "</span>"),
        choicesFrom(up, upWrongs),
        "Some pairs look the same big and small, and some look very different. Picture the big letter at the start of a name.",
        "Find the big letter that matches the small letter ".concat(sayL(low), ".")
      );
    }
    if (t === 4) {
      const [ltr, words] = pick(ALPHA);
      const good2 = pick(words);
      const others = shuffle(ALPHA.filter((r) => r[0] !== ltr)).slice(0, 3).map((r) => pick(r[1]));
      if ((/* @__PURE__ */ new Set([good2, ...others])).size < 4) return genLetters(L);
      return q(
        "Which word begins with the letter <b>".concat(ltr, "</b>?"),
        "",
        choicesFrom(good2, others),
        "Try the letter sound at the front of each word and listen for the one that fits.",
        "Which word begins with the letter ".concat(sayL(ltr), "?")
      );
    }
    if (t === 5) {
      const i = rint(0, 23);
      const a = ABC[i], b = ABC[i + 1], ans = ABC[i + 2];
      const wr2 = shuffle(ABC.filter((x) => x !== ans && x !== a && x !== b)).slice(0, 3);
      return q(
        "Say the alphabet. What letter comes after <b>".concat(a, ", ").concat(b, "</b>?"),
        "",
        choicesFrom(ans, wr2),
        "Sing the alphabet song in your head from the beginning and stop right after the letters you were given.",
        "Say the alphabet. What letter comes after ".concat(String(a).toUpperCase(), ", ").concat(String(b).toUpperCase(), "?")
      );
    }
    const vowels = ["a", "e", "i", "o", "u"];
    const consonants = ABC.filter((x) => vowels.indexOf(x) < 0 && x !== "y");
    if (rint(0, 1)) {
      const good2 = pick(vowels);
      const wr2 = shuffle(consonants).slice(0, 3);
      return q(
        "Which one of these is a vowel?",
        "",
        choicesFrom(good2, wr2),
        "There are only five vowels: a, e, i, o, and u. Every other letter is a consonant.",
        "Which one of these letters is a vowel?"
      );
    }
    const good = pick(consonants);
    const wr = shuffle(vowels).slice(0, 3);
    return q(
      "Which one of these is a consonant?",
      "",
      choicesFrom(good, wr),
      "There are only five vowels: a, e, i, o, and u. Any letter that is not one of those five is a consonant.",
      "Which one of these letters is a consonant?"
    );
  }
  const FINAL_FAM = [
    ["ck", "k", ["back", "pack", "sick", "lock", "duck", "rock", "kick", "truck", "black", "clock"]],
    ["ng", "ng", ["ring", "king", "song", "wing", "long", "sing", "bang", "hang", "strong", "swing"]],
    ["nk", "nk", ["bank", "pink", "sink", "junk", "tank", "wink", "think", "drink", "trunk", "skunk"]],
    ["mp", "mp", ["jump", "lamp", "camp", "stamp", "bump", "ramp", "limp", "damp", "stomp", "shrimp"]],
    ["st", "st", ["nest", "best", "fast", "last", "must", "rest", "cost", "list", "toast", "west"]],
    ["nd", "nd", ["hand", "sand", "band", "bend", "find", "pond", "wind", "land", "send", "round"]],
    ["nt", "nt", ["tent", "went", "hunt", "plant", "paint", "print", "hint", "mint", "want", "ant"]],
    ["ft", "ft", ["gift", "left", "soft", "lift", "raft", "draft", "swift", "craft"]],
    ["lt", "lt", ["belt", "melt", "felt", "salt", "quilt", "built", "tilt"]],
    ["sk", "sk", ["mask", "desk", "dusk", "tusk", "risk", "task", "whisk"]],
    ["lk", "lk", ["milk", "silk", "elk", "sulk"]],
    ["sh", "sh", ["fish", "wish", "dish", "push", "brush", "wash", "crash", "trash", "fresh", "flash"]],
    ["ch", "ch", ["much", "rich", "beach", "lunch", "bench", "teach", "peach", "reach", "branch", "coach"]],
    ["th", "th", ["bath", "path", "math", "with", "tooth", "mouth", "teeth", "cloth", "both", "moth"]]
  ];
  const famWords = (code) => (FINAL_FAM.find((f) => f[0] === code) || [, , []])[2];
  const otherFamWords = (code) => {
    const out = [];
    FINAL_FAM.forEach((f) => {
      if (f[0] !== code) out.push(...f[2]);
    });
    return out;
  };
  const MIN_PAIRS = [
    ["nk", "ng", "bank", ["bang", "ring", "king"]],
    ["ng", "nk", "sing", ["sink", "pink", "junk"]],
    ["nd", "nt", "hand", ["hunt", "tent", "went"]],
    ["nt", "nd", "tent", ["bend", "sand", "pond"]],
    ["st", "sk", "best", ["mask", "desk", "risk"]],
    ["sk", "st", "task", ["fast", "nest", "last"]],
    ["mp", "nd", "lamp", ["band", "send", "find"]],
    ["ft", "lt", "gift", ["belt", "melt", "salt"]],
    ["lt", "ft", "quilt", ["soft", "raft", "left"]],
    ["ck", "nk", "duck", ["wink", "tank", "pink"]],
    ["sh", "ch", "fish", ["much", "rich", "teach"]],
    ["ch", "sh", "lunch", ["wash", "push", "brush"]],
    ["th", "sh", "math", ["wish", "crash", "fresh"]],
    ["ng", "nd", "song", ["land", "wind", "bend"]]
  ];
  const OI_WORDS = ["coin", "join", "point", "boil", "soil", "oil", "coil", "spoil", "noise", "voice", "boy", "toy", "joy", "enjoy", "royal", "soy"];
  const OW_COW = ["out", "loud", "cloud", "house", "mouse", "round", "found", "ground", "shout", "south", "cow", "how", "now", "down", "town", "owl", "brown", "crown", "clown", "flower"];
  const OW_SNOW = ["snow", "slow", "grow", "show", "low", "blow", "throw", "know", "window", "yellow", "arrow", "pillow", "elbow", "rainbow"];
  const NO_DIPH = ["cat", "desk", "ring", "milk", "plant", "fish", "bath", "truck", "stamp", "best", "tooth", "green", "sleep", "train", "chair", "frog", "clock", "bench"];
  function genFinalPatterns(L) {
    const t = rint(1, 6);
    if (t === 1) {
      const fam2 = pick(L === 1 ? FINAL_FAM.slice(0, 6) : FINAL_FAM);
      const good2 = pick(fam2[2]);
      const wr = shuffle(otherFamWords(fam2[0])).slice(0, 3);
      return q(
        "Which word ends with <b>".concat(fam2[0], "</b>?"),
        "",
        choicesFrom(good2, wr),
        "Look at the last two letters of each word, then say the word and check that your mouth makes that ending.",
        "Which word ends with the letters ".concat(fam2[0].split("").join(" "), "?")
      );
    }
    if (t === 2) {
      const fam2 = pick(FINAL_FAM);
      const odd = pick(otherFamWords(fam2[0]));
      const wr = shuffle(fam2[2]).slice(0, 3);
      return q(
        "Three of these end with <b>".concat(fam2[0], "</b>. Which one does NOT?"),
        "",
        choicesFrom(odd, wr),
        "Cover everything except the last two letters of each word. Three will match and the odd one will stand out.",
        "Three of these words end with the letters ".concat(fam2[0].split("").join(" "), ". Which one does not?")
      );
    }
    if (t === 3) {
      const [tgt, vs, good2, wr] = pick(MIN_PAIRS);
      return q(
        "Which word ends with <b>".concat(tgt, "</b> and not <b>").concat(vs, "</b>?"),
        "",
        choicesFrom(good2, wr),
        "The endings ".concat(tgt, " and ").concat(vs, " feel almost the same in your mouth. Say the word slowly and hold the very last sound."),
        "Which word ends with the letters ".concat(tgt.split("").join(" "), ", and not ").concat(vs.split("").join(" "), "?")
      );
    }
    if (t === 4) {
      const good2 = pick(OI_WORDS);
      const wr = shuffle([...OW_COW, ...OW_SNOW, ...NO_DIPH]).slice(0, 3);
      return q(
        "Which word has the /oi/ sound?",
        "",
        choicesFrom(good2, wr),
        "The /oi/ sound is spelled oi in the middle of a word and oy at the end. Say each word and listen for that sound.",
        "Which word has the oy sound, like the sound in the middle of the word coin?"
      );
    }
    if (t === 5) {
      if (rint(0, 1)) {
        const good3 = pick(OW_COW);
        const wr2 = shuffle(OW_SNOW).slice(0, 3);
        return q(
          "In which word does the vowel sound the same as in <b>cow</b>?",
          "",
          choicesFrom(good3, wr2),
          "The letters ow have two jobs. Try the word both ways and keep the one that sounds like a real word you know.",
          "In which word does the vowel sound the same as the vowel in cow?"
        );
      }
      const good2 = pick(OW_SNOW);
      const wr = shuffle(OW_COW.filter((w) => w.indexOf("ow") >= 0)).slice(0, 3);
      return q(
        "In which word does the vowel sound the same as in <b>snow</b>?",
        "",
        choicesFrom(good2, wr),
        "The letters ow can say the long o name or the sound in cow. Flip between the two and pick the one that makes a word you have heard.",
        "In which word does the vowel sound the same as the vowel in snow?"
      );
    }
    const [lbl, bank, other] = pick([
      ["oi or oy", OI_WORDS, [...OW_COW, ...NO_DIPH]],
      ["ou or ow like in cow", OW_COW, [...OI_WORDS, ...NO_DIPH]],
      ["ow like in snow", OW_SNOW, [...OI_WORDS, ...NO_DIPH]]
    ]);
    const good = pick(bank);
    return q(
      "Which word has the vowel sound spelled <b>".concat(lbl, "</b>?"),
      "",
      choicesFrom(good, shuffle(other).slice(0, 3)),
      "Two letters can team up to make one vowel sound. Find the pair of vowels in each word before you decide.",
      "Which word has the vowel sound spelled ".concat(lbl, "?")
    );
  }
  const SYL2 = [
    ["napkin", "nap-kin", "vccv"],
    ["basket", "bas-ket", "vccv"],
    ["rabbit", "rab-bit", "vccv"],
    ["muffin", "muf-fin", "vccv"],
    ["sunset", "sun-set", "vccv"],
    ["picnic", "pic-nic", "vccv"],
    ["magnet", "mag-net", "vccv"],
    ["puppet", "pup-pet", "vccv"],
    ["kitten", "kit-ten", "vccv"],
    ["button", "but-ton", "vccv"],
    ["helmet", "hel-met", "vccv"],
    ["tennis", "ten-nis", "vccv"],
    ["insect", "in-sect", "vccv"],
    ["pencil", "pen-cil", "vccv"],
    ["winter", "win-ter", "vccv"],
    ["summer", "sum-mer", "vccv"],
    ["dentist", "den-tist", "vccv"],
    ["contest", "con-test", "vccv"],
    ["problem", "prob-lem", "vccv"],
    ["sandwich", "sand-wich", "vccv"],
    ["blanket", "blan-ket", "vccv"],
    ["chimney", "chim-ney", "vccv"],
    ["zigzag", "zig-zag", "vccv"],
    ["catnip", "cat-nip", "vccv"],
    ["hotdog", "hot-dog", "vccv"],
    ["sunfish", "sun-fish", "vccv"],
    ["cactus", "cac-tus", "vccv"],
    ["walnut", "wal-nut", "vccv"],
    ["velvet", "vel-vet", "vccv"],
    ["plastic", "plas-tic", "vccv"],
    ["robin", "rob-in", "vcv_closed"],
    ["lemon", "lem-on", "vcv_closed"],
    ["camel", "cam-el", "vcv_closed"],
    ["wagon", "wag-on", "vcv_closed"],
    ["cabin", "cab-in", "vcv_closed"],
    ["melon", "mel-on", "vcv_closed"],
    ["tiger", "ti-ger", "vcv_open"],
    ["paper", "pa-per", "vcv_open"],
    ["baby", "ba-by", "vcv_open"],
    ["robot", "ro-bot", "vcv_open"],
    ["tulip", "tu-lip", "vcv_open"],
    ["music", "mu-sic", "vcv_open"],
    ["pilot", "pi-lot", "vcv_open"],
    ["bacon", "ba-con", "vcv_open"],
    ["open", "o-pen", "vcv_open"],
    ["table", "ta-ble", "cle"],
    ["apple", "ap-ple", "cle"],
    ["little", "lit-tle", "cle"],
    ["candle", "can-dle", "cle"],
    ["bubble", "bub-ble", "cle"],
    ["purple", "pur-ple", "cle"],
    ["turtle", "tur-tle", "cle"],
    ["puzzle", "puz-zle", "cle"],
    ["bottle", "bot-tle", "cle"],
    ["jungle", "jun-gle", "cle"],
    ["noodle", "noo-dle", "cle"],
    ["pickle", "pick-le", "cle"]
  ];
  const SYL3S = [
    ["banana", "ba-nan-a"],
    ["elephant", "el-e-phant"],
    ["computer", "com-pu-ter"],
    ["dinosaur", "di-no-saur"],
    ["umbrella", "um-brel-la"],
    ["butterfly", "but-ter-fly"],
    ["tomato", "to-ma-to"],
    ["hospital", "hos-pi-tal"],
    ["wonderful", "won-der-ful"],
    ["crocodile", "croc-o-dile"],
    ["September", "Sep-tem-ber"],
    ["beautiful", "beau-ti-ful"]
  ];
  const SYL1 = ["dog", "cat", "truck", "string", "bench", "ship", "plant", "desk", "friend", "bright", "school", "clock", "swing", "grass", "tooth"];
  const SYL3 = ["banana", "elephant", "computer", "dinosaur", "umbrella", "butterfly", "tomato", "hospital", "wonderful", "crocodile", "september", "beautiful"];
  function badSplits(w, good) {
    const hasV = (x) => /[aeiouy]/.test(x);
    const strong = [], weak = [];
    for (let i = 1; i < w.length; i++) {
      const a = w.slice(0, i), b = w.slice(i), cand = a + "-" + b;
      if (cand === good) continue;
      if (hasV(a) && hasV(b)) strong.push(cand);
      else weak.push(cand);
    }
    const out = shuffle(strong);
    if (out.length < 3) out.push(...shuffle(weak).slice(0, 3 - out.length));
    return out.slice(0, 3);
  }
  function genSyllable(L) {
    const t = rint(1, 6);
    if (t === 1) {
      const [w2, good2, ty] = pick(SYL2);
      const wr = badSplits(w2, good2);
      if (wr.length < 3) return genSyllable(L);
      const why = {
        vccv: "Find the vowels first. Two consonants stand between them here, so the break goes right between those two consonants.",
        vcv_closed: "Find the vowels first. Only one consonant stands between them, and the first vowel says its short sound, so that consonant stays with the first part.",
        vcv_open: "Find the vowels first. Only one consonant stands between them, and the first vowel says its own name, so that consonant goes with the second part.",
        cle: "A word that ends in a consonant plus l e keeps those last three letters together as the second part."
      }[ty] || "Find the vowels first. Each syllable needs one vowel sound, so the break goes between them.";
      return q(
        "How do you split <b>".concat(w2, "</b> into two syllables?"),
        "",
        choicesFrom(good2, wr),
        why,
        "How do you split the word ".concat(w2, " into two syllables?")
      );
    }
    if (t === 2) {
      const good2 = pick(SYL2)[0];
      const wr = shuffle([...shuffle(SYL1).slice(0, 2), ...shuffle(SYL3).slice(0, 1)]);
      return q(
        "Which word has exactly two syllables?",
        "",
        choicesFrom(good2, wr),
        "Put your hand under your chin and say each word. Your chin drops once for every syllable.",
        "Which word has exactly two syllables?"
      );
    }
    if (t === 3) {
      const [w2, n2] = pick([[pick(SYL1), 1], [pick(SYL2)[0], 2], [pick(SYL3), 3]]);
      return q(
        "How many syllables are in <b>".concat(w2, "</b>?"),
        "",
        numChoices(n2, [n2 - 1, n2 + 1, n2 + 2], 1, 5),
        "Clap once for every vowel sound you hear. A long word can still have just a few beats.",
        "How many syllables are in the word ".concat(w2, "?")
      );
    }
    if (t === 4) {
      const openW = SYL2.filter((r) => r[2] === "vcv_open");
      const closedW = SYL2.filter((r) => r[2] === "vccv" || r[2] === "vcv_closed");
      if (rint(0, 1)) {
        const good3 = pick(openW)[0];
        const wr2 = shuffle(closedW).slice(0, 3).map((r) => r[0]);
        return q(
          "In which word does the FIRST syllable end with a vowel?",
          "",
          choicesFrom(good3, wr2),
          "A syllable that ends in a vowel is open, and that vowel usually says its own name. A syllable that ends in a consonant is closed and the vowel is short.",
          "In which word does the first syllable end with a vowel sound?"
        );
      }
      const good2 = pick(closedW)[0];
      const wr = shuffle(openW).slice(0, 3).map((r) => r[0]);
      return q(
        "In which word does the FIRST syllable end with a consonant?",
        "",
        choicesFrom(good2, wr),
        "A closed syllable ends in a consonant and keeps the vowel short. An open syllable ends in a vowel and the vowel says its name.",
        "In which word does the first syllable end with a consonant sound?"
      );
    }
    if (t === 5) {
      const good2 = pick(SYL2.filter((r) => r[2] === "cle"))[0];
      const wr = shuffle(SYL2.filter((r) => r[2] !== "cle")).slice(0, 3).map((r) => r[0]);
      return q(
        "Which word ends with a quiet <b>-le</b> syllable?",
        "",
        choicesFrom(good2, wr),
        "When a word ends in le, the consonant right before it comes along to make the last syllable, like in ta-ble.",
        "Which word ends with a quiet le syllable?"
      );
    }
    const [w, good] = pick(rint(0, 1) ? SYL2 : SYL3S);
    const parts = good.split("-");
    const n = parts.length;
    return q(
      "<b>".concat(w, "</b> splits into ").concat(good, ". How many vowel sounds does it have?"),
      "",
      numChoices(n, [n + 1, n + 2, n - 1], 1, 5),
      "Every syllable has exactly one vowel sound, so the number of syllables and the number of vowel sounds always match.",
      "The word ".concat(w, " splits into ").concat(parts.join(", "), ". How many vowel sounds does it have?")
    );
  }
  const SPELL = [
    /* tier 1: short vowel, closed syllable, high frequency */
    ["cat", ["kat", "catt", "cet"], 1],
    ["dog", ["dawg", "dogg", "dogk"], 1],
    ["sun", ["sunn", "sen", "soun"], 1],
    ["fish", ["fis", "fich", "fesh"], 1],
    ["ship", ["shep", "shipp", "shipe"], 1],
    ["duck", ["duk", "dack", "dukk"], 1],
    ["back", ["bak", "bakk", "bahk"], 1],
    ["jump", ["jum", "jumpp", "jomp"], 1],
    ["hand", ["hant", "hend", "hnad"], 1],
    ["milk", ["melk", "milck", "mik"], 1],
    ["nest", ["nes", "nast", "nesst"], 1],
    ["stop", ["stap", "stopp", "stohp"], 1],
    ["bed", ["bedd", "bede", "behd"], 1],
    ["pig", ["pigg", "pigk", "pigge"], 1],
    ["run", ["runn", "ruhn", "runne"], 1],
    ["big", ["bigg", "bige", "bigk"], 1],
    ["red", ["redd", "rede", "rehd"], 1],
    ["top", ["topp", "tope", "tahp"], 1],
    ["sit", ["sitt", "siht", "sitte"], 1],
    ["man", ["mann", "mahn", "manne"], 1],
    ["bus", ["buse", "bes", "bous"], 1],
    ["wish", ["wich", "wesh", "wis"], 1],
    ["thing", ["theng", "thingk", "thign"], 1],
    ["pink", ["penk", "pinck", "pingk"], 1],
    ["lunch", ["lunsh", "luntch", "lunche"], 1],
    ["desk", ["desck", "dest", "deks"], 1],
    ["frog", ["frawg", "frogg", "frogk"], 1],
    ["clap", ["klap", "clapp", "clep"], 1],
    /* tier 2: long vowels, vowel teams, digraphs, common irregulars */
    ["cake", ["cak", "caik", "kake"], 2],
    ["time", ["tim", "tiem", "tyme"], 2],
    ["ride", ["ryde", "riede", "riid"], 2],
    ["home", ["hom", "hoem", "howme"], 2],
    ["rain", ["rane", "rayn", "rean"], 2],
    ["tree", ["tre", "trea", "trii"], 2],
    ["boat", ["bote", "bowt", "boet"], 2],
    ["play", ["pla", "plai", "plae"], 2],
    ["night", ["nite", "niet", "nyght"], 2],
    ["school", ["scool", "skool", "shool"], 2],
    ["come", ["kome", "comme", "coam"], 2],
    ["have", ["hav", "haiv", "havv"], 2],
    ["some", ["somme", "soam", "sume"], 2],
    ["what", ["wat", "whut", "wut"], 2],
    ["was", ["wuz", "wos", "wass"], 2],
    ["there", ["thair", "ther", "thare"], 2],
    ["want", ["wonnt", "wunt", "wantt"], 2],
    ["little", ["littel", "litle", "lital"], 2],
    ["water", ["watter", "wader", "watur"], 2],
    ["under", ["unnder", "undur", "onder"], 2],
    ["every", ["evry", "everey", "evury"], 2],
    ["many", ["meny", "manny", "manie"], 2],
    ["before", ["befor", "beefore", "bifore"], 2],
    ["other", ["uther", "othur", "otther"], 2],
    ["about", ["abowt", "abaut", "ubout"], 2],
    ["after", ["aftur", "affter", "afta"], 2],
    ["first", ["ferst", "frist", "furst"], 2],
    ["clean", ["clene", "klean", "cleen"], 2],
    ["train", ["trane", "trayn", "trian"], 2],
    ["sheep", ["sheap", "shepe", "sheeb"], 2],
    /* tier 3: the high frequency words that trip readers up */
    ["said", ["sead", "sayed", "sedd"], 3],
    ["because", ["becuz", "becuase", "becouse"], 3],
    ["their", ["thier", "thear", "ther"], 3],
    ["friend", ["frend", "freind", "friand"], 3],
    ["people", ["peple", "peeple", "peopel"], 3],
    ["again", ["agen", "agin", "agian"], 3],
    ["once", ["wonce", "onse", "wunce"], 3],
    ["only", ["onley", "onlie", "ownly"], 3],
    ["know", ["noe", "knowe", "knoww"], 3],
    ["would", ["wuld", "woud", "wude"], 3],
    ["could", ["cood", "culd", "coud"], 3],
    ["should", ["shood", "shuld", "shoud"], 3],
    ["through", ["throo", "thruogh", "thrugh"], 3],
    ["enough", ["enuf", "enouf", "inough"], 3],
    ["does", ["duz", "doez", "duzz"], 3],
    ["were", ["wer", "wur", "werr"], 3],
    ["where", ["whear", "whare", "wher"], 3],
    ["write", ["rite", "ryte", "wriet"], 3],
    ["right", ["riet", "ryght", "riht"], 3],
    ["always", ["allways", "alwayz", "alwaes"], 3],
    ["another", ["anuther", "anothur", "anether"], 3],
    ["together", ["togather", "togeather", "togethur"], 3],
    ["beautiful", ["butiful", "beutiful", "beautifull"], 3],
    ["different", ["diffrent", "diferent", "differant"], 3],
    ["important", ["importent", "inportant", "importint"], 3],
    ["thought", ["thot", "thaught", "thougt"], 3],
    ["question", ["queston", "questin", "kwestion"], 3],
    ["favorite", ["favrite", "faverite", "favorit"], 3],
    ["probably", ["probly", "probaly", "probibly"], 3],
    ["something", ["somthing", "sumthing", "someting"], 3],
    ["believe", ["beleive", "beleve", "bilieve"], 3],
    ["finally", ["finaly", "finelly", "fienally"], 3]
  ];
  const PLURALS = [
    ["cat", "cats", ["cates", "catts", "catss"], "add s"],
    ["dog", "dogs", ["doges", "dogges", "dogss"], "add s"],
    ["book", "books", ["bookes", "bookkes", "bookss"], "add s"],
    ["box", "boxes", ["boxs", "boxxes", "boxis"], "add es after x"],
    ["fox", "foxes", ["foxs", "foxxes", "foxis"], "add es after x"],
    ["bus", "buses", ["buss", "busess", "busis"], "add es after s"],
    ["dish", "dishes", ["dishs", "dishies", "dishess"], "add es after sh"],
    ["brush", "brushes", ["brushs", "brushies", "brushess"], "add es after sh"],
    ["bench", "benches", ["benchs", "benchies", "benchess"], "add es after ch"],
    ["glass", "glasses", ["glasss", "glassies", "glassess"], "add es after ss"],
    ["baby", "babies", ["babys", "babyes", "babis"], "change y to i and add es"],
    ["puppy", "puppies", ["puppys", "puppyes", "puppis"], "change y to i and add es"],
    ["penny", "pennies", ["pennys", "pennyes", "pennis"], "change y to i and add es"],
    ["truck", "trucks", ["truckes", "truckks", "truckss"], "add s"],
    ["star", "stars", ["stares", "starres", "starss"], "add s"],
    ["wish", "wishes", ["wishs", "wishies", "wishess"], "add es after sh"],
    ["bug", "bugs", ["buges", "bugges", "bugss"], "add s"],
    ["peach", "peaches", ["peachs", "peachies", "peachess"], "add es after ch"]
  ];
  const PAST = [
    ["go", "went", "Yesterday we ___ to the park.", ["gone", "going", "goes"]],
    ["run", "ran", "Last night the dog ___ down the street.", ["run", "running", "runs"]],
    ["see", "saw", "This morning I ___ a rainbow.", ["seen", "seeing", "sees"]],
    ["eat", "ate", "Yesterday at lunch he ___ every grape.", ["eaten", "eating", "eats"]],
    ["come", "came", "My cousin ___ over last week.", ["come", "coming", "comes"]],
    ["take", "took", "She ___ her lunch to school yesterday.", ["taken", "taking", "takes"]],
    ["give", "gave", "He ___ me a sticker last Monday.", ["given", "giving", "gives"]],
    ["make", "made", "Last weekend we ___ a fort out of blankets.", ["making", "makes", "make"]],
    ["sit", "sat", "Yesterday the cat ___ on the warm step all day.", ["sitting", "sits", "sit"]],
    ["find", "found", "Last night I ___ my missing shoe under the bed.", ["finding", "finds", "find"]],
    ["write", "wrote", "This morning she ___ her name at the top.", ["written", "writing", "writes"]],
    ["bring", "brought", "Last Saturday he ___ his snack to the game.", ["bringing", "brings", "bring"]]
  ];
  function genSpell(L) {
    const t = rint(1, 4);
    if (t <= 2) {
      const tier = L === 1 ? 1 : L === 2 ? 2 : 3;
      let pool = SPELL.filter((r) => r[2] === tier);
      if (!pool.length) pool = SPELL;
      const [good, bad] = pick(pool);
      return q(
        "Which one is spelled correctly?",
        "",
        choicesFrom(good, bad),
        "Say the word slowly and check that every sound has a letter, then picture how the word looks in a book you have read.",
        "Which one of these is spelled correctly? Look carefully at all four."
      );
    }
    if (t === 3) {
      const [sg, pl, wr2, rule] = pick(PLURALS);
      if (wr2.length < 3) return genSpell(L);
      return q(
        "One ".concat(sg, ". Now there is more than one. Which spelling is correct?"),
        "",
        choicesFrom(pl, wr2),
        "Most words just add s. Words that end in s, x, sh, or ch add es so you can hear the extra beat. Words ending in a consonant plus y change the y to i first.",
        "There is one ".concat(sg, ". Now there is more than one. Which spelling is correct?")
      );
    }
    const [base, ans, sent, wr] = pick(PAST);
    return q(
      'Which word finishes the sentence?<br><span class="passage">'.concat(sent, "</span>"),
      "",
      choicesFrom(ans, wr),
      "Some verbs do not take ed when they talk about the past. They change into a different word you have to remember.",
      "Which word finishes this sentence? ".concat(sent.replace("___", "blank"))
    );
  }
  function lenMatch(key, pool, n) {
    const cand = pool.filter((w) => w !== key);
    const near = cand.filter((w) => Math.abs(w.length - key.length) <= 1);
    const mid = cand.filter((w) => Math.abs(w.length - key.length) <= 2);
    const out = shuffle(near.length >= n ? near : mid.length >= n ? mid : cand).slice(0, n);
    return out;
  }
  const SOFT_C = ["city", "cent", "circle", "ice", "race", "face", "place", "nice", "pencil", "dance", "circus", "celery", "cereal", "mice", "price", "space", "twice", "fence", "since", "decide"];
  const HARD_C = ["cat", "cup", "cold", "corn", "cake", "card", "cut", "can", "cost", "camp", "cactus", "carrot", "candle", "cabin", "coat", "cousin", "crown", "cliff"];
  const SOFT_G = ["giant", "gem", "giraffe", "magic", "page", "cage", "huge", "orange", "change", "gentle", "ginger", "engine", "large", "bridge", "edge", "stage"];
  const HARD_G = ["goat", "gum", "game", "gate", "girl", "give", "garden", "glue", "grape", "green", "goose", "gold", "guitar", "gather", "gallon", "grass"];
  const PREFIX = [
    [
      "un-",
      "not or the opposite of",
      ["unhappy", "unlock", "unfair", "untie", "unkind", "unsafe", "unpack", "undo", "unclear", "unlucky"],
      [["not happy", "unhappy"], ["not fair", "unfair"], ["not kind", "unkind"], ["not safe", "unsafe"], ["not lucky", "unlucky"], ["the opposite of lock", "unlock"], ["the opposite of pack", "unpack"]]
    ],
    [
      "re-",
      "again",
      ["redo", "retell", "reread", "replay", "refill", "return", "rebuild", "rewrite", "rerun", "reuse"],
      [["tell again", "retell"], ["read again", "reread"], ["fill again", "refill"], ["play again", "replay"], ["build again", "rebuild"], ["write again", "rewrite"], ["use again", "reuse"]]
    ],
    [
      "pre-",
      "before",
      ["preheat", "preview", "pretest", "prepay", "precook", "preschool"],
      [["heat before", "preheat"], ["view before", "preview"], ["pay before", "prepay"], ["cook before", "precook"], ["test before", "pretest"]]
    ],
    [
      "dis-",
      "not or the opposite of",
      ["dislike", "disagree", "disappear", "dishonest", "disobey", "disorder"],
      [["not like something", "dislike"], ["not agree", "disagree"], ["not honest", "dishonest"], ["not obey", "disobey"]]
    ],
    [
      "mis-",
      "wrongly or badly",
      ["misspell", "mistake", "misplace", "misbehave", "misread", "mislead"],
      [["spell it wrongly", "misspell"], ["place it wrongly", "misplace"], ["read it wrongly", "misread"], ["behave badly", "misbehave"]]
    ],
    [
      "over-",
      "too much or above",
      ["overflow", "overcook", "overhead", "oversleep", "overpay", "overheat"],
      [["cook it too much", "overcook"], ["sleep too long", "oversleep"], ["pay too much", "overpay"], ["heat it too much", "overheat"], ["flow over the top", "overflow"]]
    ]
  ];
  const SUFFIX = [
    [
      "-ful",
      "full of",
      ["helpful", "careful", "hopeful", "colorful", "playful", "thankful", "cheerful", "peaceful"],
      [["full of help", "helpful"], ["full of hope", "hopeful"], ["full of color", "colorful"], ["full of thanks", "thankful"], ["full of play", "playful"]]
    ],
    [
      "-less",
      "without",
      ["helpless", "hopeless", "careless", "endless", "harmless", "painless", "spotless", "fearless"],
      [["without hope", "hopeless"], ["without help", "helpless"], ["without care", "careless"], ["without an end", "endless"], ["without harm", "harmless"], ["without fear", "fearless"]]
    ],
    [
      "-ly",
      "in that way",
      ["slowly", "quickly", "quietly", "softly", "kindly", "badly", "loudly", "safely"],
      [["in a slow way", "slowly"], ["in a quick way", "quickly"], ["in a quiet way", "quietly"], ["in a soft way", "softly"], ["in a loud way", "loudly"], ["in a safe way", "safely"]]
    ],
    [
      "-er",
      "a person who does it",
      ["teacher", "farmer", "painter", "singer", "runner", "helper", "baker", "builder"],
      [["a person who teaches", "teacher"], ["a person who farms", "farmer"], ["a person who paints", "painter"], ["a person who sings", "singer"], ["a person who bakes", "baker"], ["a person who builds", "builder"]]
    ],
    [
      "-est",
      "the most",
      ["tallest", "fastest", "biggest", "softest", "kindest", "longest", "smallest", "loudest"],
      [["the most tall", "tallest"], ["the most fast", "fastest"], ["the most big", "biggest"], ["the most long", "longest"], ["the most small", "smallest"], ["the most loud", "loudest"]]
    ],
    [
      "-able",
      "can be done",
      ["readable", "washable", "breakable", "enjoyable", "teachable", "bendable"],
      [["can be read", "readable"], ["can be washed", "washable"], ["can be broken", "breakable"], ["can be bent", "bendable"]]
    ],
    [
      "-ness",
      "the state of being",
      ["kindness", "darkness", "sadness", "illness", "softness", "sickness", "goodness", "fairness"],
      [["being kind", "kindness"], ["being dark", "darkness"], ["being sad", "sadness"], ["being soft", "softness"], ["being good", "goodness"], ["being fair", "fairness"]]
    ]
  ];
  const ROOTS = [
    ["unhappy", "happy", ["unhappily", "happier", "happiest"]],
    ["replaying", "play", ["replay", "playing", "player"]],
    ["helpful", "help", ["helper", "helping", "helpless"]],
    ["darkness", "dark", ["darker", "darkest", "darkly"]],
    ["quickly", "quick", ["quicker", "quickest", "quicken"]],
    ["teacher", "teach", ["teaches", "teaching", "teachable"]],
    ["unlocked", "lock", ["locking", "locker", "unlock"]],
    ["careless", "care", ["caring", "carefully", "careful"]],
    ["rebuilding", "build", ["builder", "building", "rebuild"]],
    ["fastest", "fast", ["faster", "fasten", "fasting"]],
    ["misplaced", "place", ["places", "placing", "misplace"]],
    ["disagree", "agree", ["agrees", "agreed", "agreeing"]],
    ["colorful", "color", ["colors", "coloring", "colored"]],
    ["kindness", "kind", ["kinder", "kindest", "kindly"]],
    ["preheated", "heat", ["heater", "heating", "preheat"]]
  ].map((r) => [r[0], r[1], r[2].filter((w) => w !== r[1] && w !== r[0])]);
  const ALL_PREFIXED = [].concat(...PREFIX.map((p) => p[2]));
  const ALL_SUFFIXED = [].concat(...SUFFIX.map((s) => s[2]));
  const NO_AFFIX = ["garden", "basket", "picture", "window", "rabbit", "summer", "pencil", "yellow", "purple", "monkey", "dinner", "pocket", "ladder", "muffin", "candle", "carpet"];
  const NO_SUFFIX_SAFE = NO_AFFIX.filter((w) => !/(er|y|ful|less|ness|est|ly)$/.test(w));
  function genWordStudy(L) {
    const t = rint(1, 7);
    if (t === 1) {
      if (rint(0, 1)) {
        const good2 = pick(SOFT_C);
        return q(
          "In which word does <b>c</b> make its soft sound, like in <b>city</b>?",
          "",
          choicesFrom(good2, lenMatch(good2, HARD_C, 3)),
          "When c is followed by e, i, or y it usually goes soft. In front of a, o, or u it stays hard.",
          "In which word does the letter c make its soft sound, the sound you hear at the start of city?"
        );
      }
      const good = pick(HARD_C);
      return q(
        "In which word does <b>c</b> make its hard sound, like in <b>cat</b>?",
        "",
        choicesFrom(good, lenMatch(good, SOFT_C, 3)),
        "Look at the letter right after the c. In front of a, o, or u the c stays hard, but in front of e, i, or y it usually goes soft.",
        "In which word does the letter c make its hard sound, the sound you hear at the start of cat?"
      );
    }
    if (t === 2) {
      if (rint(0, 1)) {
        const good2 = pick(SOFT_G);
        return q(
          "In which word does <b>g</b> make its soft sound, like in <b>giant</b>?",
          "",
          choicesFrom(good2, lenMatch(good2, HARD_G, 3)),
          "A g in front of e, i, or y usually goes soft. Try both sounds and keep the one that makes a word you know.",
          "In which word does the letter g make its soft sound, the sound you hear at the start of giant?"
        );
      }
      const good = pick(HARD_G);
      return q(
        "In which word does <b>g</b> make its hard sound, like in <b>goat</b>?",
        "",
        choicesFrom(good, lenMatch(good, SOFT_G, 3)),
        "A g in front of a, o, or u stays hard. A few words break the rule, so always check that the word sounds right.",
        "In which word does the letter g make its hard sound, the sound you hear at the start of goat?"
      );
    }
    if (t === 3) {
      const [pre, mean, words, pairs] = pick(PREFIX);
      const [phrase, key] = pick(pairs);
      const wr2 = lenMatch(key, words, 3);
      if (wr2.length < 3) return genWordStudy(L);
      return q(
        "The prefix <b>".concat(pre, "</b> means ").concat(mean, ". Which word means <b>").concat(phrase, "</b>?"),
        "",
        choicesFrom(key, wr2),
        "Cover the prefix with your finger and read the root word first, then add the prefix meaning back on.",
        "The prefix ".concat(pre.replace("-", ""), " means ").concat(mean, ". Which word means ").concat(phrase, "?")
      );
    }
    if (t === 4) {
      const [suf, mean, words, pairs] = pick(SUFFIX);
      const [phrase, key] = pick(pairs);
      const wr2 = lenMatch(key, words, 3);
      if (wr2.length < 3) return genWordStudy(L);
      return q(
        "The ending <b>".concat(suf, "</b> means ").concat(mean, ". Which word means <b>").concat(phrase, "</b>?"),
        "",
        choicesFrom(key, wr2),
        "Read the root word first, then add the ending meaning. All four choices share the same ending, so the root is what decides it.",
        "The ending ".concat(suf.replace("-", ""), " means ").concat(mean, ". Which word means ").concat(phrase, "?")
      );
    }
    if (t === 5) {
      const good = pick(ALL_PREFIXED);
      return q(
        "Which word has a <b>prefix</b> at the beginning?",
        "",
        choicesFrom(good, lenMatch(good, NO_AFFIX, 3)),
        "A prefix is a word part added to the front of a whole word. Try taking off the first few letters and see if a real word is left.",
        "Which word has a prefix at the beginning?"
      );
    }
    if (t === 6) {
      const good = pick(ALL_SUFFIXED);
      return q(
        "Which word has a <b>suffix</b> at the end?",
        "",
        choicesFrom(good, lenMatch(good, NO_SUFFIX_SAFE, 3)),
        "A suffix is a word part added to the end of a whole word. Cover the ending and check that a real word is left in front.",
        "Which word has a suffix at the end?"
      );
    }
    const [w, root, wr] = pick(ROOTS);
    if (wr.length < 3) return genWordStudy(L);
    return q(
      "What is the <b>root word</b> in <b>".concat(w, "</b>?"),
      "",
      choicesFrom(root, wr.slice(0, 3)),
      "The root is the smallest real word left after you take off every word part on the front and the back.",
      "What is the root word in ".concat(w, "?")
    );
  }
  const SIGHT_FRY = {
    1: ["the", "of", "and", "a", "to", "in", "is", "you", "that", "it", "he", "was", "for", "on", "are", "as", "with", "his", "they", "I", "at", "be", "this", "have", "from", "one", "had", "by", "word"],
    2: ["or", "but", "not", "what", "all", "were", "we", "when", "your", "can", "said", "there", "use", "an", "each", "which", "she", "do", "how", "their", "if", "will", "up", "other", "about", "out", "many", "then", "them", "these", "so"],
    3: ["some", "her", "would", "make", "like", "him", "into", "time", "has", "look", "two", "more", "write", "go", "see", "number", "no", "way", "could", "people", "my", "than", "first", "water", "been", "call", "who", "oil", "its", "now", "find", "long", "down", "day", "did", "get", "come", "made", "may", "part"]
  };
  const CLOZE_FRY = [
    [1, "The toy is hidden ___ the box.", "in", ["on", "of", "at"]],
    [1, "I am ___ the park.", "at", ["as", "is", "it"]],
    [1, "He ___ my best friend.", "is", ["are", "was", "be"]],
    [1, "They ___ playing outside.", "are", ["is", "was", "be"]],
    [1, "This is a book ___ mine.", "of", ["on", "in", "at"]],
    [1, "I gave the ball ___ him.", "to", ["on", "of", "at"]],
    [1, "Sam ___ Zoe both went to school.", "and", ["but", "so", "or"]],
    [1, "___ are barking loudly at the gate.", "They", ["Them", "Their", "Theirs"]],
    [1, "I know ___ you are here.", "that", ["this", "they", "them"]],
    [1, "He ___ very tired last night.", "was", ["is", "are", "were"]],
    [1, "She has a hat ___ her head.", "on", ["in", "of", "at"]],
    [1, "We waited ___ a long time.", "for", ["from", "with", "of"]],
    [1, "Come ___ me to the store.", "with", ["from", "for", "of"]],
    [1, "I did not know one ___ of the song.", "word", ["words", "wordy", "wording"]],
    [1, "___ are my new shoes.", "These", ["This", "That", "Then"]],
    [2, "I like apples, ___ I do not like oranges.", "but", ["so", "or", "if"]],
    [2, "The cat is ___ hungry right now.", "not", ["no", "never", "none"]],
    [2, "___ is your favorite color?", "What", ["When", "Where", "Why"]],
    [2, "Is that ___ you have to say?", "all", ["any", "many", "much"]],
    [2, "They ___ at the park yesterday.", "were", ["was", "are", "is"]],
    [2, "___ will go to the game together.", "We", ["Us", "Our", "Ours"]],
    [2, "Call me ___ you get home.", "when", ["what", "which", "while"]],
    [2, "Is this ___ backpack?", "your", ["you", "yours", "yourself"]],
    [2, "A turtle ___ move very slowly.", "can", ["is", "are", "be"]],
    [2, "He ___ he was sorry.", "said", ["told", "asked", "spoke"]],
    [2, "___ are three cats on the porch.", "There", ["Their", "They", "Them"]],
    [2, "Please ___ a pencil for this page.", "use", ["used", "using", "uses"]],
    [2, "I saw ___ owl in the tree.", "an", ["a", "at", "and"]],
    [2, "We looked at ___ page in the book.", "each", ["all", "both", "many"]],
    [2, "Tell me ___ one you want.", "which", ["what", "when", "where"]],
    [2, "___ is my sister Maya.", "She", ["Her", "Hers", "Herself"]],
    [2, "Show me ___ tall you are.", "how", ["who", "why", "what"]],
    [2, "That is ___ house on the corner.", "their", ["there", "they", "them"]],
    [2, "We can go ___ it stops raining.", "if", ["is", "it", "in"]],
    [2, "Please pick ___ the blocks from the floor.", "up", ["on", "of", "at"]],
    [3, "I want ___ juice, please.", "some", ["many", "every", "each"]],
    [3, "This book is ___ fun than that one.", "more", ["most", "many", "much"]],
    [3, "Please ___ your name at the top.", "write", ["wrote", "writes", "writing"]],
    [3, "I can ___ a bird on the fence.", "see", ["saw", "seen", "sees"]],
    [3, "What ___ is the meeting?", "time", ["times", "timer", "timed"]],
    [3, "She ___ two brothers.", "has", ["have", "haves", "having"]],
    [3, "Let us ___ at the pictures.", "look", ["looks", "looked", "looking"]],
    [3, "We ate lunch ___ noon.", "at", ["on", "in", "of"]],
    [3, "Can you ___ my missing shoe?", "find", ["found", "finds", "finding"]],
    [3, "The river is very ___ and wide.", "long", ["length", "longer", "longest"]],
    [3, "We walked ___ the stairs to the basement.", "down", ["out", "off", "of"]],
    [3, "Today is a warm and sunny ___.", "day", ["days", "date", "daily"]],
    [3, "He ___ his homework already.", "did", ["do", "does", "done"]],
    [3, "Will you ___ to my party?", "come", ["came", "comes", "coming"]],
    [3, "She ___ a card for her mom.", "made", ["make", "makes", "making"]],
    [3, "A is the ___ letter of the alphabet.", "first", ["last", "next", "only"]],
    [3, "___ left the door open?", "Who", ["Whose", "Whom", "Which"]],
    [3, "I have ___ waiting all morning.", "been", ["being", "be", "was"]],
    [3, "Please ___ me when you arrive.", "call", ["called", "calls", "calling"]],
    [3, "This is only ___ of the story.", "part", ["party", "partly", "parties"]],
    [3, "It ___ rain later today.", "may", ["makes", "made", "making"]],
    [3, "Show me the ___ to the library.", "way", ["why", "who", "how"]],
    [3, "There are too ___ people to count.", "many", ["much", "more", "most"]],
    [3, "I like ___ blue and green.", "both", ["each", "every", "all"]],
    [1, "___ am going to the store with my dad.", "I", ["It", "In", "Is"]],
    [1, "Sam ___ his sister are twins.", "and", ["but", "or", "so"]],
    [1, "This pencil belongs ___ me.", "to", ["at", "of", "on"]],
    [1, "We ___ a picnic last Saturday.", "had", ["has", "have", "having"]],
    [1, "The cookies ___ still warm.", "are", ["is", "was", "am"]],
    [1, "___ is my favorite book.", "This", ["These", "Those", "Them"]],
    [1, "He put the keys ___ his pocket.", "in", ["on", "of", "as"]],
    [1, "Every ___ on this page is new to me.", "word", ["words", "wordy", "worded"]],
    [1, "___ was a long day at school.", "It", ["Is", "In", "If"]],
    [1, "I have ___ apple in my lunchbox.", "one", ["on", "once", "only"]],
    [2, "Do you want milk ___ juice?", "or", ["but", "so", "if"]],
    [2, "Please tell me ___ time it is.", "what", ["which", "where", "when"]],
    [2, "The bus comes at eight ___ the morning.", "in", ["on", "of", "at"]],
    [2, "She ___ not want to go home yet.", "does", ["do", "did", "done"]],
    [2, "___ many people came to the show.", "So", ["To", "No", "Do"]],
    [2, "We ___ our bikes to the lake.", "rode", ["ride", "ridden", "riding"]],
    [2, "I will meet you ___ school.", "after", ["about", "above", "again"]],
    [2, "Give the pencil back ___ him.", "to", ["for", "of", "at"]],
    [2, "___ shoes are under the bed.", "Your", ["You", "Yours", "Yourself"]],
    [2, "The store has ___ kinds of apples.", "many", ["much", "more", "most"]],
    [3, "The dog ran ___ the fence.", "around", ["about", "above", "across"]],
    [3, "I have ___ this book before.", "read", ["reads", "reading", "reader"]],
    [3, "She is taller ___ her brother.", "than", ["then", "that", "them"]],
    [3, "Take the ___ that goes past the library.", "way", ["why", "who", "when"]],
    [3, "Please ___ the door quietly.", "close", ["closed", "closes", "closing"]],
    [3, "They ___ a sandcastle at the beach.", "made", ["make", "makes", "making"]],
    [3, "We drank cold ___ after the game.", "water", ["waters", "watery", "watered"]],
    [3, "Do you ___ what time it starts?", "know", ["known", "knows", "knew"]],
    [3, "My little brother is ___ years old.", "two", ["too", "to", "ten"]],
    [3, "The teacher asked us to ___ down our names.", "write", ["writes", "wrote", "writing"]],
    [3, "There were ___ than ten kids in line.", "more", ["most", "many", "much"]]
  ];
  const HOMOPHONES = [
    ["there", "their", "they're"],
    ["to", "two", "too"],
    ["no", "know"],
    ["be", "bee"],
    ["by", "buy"],
    ["for", "four"],
    ["one", "won"],
    ["write", "right"],
    ["made", "maid"],
    ["way", "weigh"],
    ["see", "sea"],
    ["some", "sum"],
    ["its", "it's"]
  ];
  function genSightFry(L) {
    const tier = SIGHT_FRY[L] ? L : 1;
    const t = rint(1, 3);
    if (t === 1) {
      const list = SIGHT_FRY[tier];
      const w = pick(list);
      const twins = HOMOPHONES.find((g) => g.indexOf(w) >= 0) || [];
      const wr2 = shuffle(list.filter((x) => x !== w && twins.indexOf(x) < 0 && Math.abs(x.length - w.length) <= 1)).slice(0, 3);
      if (wr2.length < 3) return genSightFry(L);
      const Q = q(
        "Listen, then tap the word you hear.",
        "",
        choicesFrom(w, wr2),
        "Look at the first letter first, then check the shape of the whole word. These words are ones to know on sight, without sounding out.",
        "Find the word ".concat(w, ". Tap the word ").concat(w, ".")
      );
      Q.nosay = true;
      return Q;
    }
    let pool = CLOZE_FRY.filter((c) => c[0] === tier);
    if (!pool.length) pool = CLOZE_FRY;
    const [, sent, ans, wr] = pick(pool);
    return q(
      'Which word finishes the sentence?<br><span class="passage">'.concat(sent, "</span>"),
      "",
      choicesFrom(ans, wr),
      "Read the whole sentence with each choice in the blank and listen for the one that sounds like something a person would really say.",
      "Which word finishes this sentence? ".concat(sent.replace("___", "blank"))
    );
  }
  const HFW_CTX = [
    {
      a: "she",
      w: ["he", "they", "we"],
      s1: "Grandma Rosa keeps her garden tools in the shed behind the house.",
      s2: "Every Saturday ___ walks out there before the sun is all the way up.",
      x: "Sentence one names one person, and that person is a grandmother, so the word that stands in for her has to be she."
    },
    {
      a: "they",
      w: ["she", "he", "it"],
      s1: "My two brothers built a fort out of couch cushions this morning.",
      s2: "By lunchtime ___ had knocked the whole thing down again.",
      x: "Sentence one names two people, so the word that stands in for them has to be they."
    },
    {
      a: "we",
      w: ["they", "she", "he"],
      s1: "You and I signed up for the very same swimming class.",
      s2: "That means ___ will be in the pool together every Tuesday.",
      x: "Sentence one says you and I, and you and I together are we."
    },
    {
      a: "he",
      w: ["she", "they", "it"],
      s1: "Mr. Okafor has taught first grade at our school for twenty years.",
      s2: "This spring ___ is retiring and moving out to the coast.",
      x: "Sentence one names one person, Mr. Okafor, so the word standing in for him is he."
    },
    {
      a: "it",
      w: ["they", "we", "you"],
      s1: "The old brown dog sleeps on the front porch all afternoon.",
      s2: "When the mail truck comes, ___ lifts one ear and goes back to sleep.",
      x: "Sentence one names one animal, not a group and not a person you are talking to, so the word is it."
    },
    {
      a: "where",
      w: ["when", "what", "which"],
      s1: "The bus to the museum leaves from the corner by the bakery.",
      s2: "Nadia forgot ___ to wait, so she stood by the school instead.",
      x: "Sentence one tells you a place, the corner by the bakery, and the word that asks about a place is where."
    },
    {
      a: "which",
      w: ["when", "where", "who"],
      s1: "Only one of the four doors along the hallway was unlocked.",
      s2: "It took us a long while to work out ___ one it was.",
      x: "Sentence one gives you four doors to choose from, and the word for choosing out of a set is which."
    },
    {
      a: "who",
      w: ["what", "when", "where"],
      s1: "Someone left a wet umbrella leaning against my locker.",
      s2: "I still do not know ___ it belongs to.",
      x: "Sentence one says someone, which means a person you cannot name yet, and the word that asks about a person is who."
    },
    {
      a: "when",
      w: ["who", "where", "which"],
      s1: "Our field trip was moved from Friday to the following Monday.",
      s2: "Nobody told my mother ___ the change happened.",
      x: "Sentence one is all about days, and the word that asks about a time is when."
    },
    {
      a: "how",
      w: ["who", "when", "where"],
      s1: "Aunt Deb makes the best cornbread anybody in our family has tasted.",
      s2: "She will not tell a single person ___ she does it.",
      x: "Sentence one is about the way she cooks, not about a person or a place or a day, so the word is how."
    },
    {
      a: "were",
      w: ["are", "is", "be"],
      s1: "Last summer my whole family drove up to the mountains.",
      s2: "We ___ in a cabin with no television for two solid weeks.",
      x: "Sentence one says last summer, which is over and done, so the word has to be the one that means it already happened."
    },
    {
      a: "are",
      w: ["were", "was", "be"],
      s1: "Right this minute the kitchen is full of noise and flour.",
      s2: "The twins ___ making pancakes, and there is batter on the ceiling.",
      x: "Sentence one says right this minute, so it is happening now, and there are two twins, so the word is are."
    },
    {
      a: "will",
      w: ["were", "was", "did"],
      s1: "Tomorrow is the very last day of school.",
      s2: "After that, my cousins ___ come and stay with us for a month.",
      x: "Sentence one points at tomorrow, which has not happened yet, and the word for something still ahead is will."
    },
    {
      a: "was",
      w: ["is", "are", "were"],
      s1: "My grandfather grew up on a farm in Alabama a long time ago.",
      s2: "He ___ the one who fed the chickens before school every morning.",
      x: "Sentence one puts this a long time ago and names one person, so the word is was."
    },
    {
      a: "so",
      w: ["but", "or", "if"],
      s1: "It rained hard all the way through the night.",
      s2: "The field was far too muddy, ___ the game was called off.",
      x: "Sentence one gives the reason and sentence two gives what happened because of it, and the word that joins a reason to its result is so."
    },
    {
      a: "If",
      w: ["But", "So", "Or"],
      s1: "The pool closes the moment anybody hears thunder.",
      s2: "___ a storm rolls in, every swimmer has to get out of the water.",
      x: "Sentence one describes something that might or might not happen, and the word for a might happen is if."
    },
    {
      a: "about",
      w: ["out", "up", "down"],
      s1: "The library book was due back three whole weeks ago.",
      s2: "My mother is not one bit happy ___ that.",
      x: "Being happy or unhappy is always happy about something, and sentence one is the something."
    },
    {
      a: "These",
      w: ["Those", "That", "Them"],
      s1: "The apples I am holding came off our own tree this morning.",
      s2: "___ apples taste better than any apple you can buy.",
      x: "Sentence one says she is holding them, and the word for things right here in your hands is these."
    },
    {
      a: "Those",
      w: ["These", "This", "Them"],
      s1: "Look at the birds sitting way up on the telephone wire.",
      s2: "___ birds land there every evening at just about the same time.",
      x: "Sentence one says way up on the wire, which is far off, and the word for things far away is those."
    },
    {
      a: "no",
      w: ["not", "none", "never"],
      s1: "Every single ticket for the show sold out by Tuesday.",
      s2: "There are ___ seats left, not even in the very back row.",
      x: "Sentence one says every ticket is gone, and the word that goes in front of a naming word to mean zero of them is no."
    },
    {
      a: "other",
      w: ["another", "each", "every"],
      s1: "I own exactly two pairs of shoes, one blue pair and one red pair.",
      s2: "The blue pair is by the door and the ___ pair is under my bed.",
      x: "Sentence one says there are only two, so once you have named one, the word for the leftover one is other."
    },
    {
      a: "many",
      w: ["much", "each", "every"],
      s1: "Twenty eight children signed up for the field trip on Monday.",
      s2: "That is ___ more than the small bus can hold.",
      x: "Children are things you can count one by one, and the word for a big number of countable things is many."
    },
    {
      a: "because",
      w: ["before", "after", "until"],
      s1: "Our power went out in the storm and stayed out all evening.",
      s2: "We ate cold sandwiches ___ the stove would not turn on.",
      x: "Sentence one gives the reason the stove was dead, and the word that points back at a reason is because."
    },
    {
      a: "their",
      w: ["there", "they", "them"],
      s1: "The third graders left the art room in a real hurry when the bell rang.",
      s2: "Half of them forgot ___ jackets on the hooks by the sink.",
      x: "The jackets belong to the third graders, and the word that shows a group owns something is their."
    }
  ];
  function genHFWContext(L) {
    const it = pick(HFW_CTX);
    const blanked = it.s2.replace("___", "blank");
    return q(
      'Which word finishes the second sentence?<br><span class="passage">'.concat(it.s1, " ").concat(it.s2, "</span>"),
      "",
      choicesFrom(it.a, it.w),
      "All four words fit the second sentence on their own, so the second sentence cannot settle it. The answer is hiding in the first sentence. " + it.x,
      "Listen to this. ".concat(it.s1, " ").concat(blanked, " Which word finishes the second sentence?")
    );
  }
  const HOM_HINT = [
    "Their shows who owns something. There points at a place. They are, pushed together into one word, becomes theyre with a mark where the a used to be.",
    "Two is the number 2. Too means also, or more than enough. To goes in front of a place or an action.",
    "Know is about what is in your head. No is the opposite of yes.",
    "A bee is the insect that buzzes. Be is what someone is, or will be.",
    "Buy means to pay for something. By means near, or beside.",
    "Four is the number 4. For tells you who or what something is meant for.",
    "Won means came in first. One is the number 1.",
    "Write is what you do with a pencil. Right means correct, or the side opposite left.",
    "Made means built it or cooked it. A maid is a person whose job is cleaning.",
    "Weigh means to find out how heavy something is. A way is a path, or a method.",
    "The sea is the ocean. See is what you do with your eyes.",
    "A sum is the answer you get from adding. Some means a few of them.",
    "Its shows what something owns. It is, pushed together into one word, becomes its with a mark where the i used to be."
  ];
  const HOM_ITEMS = [
    { g: 0, a: "their", s: "The twins left ___ backpacks by the classroom door this morning.", w: ["there", "they’re", "them"] },
    { g: 0, a: "there", s: "Please put the heavy box over ___ by the window, out of the way.", w: ["their", "they’re", "then"] },
    { g: 0, a: "they’re", s: "Ask the boys in the hallway whether ___ ready to leave yet.", w: ["their", "there", "theirs"] },
    { g: 1, a: "two", s: "I found ___ dollars in my coat pocket from last winter.", w: ["too", "to", "tow"] },
    { g: 1, a: "too", s: "The soup my uncle made was ___ hot to eat right away.", w: ["two", "to", "tool"] },
    { g: 1, a: "to", s: "We walked all the way ___ the library after school on Tuesday.", w: ["too", "two", "toe"] },
    { g: 2, a: "know", s: "Do you ___ the answer to the last question on the page?", w: ["no", "known", "now"] },
    { g: 2, a: "no", s: "There is ___ milk left in the carton, so we need more.", w: ["know", "not", "now"] },
    { g: 3, a: "bee", s: "A fat striped ___ landed on the yellow flower by the fence.", w: ["be", "been", "beam"] },
    { g: 3, a: "be", s: "I promised my mother I would ___ home well before dinner.", w: ["bee", "been", "bed"] },
    { g: 4, a: "buy", s: "We stopped at the corner store to ___ bread on the way home.", w: ["by", "bye", "bay"] },
    { g: 4, a: "by", s: "The long wooden bench ___ the front door is still wet from the rain.", w: ["buy", "bye", "been"] },
    { g: 5, a: "four", s: "A square has ___ sides and every one of them is the same length.", w: ["for", "fore", "fort"] },
    { g: 5, a: "for", s: "This thick envelope on the table is ___ my grandmother in Ohio.", w: ["four", "fore", "from"] },
    { g: 6, a: "won", s: "Our team ___ the game by a single point in the last minute.", w: ["one", "ones", "win"] },
    { g: 6, a: "one", s: "By the time we got there, only ___ seat was still open.", w: ["won", "once", "on"] },
    { g: 7, a: "write", s: "Please ___ your full name at the top of the page before you start.", w: ["right", "writes", "wrote"] },
    { g: 7, a: "right", s: "Turn ___ at the second corner and the park will be straight ahead.", w: ["write", "rite", "ride"] },
    { g: 8, a: "made", s: "My dad ___ blueberry pancakes for us every Saturday morning.", w: ["maid", "make", "mad"] },
    { g: 8, a: "maid", s: "In the old story, a ___ swept the great hall before the ball.", w: ["made", "make", "mail"] },
    { g: 9, a: "weigh", s: "The nurse will ___ me and measure how tall I am at my checkup.", w: ["way", "ways", "wait"] },
    { g: 9, a: "way", s: "Going through the alley is the fastest ___ to get to the park.", w: ["weigh", "wade", "wave"] },
    { g: 10, a: "sea", s: "The little ship sailed far out to ___ and did not come back for weeks.", w: ["see", "seat", "seal"] },
    { g: 10, a: "see", s: "On a clear morning I can ___ the mountains from my bedroom window.", w: ["sea", "seen", "seed"] },
    { g: 11, a: "sum", s: "The ___ of three and four is seven, and you can check it on your fingers.", w: ["some", "sun", "same"] },
    { g: 11, a: "some", s: "Would you like ___ more juice before we head out to the car?", w: ["sum", "sun", "same"] },
    { g: 12, a: "it’s", s: "I looked at the dark clouds and thought ___ going to rain today.", w: ["its", "it", "is"] },
    { g: 12, a: "its", s: "The dog wagged ___ tail so hard that the whole back end wiggled.", w: ["it’s", "it", "is"] }
  ];
  function genHomophone(L) {
    const it = pick(HOM_ITEMS);
    const Q = q(
      'Which word finishes the sentence?<br><span class="passage">'.concat(it.s, "</span>"),
      "",
      choicesFrom(it.a, it.w),
      "These words all sound exactly alike, so your ears cannot settle this one. Read the whole sentence and think about what it means. " + HOM_HINT[it.g],
      "Which word finishes this sentence? ".concat(it.s.replace("___", "blank"))
    );
    Q.nosay = true;
    return Q;
  }
  const HFW_REAL = (function() {
    const s = {};
    const put = (w) => {
      w = String(w).toLowerCase().replace(/[^a-z]/g, "");
      if (w) s[w] = 1;
    };
    [].concat(SIGHT[1], SIGHT[2], SIGHT[3], SIGHT_FRY[1], SIGHT_FRY[2], SIGHT_FRY[3]).forEach(put);
    CLOZE.concat(CLOZE_FRY).forEach((c) => {
      String(c[1]).split(/[^A-Za-z]+/).forEach(put);
      put(c[2]);
      c[3].forEach(put);
    });
    return s;
  })();
  function hfwMisspell(w) {
    const V = "aeiou", out = [], lw = String(w).toLowerCase();
    const push = (x) => {
      if (x !== lw && x.length > 1 && !HFW_REAL[x] && out.indexOf(x) < 0) out.push(x);
    };
    for (let i = 0; i < lw.length; i++)
      if (V.indexOf(lw[i]) >= 0) {
        for (let j = 0; j < 5; j++) if (V[j] !== lw[i]) push(lw.slice(0, i) + V[j] + lw.slice(i + 1));
      }
    for (let i = 0; i < lw.length - 1; i++) push(lw.slice(0, i) + lw[i + 1] + lw[i] + lw.slice(i + 2));
    for (let i = 0; i < lw.length; i++) push(lw.slice(0, i) + lw[i] + lw.slice(i));
    for (let i = 1; i < lw.length; i++) push(lw.slice(0, i) + lw.slice(i + 1));
    return shuffle(out);
  }
  function genHFW(L) {
    const tier = SIGHT_FRY[L] ? L : 1;
    if (rint(0, 1)) {
      let pool = CLOZE_FRY.filter((c) => c[0] === tier);
      if (pool.length < 3) pool = CLOZE_FRY;
      const row = pick(pool), sent = row[1], ans = row[2];
      const full = sent.replace("___", ans);
      const words = full.split(/[^A-Za-z]+/).filter((x) => x.length > 1 || x === "I" || x === "a");
      const target = words.find((x) => x.toLowerCase() === String(ans).toLowerCase());
      if (!target) return genHFW(L);
      const seen = {}, others = [];
      shuffle(words).forEach((x) => {
        const k = x.toLowerCase();
        if (k === target.toLowerCase() || seen[k]) return;
        seen[k] = 1;
        others.push(x);
      });
      if (others.length < 3) return genHFW(L);
      const Q2 = q(
        'Read the sentence, then find one word in it.<br><span class="passage">'.concat(full, "</span>"),
        "",
        choicesFrom(target, others.slice(0, 3)),
        "Sight words are words to know without sounding out. Find it by the first letter, then check the rest of the letters to be sure.",
        "Here is the sentence. ".concat(full, " Now find one word in it. Which word says ").concat(ans, "? Tap the word ").concat(ans, ".")
      );
      Q2.nosay = true;
      return Q2;
    }
    const twinned = {};
    HOMOPHONES.forEach((g) => g.forEach((x) => {
      twinned[x] = 1;
    }));
    const list = SIGHT_FRY[tier].filter((w2) => w2.length >= 3 && !twinned[w2] && w2 === w2.toLowerCase());
    if (!list.length) return genHFW(L);
    const w = pick(list), wr = hfwMisspell(w).slice(0, 3);
    if (wr.length < 3) return genHFW(L);
    const Q = q(
      "Which one spells the word you hear?",
      "",
      choicesFrom(w, wr),
      "That word is one to know by heart, letter for letter: ".concat(w.split("").join(", "), ". The other three are close, but no book spells it that way."),
      "Listen to the word: ".concat(w, ". Which one spells ").concat(w, "? Tap the right spelling of ").concat(w, ".")
    );
    Q.nosay = true;
    return Q;
  }
  function numberLineSVG(min, max, opts) {
    opts = opts || {};
    min = Math.round(min);
    max = Math.round(max);
    const n = Math.max(2, max - min + 1);
    const PAD = 30;
    let sp = 46;
    let W = PAD * 2 + sp * (n - 1);
    if (W > 640) {
      sp = (640 - PAD * 2) / (n - 1);
      W = 640;
    }
    const every = opts.labelEvery || 1;
    const mult = opts.labelMultiples || 0;
    const hide = opts.hide || [];
    const qmark = opts.qmark || [];
    const hop = opts.hop || null;
    const arrows = (opts.arrows || []).slice();
    if (typeof opts.arrow === "number") arrows.push({ v: opts.arrow, label: opts.arrowLabel || "" });
    const hasTop = arrows.length > 0 || !!hop;
    const hasALbl = arrows.some((a) => a.label) || hop && hop.label;
    const labelGap = sp * (mult ? mult : every);
    const font = Math.max(13, Math.min(26, labelGap * 0.5));
    const y = hasTop ? hasALbl ? 100 : 88 : 34;
    const labelY = y + 20 + font * 0.8;
    const H = Math.round(labelY + font * 0.3 + 12);
    const X = (v) => PAD + (v - min) * sp;
    const FF = "ui-rounded,system-ui,-apple-system,Segoe UI,sans-serif";
    const labelled = (v) => {
      if (hide.indexOf(v) >= 0) return false;
      if (mult) return v % mult === 0 || v === min || v === max;
      return (v - min) % every === 0;
    };
    let s = '<rect x="1" y="1" width="'.concat(W - 2, '" height="').concat(H - 2, '" rx="16" fill="#FFFFFF" stroke="#D9E4F7" stroke-width="2"/>');
    s += '<line x1="'.concat(PAD - 18, '" y1="').concat(y, '" x2="').concat(W - PAD + 18, '" y2="').concat(y, '" stroke="#1B2A4A" stroke-width="5" stroke-linecap="round"/>');
    s += '<polygon points="'.concat(PAD - 27, ",").concat(y, " ").concat(PAD - 13, ",").concat(y - 8, " ").concat(PAD - 13, ",").concat(y + 8, '" fill="#1B2A4A"/>');
    s += '<polygon points="'.concat(W - PAD + 27, ",").concat(y, " ").concat(W - PAD + 13, ",").concat(y - 8, " ").concat(W - PAD + 13, ",").concat(y + 8, '" fill="#1B2A4A"/>');
    const tickEvery = opts.tickEvery || 1;
    for (let v = min; v <= max; v++) {
      const isQ = qmark.indexOf(v) >= 0;
      if (tickEvery > 1 && v % tickEvery !== 0 && !isQ && v !== min && v !== max) continue;
      const x = X(v);
      const maj = labelled(v) || isQ;
      const t = maj ? 13 : 8;
      s += '<line x1="'.concat(x, '" y1="').concat(y - t, '" x2="').concat(x, '" y2="').concat(y + t, '" stroke="#1B2A4A" stroke-width="').concat(maj ? 4 : 3, '" stroke-linecap="round"/>');
      if (isQ) {
        s += '<text x="'.concat(x, '" y="').concat(labelY, '" text-anchor="middle" font-family="').concat(FF, '" font-size="').concat(font, '" font-weight="800" fill="#2F6BFF">?</text>');
      } else if (labelled(v)) {
        s += '<text x="'.concat(x, '" y="').concat(labelY, '" text-anchor="middle" font-family="').concat(FF, '" font-size="').concat(font, '" font-weight="800" fill="#1B2A4A">').concat(v, "</text>");
      }
    }
    if (hop) {
      const dir = hop.dir || 1, k = hop.units, from = hop.from;
      const arcH = Math.min(40, sp * 0.85);
      for (let i = 0; i < k; i++) {
        const a = X(from + dir * i), b = X(from + dir * (i + 1));
        const mx = (a + b) / 2;
        s += '<path d="M '.concat(a, " ").concat(y - 15, " Q ").concat(mx, " ").concat(y - 15 - 2 * arcH, " ").concat(b, " ").concat(y - 15, '" fill="none" stroke="#0E9BD8" stroke-width="4.5" stroke-linecap="round"/>');
        const head = dir > 0 ? "".concat(b, ",").concat(y - 8, " ").concat(b - 11, ",").concat(y - 22, " ").concat(b + 4, ",").concat(y - 24) : "".concat(b, ",").concat(y - 8, " ").concat(b + 11, ",").concat(y - 22, " ").concat(b - 4, ",").concat(y - 24);
        s += '<polygon points="'.concat(head, '" fill="#0E9BD8"/>');
      }
      if (hop.label) {
        const mid = (X(from) + X(from + dir * k)) / 2;
        s += '<text x="'.concat(mid, '" y="').concat(y - 22 - 2 * arcH * 0.5 - 12, '" text-anchor="middle" font-family="').concat(FF, '" font-size="24" font-weight="800" fill="#0E9BD8">').concat(hop.label, "</text>");
      }
    }
    arrows.forEach((a) => {
      const x = X(a.v);
      s += '<line x1="'.concat(x, '" y1="').concat(y - 56, '" x2="').concat(x, '" y2="').concat(y - 22, '" stroke="#2F6BFF" stroke-width="6" stroke-linecap="round"/>');
      s += '<polygon points="'.concat(x, ",").concat(y - 3, " ").concat(x - 13, ",").concat(y - 26, " ").concat(x + 13, ",").concat(y - 26, '" fill="#2F6BFF"/>');
      if (a.label) s += '<text x="'.concat(x, '" y="').concat(y - 66, '" text-anchor="middle" font-family="').concat(FF, '" font-size="26" font-weight="800" fill="#2F6BFF">').concat(a.label, "</text>");
    });
    const data = ' data-min="'.concat(min, '" data-max="').concat(max, '"') + (arrows.length ? ' data-arrow="'.concat(arrows[0].v, '"') : "") + (hop ? ' data-hopfrom="'.concat(hop.from, '" data-hopunits="').concat(hop.units, '" data-hopdir="').concat(hop.dir || 1, '"') : "");
    return "<svg".concat(data, ' viewBox="0 0 ').concat(W, " ").concat(H, '" style="width:100%;max-width:').concat(Math.min(W, 560), 'px;height:auto;display:block;margin:8px auto" aria-hidden="true">').concat(s, "</svg>");
  }
  function mpDotsSVG(counts, kind) {
    const cell = 34, gap = 12, P = 14;
    const cols = Math.max.apply(null, counts), rows = counts.length;
    const W = P * 2 + cols * cell + (cols - 1) * gap;
    const H = P * 2 + rows * cell + (rows - 1) * gap;
    let s = '<rect x="0" y="0" width="'.concat(W, '" height="').concat(H, '" rx="14" fill="#FFFFFF" stroke="#D9E4F7" stroke-width="2"/>');
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < counts[r]; c++) {
        const x = P + c * (cell + gap), yy = P + r * (cell + gap);
        if (kind === "square")
          s += '<rect x="'.concat(x, '" y="').concat(yy, '" width="').concat(cell, '" height="').concat(cell, '" rx="7" fill="#F5B02E" stroke="#B07C10" stroke-width="3"/>');
        else
          s += '<circle cx="'.concat(x + cell / 2, '" cy="').concat(yy + cell / 2, '" r="').concat(cell / 2 - 2, '" fill="#2F6BFF" stroke="#173B96" stroke-width="3"/>');
      }
    }
    const rect = counts.every((c) => c === counts[0]);
    const data = ' data-counts="'.concat(counts.join(","), '"') + (rect ? ' data-rows="'.concat(rows, '" data-cols="').concat(counts[0], '"') : "");
    return "<svg".concat(data, ' viewBox="0 0 ').concat(W, " ").concat(H, '" style="width:100%;max-width:').concat(Math.min(300, Math.round(W * 1.5)), 'px;height:auto;display:block;margin:8px auto" aria-hidden="true">').concat(s, "</svg>");
  }
  function mpArraySVG(rows, cols, kind) {
    const a = [];
    for (let i = 0; i < rows; i++) a.push(cols);
    return mpDotsSVG(a, kind);
  }
  function mpGridSVG(rows, cols) {
    const cell = 40, P = 16;
    const W = P * 2 + cols * cell, H = P * 2 + rows * cell;
    let s = '<rect x="0" y="0" width="'.concat(W, '" height="').concat(H, '" rx="12" fill="#FFFFFF" stroke="#D9E4F7" stroke-width="2"/>');
    s += '<rect x="'.concat(P, '" y="').concat(P, '" width="').concat(cols * cell, '" height="').concat(rows * cell, '" fill="#E1EAFF"/>');
    for (let r = 1; r < rows; r++)
      s += '<line x1="'.concat(P, '" y1="').concat(P + r * cell, '" x2="').concat(P + cols * cell, '" y2="').concat(P + r * cell, '" stroke="#2F6BFF" stroke-width="3" stroke-linecap="round"/>');
    for (let c = 1; c < cols; c++)
      s += '<line x1="'.concat(P + c * cell, '" y1="').concat(P, '" x2="').concat(P + c * cell, '" y2="').concat(P + rows * cell, '" stroke="#2F6BFF" stroke-width="3" stroke-linecap="round"/>');
    s += '<rect x="'.concat(P, '" y="').concat(P, '" width="').concat(cols * cell, '" height="').concat(rows * cell, '" fill="none" stroke="#173B96" stroke-width="5" rx="3"/>');
    return '<svg data-rows="'.concat(rows, '" data-cols="').concat(cols, '" viewBox="0 0 ').concat(W, " ").concat(H, '" style="width:100%;max-width:').concat(Math.min(300, Math.round(W * 1.4)), 'px;height:auto;display:block;margin:8px auto" aria-hidden="true">').concat(s, "</svg>");
  }
  function mpBaseTen(n) {
    const h = Math.floor(n / 100), t = Math.floor(n % 100 / 10), o = n % 10;
    const flat = '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="3" fill="#E0F3FC" stroke="#0E9BD8" stroke-width="2.5"/><line x1="14" y1="2" x2="14" y2="38" stroke="#0E9BD8" stroke-width="1.5"/><line x1="26" y1="2" x2="26" y2="38" stroke="#0E9BD8" stroke-width="1.5"/><line x1="2" y1="14" x2="38" y2="14" stroke="#0E9BD8" stroke-width="1.5"/><line x1="2" y1="26" x2="38" y2="26" stroke="#0E9BD8" stroke-width="1.5"/></svg>';
    const rod = '<svg width="12" height="40" viewBox="0 0 12 40" aria-hidden="true"><rect x="2" y="2" width="8" height="36" rx="2" fill="#E4F8EE" stroke="#22B573" stroke-width="2"/></svg>';
    const unit = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="2" width="8" height="8" rx="2" fill="#FDF3DC" stroke="#C68A0E" stroke-width="2"/></svg>';
    let inner = "";
    for (let i = 0; i < h; i++) inner += flat;
    if (t) inner += '<span style="display:inline-flex;gap:3px;margin:0 4px">' + rod.repeat(t) + "</span>";
    if (o) inner += '<span style="display:inline-flex;flex-wrap:wrap;gap:3px;max-width:60px">' + unit.repeat(o) + "</span>";
    return '<span data-n="'.concat(n, '" style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;align-items:flex-end;background:#fff;border:2px solid #D9E4F7;border-radius:14px;padding:10px;margin:8px auto;max-width:320px">').concat(inner, "</span>");
  }
  function mpColumn(nums, op) {
    const w = Math.max.apply(null, nums.map((x) => String(x).length));
    const padn = (x) => "&nbsp;".repeat(w - String(x).length) + x;
    let rows = "";
    nums.forEach((x, i) => {
      const sign = i === nums.length - 1 ? op : "&nbsp;";
      rows += "<div>".concat(sign, "&nbsp;").concat(padn(x), "</div>");
    });
    rows += '<div style="border-top:3px solid #1B2A4A;margin-top:5px;padding-top:5px">&nbsp;&nbsp;'.concat("&nbsp;".repeat(Math.max(0, w - 1)), "?</div>");
    return '<span data-nums="'.concat(nums.join(","), '" data-op="').concat(op === "+" ? "plus" : "minus", '" style="display:inline-block;background:#fff;border:2px solid #D9E4F7;border-radius:14px;padding:10px 18px;margin:8px auto;color:#1B2A4A;text-align:right;font:800 30px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;line-height:1.22">').concat(rows, "</span>");
  }
  const MP_NAMES = [
    "Samuel",
    "Amara",
    "Diego",
    "Priya",
    "Malik",
    "Sofia",
    "Jonah",
    "Nia",
    "Wei",
    "Elena",
    "Tomas",
    "Aisha",
    "Ravi",
    "Zara",
    "Micah",
    "Luna",
    "Kofi",
    "Ines",
    "Hana",
    "Andre",
    "Yusuf",
    "Mei",
    "Carlos",
    "Fatima",
    "Owen",
    "Keisha"
  ];
  const MP_ITEMS = [
    "stickers",
    "marbles",
    "crayons",
    "shells",
    "blocks",
    "books",
    "apples",
    "grapes",
    "trading cards",
    "buttons",
    "beads",
    "acorns",
    "pencils",
    "stamps",
    "pennies"
  ];
  const MP_ITEMS2 = ["erasers", "ribbons", "leaves", "coins", "straws", "corks"];
  const MP_MINUS = "−";
  function mpTwoNames() {
    const a = pick(MP_NAMES);
    let b = pick(MP_NAMES);
    let guard = 0;
    while (b === a && guard++ < 40) b = pick(MP_NAMES);
    return [a, b];
  }
  function mpChoices(correct, wrongs, n) {
    const key = String(correct);
    const out = [];
    (wrongs || []).forEach((w) => {
      const s = String(w);
      if (s !== key && s !== "" && out.indexOf(s) < 0) out.push(s);
    });
    return choicesFrom(key, out.slice(0, (n || 4) - 1), { n: n || 4 });
  }
  const MP_ONES = [
    "zero",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen"
  ];
  const MP_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  function mpWords(n) {
    if (n < 20) return MP_ONES[n];
    if (n < 100) {
      const t = Math.floor(n / 10), o = n % 10;
      return MP_TENS[t] + (o ? " " + MP_ONES[o] : "");
    }
    const h = Math.floor(n / 100), r = n % 100;
    return MP_ONES[h] + " hundred" + (r ? " " + mpWords(r) : "");
  }
  function mpRepeat(value, times) {
    const a = [];
    for (let i = 0; i < times; i++) a.push(value);
    return a.join(" + ");
  }
  function genNumberLine(L) {
    L = L || 2;
    const t = rint(1, 7);
    if (t === 1) {
      const start2 = L === 1 ? rint(0, 8) : L === 2 ? rint(10, 40) : rint(40, 88);
      const span2 = 10;
      const v = start2 + rint(2, span2 - 2);
      const vis = numberLineSVG(start2, start2 + span2, { arrow: v, arrowLabel: "?", hide: [v] });
      return q(
        "What number is the arrow pointing to?",
        vis,
        numChoices(v, [v - 1, v + 1, v + 2, v - 2], start2, start2 + span2),
        "Find the closest number you can read, then count the tick marks one at a time until you reach the arrow.",
        "Look at the number line. What number is the arrow pointing to?"
      );
    }
    if (t === 2) {
      const start2 = L === 1 ? rint(0, 3) : L === 2 ? rint(10, 45) : rint(40, 85);
      const from2 = start2 + rint(1, 3);
      const k2 = rint(2, 5);
      const span2 = Math.max(10, from2 - start2 + k2 + 2);
      const land = from2 + k2;
      const vis = numberLineSVG(start2, start2 + span2, { hop: { from: from2, units: k2, dir: 1 }, qmark: [land], hide: [land] });
      return q(
        "Start at ".concat(from2, " and hop forward ").concat(k2, ". Where do you land?"),
        vis,
        numChoices(land, [land - 1, land + 1, from2 - k2, land + 2], start2, start2 + span2),
        "Each hop moves one tick to the right. Do not count the number you start on. Count only the hops: ".concat(k2, " hops from ").concat(from2, "."),
        "Start at ".concat(from2, " on the number line and hop forward ").concat(k2, ". Where do you land?")
      );
    }
    if (t === 3) {
      const start2 = L === 1 ? rint(0, 2) : L === 2 ? rint(8, 45) : rint(40, 85);
      const k2 = rint(2, 5);
      const span2 = 10;
      const from2 = start2 + rint(k2 + 1, span2 - 1);
      const land = from2 - k2;
      const vis = numberLineSVG(start2, start2 + span2, { hop: { from: from2, units: k2, dir: -1 }, qmark: [land], hide: [land] });
      return q(
        "Start at ".concat(from2, " and hop back ").concat(k2, ". Where do you land?"),
        vis,
        numChoices(land, [land + 1, land - 1, from2 + k2, land + 2], start2, start2 + span2),
        "Hopping back means moving to the left, so the number gets smaller. Count ".concat(k2, " hops back from ").concat(from2, ", and do not count ").concat(from2, " itself as a hop."),
        "Start at ".concat(from2, " on the number line and hop back ").concat(k2, ". Where do you land?")
      );
    }
    if (t === 4) {
      const start2 = L === 1 ? rint(0, 6) : L === 2 ? rint(12, 40) : rint(45, 85);
      const a = start2 + rint(2, 7);
      const vis = numberLineSVG(start2, start2 + 10, { arrow: a + 0.5 });
      const key = "".concat(a, " and ").concat(a + 1);
      return q(
        "The arrow is between which two numbers?",
        vis,
        mpChoices(key, ["".concat(a + 1, " and ").concat(a + 2), "".concat(a - 1, " and ").concat(a), "".concat(a - 2, " and ").concat(a - 1)]),
        "Look at the tick just to the left of the arrow and the tick just to the right. Those are the two numbers it sits between.",
        "The arrow is between which two numbers on the line?"
      );
    }
    if (t === 5) {
      const tens = L === 1 ? rint(1, 4) * 10 : L === 2 ? rint(1, 8) * 10 : rint(2, 8) * 10;
      const v = tens + rint(1, 9);
      const vis = numberLineSVG(tens - 10, tens + 30, { labelMultiples: 10, tickEvery: 5 });
      const key = "".concat(tens, " and ").concat(tens + 10);
      return q(
        "On the number line, where does ".concat(v, " belong?"),
        vis,
        mpChoices(key, ["".concat(tens - 10, " and ").concat(tens), "".concat(tens + 10, " and ").concat(tens + 20), "".concat(tens + 20, " and ").concat(tens + 30)]),
        "Look at the tens digit of ".concat(v, ". It stands for ").concat(Math.floor(v / 10), " ").concat(Math.floor(v / 10) === 1 ? "ten" : "tens", ", so ").concat(v, " lands after ").concat(tens, " but before the next ten, ").concat(tens + 10, "."),
        "Where does the number ".concat(v, " belong on the number line?")
      );
    }
    if (t === 6) {
      const start2 = rint(94, 110);
      const span2 = 10;
      const v = Math.max(start2 + 2, Math.min(start2 + span2 - 1, rint(start2 + 2, start2 + span2 - 1)));
      const vis = numberLineSVG(start2, start2 + span2, { arrow: v, arrowLabel: "?", hide: [v] });
      const wrongs = [v - 1, v + 1, v - 10, v + 10].filter((x) => x > 0 && x !== v);
      return q(
        "Keep counting. What number is the arrow pointing to?",
        vis,
        numChoices(v, wrongs, 80, 130),
        "Counting does not restart at one hundred. After ninety nine comes one hundred, then one hundred one, and it keeps going the same way all the way to one hundred twenty.",
        "Keep counting on the number line. What number is the arrow pointing to?"
      );
    }
    const start = L === 1 ? rint(0, 2) : L === 2 ? rint(5, 35) : rint(30, 75);
    const from = start + rint(0, 3);
    const k = rint(2, 6);
    const to = from + k;
    const span = Math.max(10, to - start + 2);
    const vis2 = numberLineSVG(start, start + span, { arrows: [{ v: from, label: "A" }, { v: to, label: "B" }] });
    return q(
      "Arrow A is on ".concat(from, ". Arrow B is on ").concat(to, ". How many hops of 1 get you from A to B?"),
      vis2,
      numChoices(k, [k + 1, k - 1, from + to, k + 2], 1, 120),
      "Start on ".concat(from, " and count each tick you jump over. The first hop takes you to ").concat(from + 1, ", not to ").concat(from, ". You can also think of it as ").concat(to, " ").concat(MP_MINUS, " ").concat(from, "."),
      "Arrow A is on ".concat(from, ". Arrow B is on ").concat(to, ". How many hops of one get you from A to B?")
    );
  }
  function genRegroup(L) {
    L = L || 2;
    const t = rint(1, 6);
    if (t === 1) {
      const oa = rint(1, 9), ob = rint(10 - oa, 9);
      const ta = rint(1, 7), tb = rint(1, 8 - ta);
      const a2 = ta * 10 + oa, b2 = tb * 10 + ob;
      const s = a2 + b2;
      return q(
        "".concat(a2, " + ").concat(b2, " = ?"),
        mpColumn([a2, b2], "+"),
        numChoices(s, [s - 10, s + 10, s + 1, s - 1], 10, 130),
        "Add the ones first. ".concat(a2 % 10, " plus ").concat(b2 % 10, " is ").concat(a2 % 10 + b2 % 10, ", which is one ten and ").concat((a2 % 10 + b2 % 10) % 10, " ones. Write the ").concat((a2 % 10 + b2 % 10) % 10, " in the ones place and carry the ten over to the tens column."),
        "What is ".concat(a2, " plus ").concat(b2, "?")
      );
    }
    if (t === 2) {
      const oa = rint(0, 8), ob = rint(oa + 1, 9);
      const ta = rint(2, 9), tb = rint(1, ta - 1);
      const a2 = ta * 10 + oa, b2 = tb * 10 + ob;
      const d2 = a2 - b2;
      const swapDigits = (Math.floor(a2 / 10) - Math.floor(b2 / 10)) * 10 + Math.abs(a2 % 10 - b2 % 10);
      return q(
        "".concat(a2, " ").concat(MP_MINUS, " ").concat(b2, " = ?"),
        mpColumn([a2, b2], MP_MINUS),
        numChoices(d2, [swapDigits, d2 + 10, d2 - 10, d2 + 1], 0, 99),
        "You cannot take ".concat(b2 % 10, " from ").concat(a2 % 10, ", so borrow. Open one ten from the ").concat(Math.floor(a2 / 10), " tens: that leaves ").concat(Math.floor(a2 / 10) - 1, " tens and turns the ").concat(a2 % 10, " ones into ").concat(a2 % 10 + 10, " ones. Now ").concat(a2 % 10 + 10, " minus ").concat(b2 % 10, " is ").concat(a2 % 10 + 10 - b2 % 10, "."),
        "What is ".concat(a2, " minus ").concat(b2, "?")
      );
    }
    if (t === 3) {
      const n1 = rint(11, 24), n2 = rint(11, 24), n3 = rint(11, 24), n4 = rint(11, 24);
      const s = n1 + n2 + n3 + n4;
      const onesSum = n1 % 10 + n2 % 10 + n3 % 10 + n4 % 10;
      return q(
        "".concat(n1, " + ").concat(n2, " + ").concat(n3, " + ").concat(n4, " = ?"),
        mpColumn([n1, n2, n3, n4], "+"),
        numChoices(s, [s - 10, s + 10, s - n4, s - 1], 20, 140),
        "Do the ones column first: ".concat(n1 % 10, " plus ").concat(n2 % 10, " plus ").concat(n3 % 10, " plus ").concat(n4 % 10, " is ").concat(onesSum, ", which is ").concat(Math.floor(onesSum / 10), " ").concat(Math.floor(onesSum / 10) === 1 ? "ten" : "tens", " and ").concat(onesSum % 10, " ").concat(onesSum % 10 === 1 ? "one" : "ones", ". Carry the ").concat(Math.floor(onesSum / 10) === 1 ? "ten" : "tens", " up, then add every ten in the tens column."),
        "What is ".concat(n1, " plus ").concat(n2, " plus ").concat(n3, " plus ").concat(n4, "?")
      );
    }
    if (t === 4) {
      const useHundred = rint(0, 1) === 1;
      if (useHundred) {
        const more2 = rint(0, 1) === 1;
        const n2 = more2 ? rint(105, 795) : rint(205, 895);
        const ans2 = more2 ? n2 + 100 : n2 - 100;
        return q(
          "What is 100 ".concat(more2 ? "more" : "less", " than ").concat(n2, "?"),
          mpBaseTen(n2),
          numChoices(ans2, [more2 ? n2 + 10 : n2 - 10, more2 ? n2 + 1 : n2 - 1, more2 ? n2 - 100 : n2 + 100, ans2 + 10], 0, 1e3),
          "Adding or taking away one hundred changes only the hundreds digit. The tens and the ones stay exactly the same, so ".concat(n2, " keeps its ").concat(Math.floor(n2 % 100 / 10), " tens and ").concat(n2 % 10, " ones."),
          "What is 100 ".concat(more2 ? "more" : "less", " than ").concat(n2, "?")
        );
      }
      const more = rint(0, 1) === 1;
      const base = rint(1, 8) * 100;
      const n = more ? base + rint(91, 98) : base + rint(2, 8);
      const ans = more ? n + 10 : n - 10;
      return q(
        "What is 10 ".concat(more ? "more" : "less", " than ").concat(n, "?"),
        "",
        numChoices(ans, [more ? n + 100 : n - 100, more ? n + 1 : n - 1, ans + 100, ans - 100], 0, 1e3),
        "Ten more means one more ten. When the tens roll past nine you trade ten tens for one more hundred, so the hundreds digit moves up by one and the tens go back to zero.",
        "What is 10 ".concat(more ? "more" : "less", " than ").concat(n, "?")
      );
    }
    if (t === 5) {
      const oa = rint(1, 9), ob = rint(10 - oa, 9);
      const ta = rint(0, 4), tb = rint(0, 8 - ta);
      const ha = rint(1, 4), hb = rint(1, 8 - ha);
      const a2 = ha * 100 + ta * 10 + oa, b2 = hb * 100 + tb * 10 + ob;
      const s = a2 + b2;
      return q(
        "".concat(a2, " + ").concat(b2, " = ?"),
        mpBaseTen(a2) + mpColumn([a2, b2], "+"),
        numChoices(s, [s - 10, s + 10, s - 100, s + 100], 100, 1e3),
        "Work one column at a time, right to left. The ones make ".concat(a2 % 10 + b2 % 10, ", so write ").concat((a2 % 10 + b2 % 10) % 10, " and carry one ten. Then add the tens, then the hundreds."),
        "What is ".concat(a2, " plus ").concat(b2, "?")
      );
    }
    const oa6 = rint(0, 8), ob6 = rint(oa6 + 1, 9);
    const ta6 = rint(1, 9), tb6 = rint(0, ta6 - 1);
    const ha6 = rint(2, 9), hb6 = rint(1, ha6 - 1);
    const a = ha6 * 100 + ta6 * 10 + oa6, b = hb6 * 100 + tb6 * 10 + ob6;
    const d = a - b;
    const swapAll = (Math.floor(a / 100) - Math.floor(b / 100)) * 100 + Math.abs(Math.floor(a % 100 / 10) - Math.floor(b % 100 / 10)) * 10 + Math.abs(a % 10 - b % 10);
    return q(
      "".concat(a, " ").concat(MP_MINUS, " ").concat(b, " = ?"),
      mpColumn([a, b], MP_MINUS),
      numChoices(d, [swapAll, d + 10, d + 100, d - 10], 0, 999),
      "Start in the ones column. ".concat(a % 10, " is smaller than ").concat(b % 10, ", so open up one ten and make it ").concat(a % 10 + 10, " ones. Remember the tens column now has one fewer ten before you subtract there."),
      "What is ".concat(a, " minus ").concat(b, "?")
    );
  }
  function genWordProblem(L) {
    L = L || 2;
    const big = L >= 3;
    const N = pick(MP_NAMES);
    const [n1, n2] = mpTwoNames();
    const it = pick(MP_ITEMS);
    const it2 = pick(MP_ITEMS2);
    const hi = big ? 60 : 14;
    const lo = big ? 12 : 3;
    const t = rint(1, curGrade() === 0 ? 10 : 13);
    if (t === 1) {
      const a = rint(lo, hi), b = rint(2, big ? 35 : 9);
      const s = a + b;
      return q(
        "".concat(N, " had ").concat(a, " ").concat(it, ". Then ").concat(N, " got ").concat(b, " more ").concat(it, ". How many ").concat(it, " does ").concat(N, " have now?"),
        "",
        numChoices(s, [a - b, s - 1, s + 1, s + 10], 0, 200),
        'The word "more" tells you the pile is growing, so you add. Start at '.concat(a, " and count on ").concat(b, "."),
        "".concat(N, " had ").concat(a, " ").concat(it, ". Then ").concat(N, " got ").concat(b, " more ").concat(it, ". How many ").concat(it, " does ").concat(N, " have now?")
      );
    }
    if (t === 2) {
      const a = rint(big ? 30 : 8, hi + 6), b = rint(2, Math.max(2, Math.floor(a / 2)));
      const d = a - b;
      return q(
        "".concat(N, " had ").concat(a, " ").concat(it, ". ").concat(N, " gave ").concat(b, " ").concat(it, " away. How many ").concat(it, " are left?"),
        "",
        numChoices(d, [a + b, d - 1, d + 1, d + 10], 0, 200),
        "Picture the ".concat(it, ". ").concat(N, " starts with ").concat(a, " and ").concat(b, " leave, so count back from ").concat(a, " to ").concat(d, ". Picture the story before you pick an operation."),
        "".concat(N, " had ").concat(a, " ").concat(it, ". ").concat(N, " gave ").concat(b, " ").concat(it, " away. How many ").concat(it, " are left?")
      );
    }
    if (t === 3) {
      const a = rint(lo, hi), b = rint(2, big ? 30 : 9);
      const c = a + b;
      return q(
        "".concat(N, " had ").concat(a, " ").concat(it, ". ").concat(N, " got some more. Now ").concat(N, " has ").concat(c, " ").concat(it, ". How many more ").concat(it, " did ").concat(N, " get?"),
        "",
        numChoices(b, [a + c, b + 1, b - 1, c], 0, 200),
        "The change is the missing part. Think ".concat(a, " plus what makes ").concat(c, "? You can count up from ").concat(a, " to ").concat(c, ", or subtract ").concat(a, " from ").concat(c, "."),
        "".concat(N, " had ").concat(a, " ").concat(it, ". ").concat(N, " got some more. Now ").concat(N, " has ").concat(c, " ").concat(it, ". How many more ").concat(it, " did ").concat(N, " get?")
      );
    }
    if (t === 4) {
      const a = rint(big ? 35 : 9, hi + 6), b = rint(2, Math.max(2, Math.floor(a / 2)));
      const c = a - b;
      return q(
        "".concat(N, " had ").concat(a, " ").concat(it, ". ").concat(N, " gave some away. Now ").concat(N, " has ").concat(c, " ").concat(it, ". How many ").concat(it, " did ").concat(N, " give away?"),
        "",
        numChoices(b, [a + c, b + 1, b - 1, c], 0, 200),
        "Compare the start and the end. ".concat(N, " went from ").concat(a, " down to ").concat(c, ", so the missing amount is the gap between them."),
        "".concat(N, " had ").concat(a, " ").concat(it, ". ").concat(N, " gave some away. Now ").concat(N, " has ").concat(c, " ").concat(it, ". How many ").concat(it, " did ").concat(N, " give away?")
      );
    }
    if (t === 5) {
      const a = rint(lo, hi), b = rint(2, big ? 25 : 8);
      const c = a + b;
      return q(
        "".concat(N, " had some ").concat(it, ". Then ").concat(N, " got ").concat(b, " more. Now ").concat(N, " has ").concat(c, " ").concat(it, ". How many ").concat(it, " did ").concat(N, " have at first?"),
        "",
        numChoices(a, [c + b, a + 1, a - 1, b], 0, 200),
        "The story ends at ".concat(c, ", and ").concat(b, " of those arrived later. To rewind to the start, take that ").concat(b, " back off."),
        "".concat(N, " had some ").concat(it, ". Then ").concat(N, " got ").concat(b, " more. Now ").concat(N, " has ").concat(c, " ").concat(it, ". How many ").concat(it, " did ").concat(N, " have at first?")
      );
    }
    if (t === 6) {
      const b = rint(2, big ? 25 : 8), c = rint(lo, hi);
      const a = c + b;
      return q(
        "".concat(N, " had some ").concat(it, ". ").concat(N, " gave ").concat(b, " away. Now ").concat(N, " has ").concat(c, " ").concat(it, ". How many ").concat(it, " did ").concat(N, " have at first?"),
        "",
        numChoices(a, [c - b, a + 1, a - 1, c], 0, 200),
        "Careful. Some ".concat(it, " left, but the question asks about the start, and the start is the biggest number in the story. Put the ").concat(b, " that left back with the ").concat(c, " that stayed."),
        "".concat(N, " had some ").concat(it, ". ").concat(N, " gave ").concat(b, " away. Now ").concat(N, " has ").concat(c, " ").concat(it, ". How many ").concat(it, " did ").concat(N, " have at first?")
      );
    }
    if (t === 7) {
      const a = rint(big ? 35 : 9, hi + 8), b = rint(2, a - 2);
      const d = a - b;
      return q(
        "".concat(n1, " has ").concat(a, " ").concat(it, ". ").concat(n2, " has ").concat(b, " ").concat(it, ". How many more ").concat(it, " does ").concat(n1, " have than ").concat(n2, "?"),
        "",
        numChoices(d, [a + b, d + 1, d - 1, b], 0, 200),
        "Line the two amounts up side by side and look at the extra piece that sticks out. That gap is the difference, so subtract the smaller from the larger.",
        "".concat(n1, " has ").concat(a, " ").concat(it, ". ").concat(n2, " has ").concat(b, " ").concat(it, ". How many more ").concat(it, " does ").concat(n1, " have than ").concat(n2, "?")
      );
    }
    if (t === 8) {
      const a = rint(lo, hi), c = a + rint(2, big ? 30 : 9);
      const d = c - a;
      return q(
        "".concat(N, " has ").concat(a, " ").concat(it, ". ").concat(N, " wants ").concat(c, " ").concat(it, ". How many more ").concat(it, " does ").concat(N, " need?"),
        "",
        numChoices(d, [a + c, d + 1, d - 1, c], 0, 200),
        "Count up from what ".concat(N, " already has to the goal. From ").concat(a, " up to ").concat(c, " is the number still missing."),
        "".concat(N, " has ").concat(a, " ").concat(it, ". ").concat(N, " wants ").concat(c, " ").concat(it, ". How many more ").concat(it, " does ").concat(N, " need?")
      );
    }
    if (t === 9) {
      const c = rint(big ? 30 : 9, hi + 8), a = rint(2, c - 2);
      const d = c - a;
      return q(
        "There are ".concat(c, " ").concat(it, " in a box. ").concat(a, " of them are red. The rest are blue. How many ").concat(it, " are blue?"),
        "",
        numChoices(d, [c + a, d + 1, d - 1, a], 0, 200),
        "The whole box is ".concat(c, ". Red and blue are the two parts. If you know the whole and one part, take that part away to find the other part."),
        "There are ".concat(c, " ").concat(it, " in a box. ").concat(a, " of them are red. The rest are blue. How many ").concat(it, " are blue?")
      );
    }
    if (t === 10) {
      const a = rint(lo, hi), b = rint(lo, hi);
      const s = a + b;
      return q(
        "".concat(N, " has ").concat(a, " red ").concat(it, " and ").concat(b, " blue ").concat(it, ". How many ").concat(it, " in all?"),
        "",
        numChoices(s, [Math.abs(a - b), s + 1, s - 1, s + 10], 0, 200),
        "Two parts are being put together into one whole, so add. Start with the bigger part, ".concat(Math.max(a, b), ", and count on ").concat(Math.min(a, b), "."),
        "".concat(N, " has ").concat(a, " red ").concat(it, " and ").concat(b, " blue ").concat(it, ". How many ").concat(it, " in all?")
      );
    }
    if (t === 11) {
      const a = rint(lo + 3, hi), b = rint(2, big ? 25 : 8);
      const c = rint(2, Math.max(2, a + b - 2));
      const ans = a + b - c;
      return q(
        "".concat(N, " had ").concat(a, " ").concat(it, ". ").concat(N, " got ").concat(b, " more. Then ").concat(N, " gave ").concat(c, " away. How many ").concat(it, " does ").concat(N, " have now?"),
        "",
        numChoices(ans, [a + b, a + b + c, ans + 1, a - c], 0, 200),
        "This story has two steps, so solve it in two steps. First find the total after the ".concat(b, " arrived. Then take the ").concat(c, " that left off that total. Do not stop after step one."),
        "".concat(N, " had ").concat(a, " ").concat(it, ". ").concat(N, " got ").concat(b, " more. Then ").concat(N, " gave ").concat(c, " away. How many ").concat(it, " does ").concat(N, " have now?")
      );
    }
    if (t === 12) {
      const a = rint(lo + 2, big ? 30 : 12), b = rint(2, big ? 20 : 7);
      const ans = a + a + b;
      return q(
        "".concat(n1, " has ").concat(a, " ").concat(it, ". ").concat(n2, " has ").concat(b, " more ").concat(it, " than ").concat(n1, ". How many ").concat(it, " do they have together?"),
        "",
        numChoices(ans, [a + b, a + a, ans + 1, ans - b], 0, 200),
        "First work out how many ".concat(n2, " has: ").concat(b, " more than ").concat(a, ". Then remember the question asks for both children together, so add ").concat(n1, "'s ").concat(a, " back in."),
        "".concat(n1, " has ").concat(a, " ").concat(it, ". ").concat(n2, " has ").concat(b, " more ").concat(it, " than ").concat(n1, ". How many ").concat(it, " do they have together?")
      );
    }
    const a13 = rint(lo + 2, hi), b13 = rint(lo, big ? 30 : 10);
    const c13 = rint(2, Math.max(2, a13 + b13 - 3));
    const ans13 = a13 + b13 - c13;
    return q(
      "There are ".concat(a13, " ").concat(it, " and ").concat(b13, " ").concat(it2, " on the table. ").concat(c13, " of them are taken away. How many are left on the table?"),
      "",
      numChoices(ans13, [a13 + b13, a13 + b13 + c13, ans13 + 1, ans13 - 1], 0, 200),
      "Put the two groups together first so you know how many were on the table to begin with. Only then take away the ".concat(c13, "."),
      "There are ".concat(a13, " ").concat(it, " and ").concat(b13, " ").concat(it2, " on the table. ").concat(c13, " of them are taken away. How many are left on the table?")
    );
  }
  function genEqualGroups(L) {
    L = L || 2;
    const t = rint(1, 6);
    const kind = pick(["dot", "square"]);
    if (t === 1) {
      const r = L === 1 ? rint(2, 3) : rint(2, 5);
      const c = L === 1 ? rint(2, 4) : rint(2, 5);
      const tot = r * c;
      const who = pick(MP_NAMES), it = pick(MP_ITEMS);
      return q(
        "".concat(who, " lines up some ").concat(it, " in ").concat(r, " rows. Each row has ").concat(c, ". How many in all?"),
        mpArraySVG(r, c, kind),
        numChoices(tot, [r + c, tot - c, tot + c, tot - 1], 1, 40),
        "Add one row at a time instead of counting every single one. ".concat(mpRepeat(c, r), " gets you there, because each new row puts down another ").concat(c, "."),
        "".concat(who, " lines up some ").concat(it, " in ").concat(r, " rows. Each row has ").concat(c, ". How many in all?")
      );
    }
    if (t === 2) {
      const r = rint(3, 5), c = rint(2, 5);
      const who = pick(MP_NAMES), it = pick(MP_ITEMS);
      const key = mpRepeat(c, r);
      return q(
        "".concat(who, " put these ").concat(it, " into rows. Which addition sentence shows the rows?"),
        mpArraySVG(r, c, kind),
        mpChoices(key, [mpRepeat(c, r + 1), mpRepeat(c, r - 1), mpRepeat(c + 1, r)]),
        "Count how many sit in one row, then count how many rows there are. You write that row amount down once for every row, and no more.",
        "".concat(who, " put these ").concat(it, " into rows. Which addition sentence shows the rows?")
      );
    }
    if (t === 3) {
      const r = rint(2, 5);
      let c = rint(2, 5);
      let guard = 0;
      while (c === r && guard++ < 20) c = rint(2, 5);
      const askRows = rint(0, 1) === 1;
      const key = askRows ? r : c;
      const other = askRows ? c : r;
      const who = pick(MP_NAMES), it = pick(MP_ITEMS);
      const stem = askRows ? "".concat(who, " arranged these ").concat(it, ". How many rows are there?") : "".concat(who, " arranged these ").concat(it, ". How many are in each row?");
      return q(
        stem,
        mpArraySVG(r, c, kind),
        numChoices(key, [other, r * c, r + c, key + 1], 1, 40),
        askRows ? "Rows go across, one line at a time. Slide your finger down the left edge and count the lines, not the counters inside them." : "Look at just one row and count across it. Every row in an array holds the same amount, so one row tells you about all of them.",
        stem
      );
    }
    if (t === 4) {
      const r = rint(2, 5), c = rint(2, 5);
      const tot = r * c;
      const who = pick(MP_NAMES);
      return q(
        "".concat(who, " cut this rectangle into ").concat(r, " rows and ").concat(c, " columns. How many small squares are there?"),
        mpGridSVG(r, c),
        numChoices(tot, [r + c, tot - c, tot + r, tot - 1], 1, 40),
        "Count the squares in the top row, then add that same amount once for every row: ".concat(mpRepeat(c, r), ". The rows all match, so you never have to count them one by one."),
        "".concat(who, " cut this rectangle into ").concat(r, " rows and ").concat(c, " columns. How many small squares are there?")
      );
    }
    if (t === 5) {
      const n = rint(6, 20);
      const isEven = n % 2 === 0;
      const claimEven = rint(0, 1) === 1;
      const truth = claimEven === isEven ? "True" : "False";
      const top = Math.ceil(n / 2), bot = Math.floor(n / 2);
      const it = pick(MP_ITEMS);
      const who5 = pick(MP_NAMES);
      return q(
        "".concat(who5, " lined up ").concat(n, " ").concat(it, " in pairs. Is this true?<br>The number ").concat(n, " is ").concat(claimEven ? "even" : "odd", "."),
        mpDotsSVG([top, bot], kind),
        choicesFrom(truth, ["True", "False"], { n: 2 }),
        "Match them into pairs. If every one has a partner the number is even and nothing is left over. If one is standing alone the number is odd. Here ".concat(isEven ? "nobody is left out" : "one has no partner", "."),
        "".concat(who5, " lined up ").concat(n, " ").concat(it, " in pairs. Is this true? The number ").concat(n, " is ").concat(claimEven ? "even" : "odd", ".")
      );
    }
    const n6 = rint(7, 20);
    const pairs = Math.floor(n6 / 2);
    const top6 = Math.ceil(n6 / 2), bot6 = Math.floor(n6 / 2);
    const who6 = pick(MP_NAMES), it6 = pick(MP_ITEMS);
    return q(
      "".concat(who6, " has ").concat(n6, " ").concat(it6, ". How many full pairs can ").concat(who6, " make?"),
      mpDotsSVG([top6, bot6], kind),
      numChoices(pairs, [n6, pairs + 1, pairs - 1, n6 - pairs], 1, 40),
      "A pair is two together. Keep taking two away and counting how many groups you made. A single one left at the end is not a full pair, so it does not get counted.",
      "".concat(who6, " has ").concat(n6, " ").concat(it6, ". How many full pairs can ").concat(who6, " make?")
    );
  }
  function genEqualSign(L) {
    L = L || 2;
    const t = rint(1, 6);
    if (t === 1) {
      const makeTrue = rint(0, 1) === 1;
      const form = rint(1, 5);
      let eq = "", say = "";
      const a = rint(2, 9), b = rint(2, 9);
      if (form === 1) {
        const shown = makeTrue ? a + b : a + b + pick([1, -1, 2, 10]);
        eq = "".concat(a, " + ").concat(b, " = ").concat(shown);
        say = "".concat(a, " plus ").concat(b, " equals ").concat(shown);
      } else if (form === 2) {
        const shown = makeTrue ? a + b : a + b + pick([1, -1, 2]);
        eq = "".concat(shown, " = ").concat(a, " + ").concat(b);
        say = "".concat(shown, " equals ").concat(a, " plus ").concat(b);
      } else if (form === 3) {
        const right = makeTrue ? a : a + pick([1, -1]);
        eq = "".concat(a, " + ").concat(b, " = ").concat(b, " + ").concat(right);
        say = "".concat(a, " plus ").concat(b, " equals ").concat(b, " plus ").concat(right);
      } else if (form === 4) {
        const big = rint(9, 18), sm = rint(2, big - 2);
        const shown = makeTrue ? big - sm : big - sm + pick([1, -1, 2]);
        eq = "".concat(big, " ").concat(MP_MINUS, " ").concat(sm, " = ").concat(shown);
        say = "".concat(big, " minus ").concat(sm, " equals ").concat(shown);
      } else {
        const c = rint(2, Math.max(2, a + b - 2));
        const dd = makeTrue ? a + b - c : a + b - c + pick([1, -1]);
        eq = "".concat(a, " + ").concat(b, " = ").concat(c, " + ").concat(dd);
        say = "".concat(a, " plus ").concat(b, " equals ").concat(c, " plus ").concat(dd);
      }
      return q(
        "Is this true?<br>".concat(eq),
        "",
        choicesFrom(makeTrue ? "True" : "False", ["True", "False"], { n: 2 }),
        "The equal sign is not a place to write the answer. It means the two sides are worth exactly the same. Work out each side on its own, then see if the amounts match.",
        "Is this true? ".concat(say, ".")
      );
    }
    if (t === 2) {
      const N = pick(MP_NAMES), it = pick(MP_ITEMS);
      const a = rint(4, 12), b = rint(2, 9);
      const addStory = rint(0, 1) === 1;
      if (addStory) {
        const s = a + b;
        const key3 = "".concat(a, " + ").concat(b, " = ").concat(s);
        return q(
          "".concat(N, " had ").concat(a, " ").concat(it, " and then got ").concat(b, " more. Which number sentence matches the story?"),
          "",
          mpChoices(key3, ["".concat(a, " ").concat(MP_MINUS, " ").concat(b, " = ").concat(s), "".concat(a, " + ").concat(b, " = ").concat(s + 1), "".concat(s, " + ").concat(a, " = ").concat(b)]),
          "Look for the action in the story. Getting more means joining, so the two amounts you already know go on one side of the equal sign and the total goes on the other.",
          "".concat(N, " had ").concat(a, " ").concat(it, " and then got ").concat(b, " more. Which number sentence matches the story?")
        );
      }
      const big = a + b;
      const key2 = "".concat(big, " ").concat(MP_MINUS, " ").concat(b, " = ").concat(a);
      return q(
        "".concat(N, " had ").concat(big, " ").concat(it, " and gave ").concat(b, " away. Which number sentence matches the story?"),
        "",
        mpChoices(key2, ["".concat(big, " + ").concat(b, " = ").concat(a), "".concat(big, " ").concat(MP_MINUS, " ").concat(b, " = ").concat(a + 1), "".concat(b, " ").concat(MP_MINUS, " ").concat(big, " = ").concat(a)]),
        "Giving away means taking apart, so the story starts with the whole amount. The whole goes first, then the part that leaves, then what is left.",
        "".concat(N, " had ").concat(big, " ").concat(it, " and gave ").concat(b, " away. Which number sentence matches the story?")
      );
    }
    if (t === 3) {
      const e1 = pick(["⚽", "⭐", "🔵", "🚀"]);
      const a = rint(2, 6), b = rint(2, 6);
      const s = a + b;
      const key2 = "".concat(a, " + ").concat(b, " = ").concat(s);
      return q(
        "Which number sentence matches the picture?",
        "".concat(group(e1, a), " ").concat(group(e1, b)),
        mpChoices(key2, ["".concat(a, " + ").concat(b, " = ").concat(s + 1), "".concat(a, " ").concat(MP_MINUS, " ").concat(b, " = ").concat(s), "".concat(s, " + ").concat(a, " = ").concat(b)]),
        "Count the first group, then the second group. The picture shows two groups being put together, so both counts go on the left and the total goes after the equal sign.",
        "Look at the two groups in the picture. Which number sentence matches the picture?"
      );
    }
    if (t === 4) {
      const form = rint(1, 5);
      if (form === 1) {
        const b2 = rint(2, 9), ans2 = rint(2, 9);
        const s = ans2 + b2;
        return q(
          "__ + ".concat(b2, " = ").concat(s),
          "",
          numChoices(ans2, [s + b2, b2, ans2 + 1, ans2 - 1], 0, 30),
          "The blank is a part and ".concat(s, " is the whole. Ask yourself: what plus ").concat(b2, " makes ").concat(s, "? Counting up from ").concat(b2, " to ").concat(s, " finds it."),
          "What number goes in the blank? Blank plus ".concat(b2, " equals ").concat(s, ".")
        );
      }
      if (form === 2) {
        const s = rint(9, 18), ans2 = rint(2, s - 2);
        const b2 = s - ans2;
        return q(
          "".concat(s, " = __ + ").concat(b2),
          "",
          numChoices(ans2, [s + b2, b2, ans2 + 1, ans2 - 1], 0, 30),
          "The total can sit on the left of the equal sign. It still means both sides are worth the same, so you need the part that goes with ".concat(b2, " to make ").concat(s, "."),
          "What number goes in the blank? ".concat(s, " equals blank plus ").concat(b2, ".")
        );
      }
      if (form === 3) {
        const a2 = rint(6, 18), ans2 = rint(2, a2 - 2);
        const res = a2 - ans2;
        return q(
          "".concat(a2, " ").concat(MP_MINUS, " __ = ").concat(res),
          "",
          numChoices(ans2, [a2 + res, res, ans2 + 1, ans2 - 1], 0, 30),
          "You started with ".concat(a2, " and ended with ").concat(res, ", so the blank is the amount that disappeared. Find the gap between ").concat(res, " and ").concat(a2, "."),
          "What number goes in the blank? ".concat(a2, " minus blank equals ").concat(res, ".")
        );
      }
      if (form === 4) {
        const ans2 = rint(6, 18), b2 = rint(2, ans2 - 2);
        const res = ans2 - b2;
        return q(
          "__ ".concat(MP_MINUS, " ").concat(b2, " = ").concat(res),
          "",
          numChoices(ans2, [res - b2, b2, ans2 + 1, ans2 - 1], 0, 30),
          "The blank is what you started with, so it is the biggest number in the sentence. Put the ".concat(b2, " that left back together with the ").concat(res, " that stayed."),
          "What number goes in the blank? Blank minus ".concat(b2, " equals ").concat(res, ".")
        );
      }
      const a = rint(3, 9), b = rint(3, 9), c = rint(2, Math.min(6, a + b - 2));
      const ans = a + b - c;
      return q(
        "".concat(a, " + ").concat(b, " = __ + ").concat(c),
        "",
        numChoices(ans, [a + b, c, ans + 1, ans - 1], 0, 30),
        "Both sides of the equal sign must be worth the same. Work out the left side first, then ask what goes with ".concat(c, " to reach that same amount."),
        "What number goes in the blank? ".concat(a, " plus ").concat(b, " equals blank plus ").concat(c, ".")
      );
    }
    if (t === 5) {
      const a = rint(3, 9), b = rint(3, 9);
      const s = a + b;
      if (rint(0, 1) === 1) {
        const key2 = "".concat(s, " ").concat(MP_MINUS, " ").concat(b, " = ").concat(a);
        return q(
          "".concat(a, " + ").concat(b, " = ").concat(s, "<br>Which one is also true?"),
          "",
          mpChoices(key2, ["".concat(s, " + ").concat(b, " = ").concat(a), "".concat(a, " ").concat(MP_MINUS, " ").concat(b, " = ").concat(s), "".concat(b, " ").concat(MP_MINUS, " ").concat(s, " = ").concat(a)]),
          "Adding and subtracting undo each other. If two parts join to make ".concat(s, ", then pulling one part back off ").concat(s, " has to leave the other part behind."),
          "".concat(a, " plus ").concat(b, " equals ").concat(s, ". Which one is also true?")
        );
      }
      return q(
        "".concat(s, " ").concat(MP_MINUS, " ").concat(b, " = ").concat(a, ". So ").concat(a, " + ").concat(b, " = ?"),
        "",
        numChoices(s, [a, b, s + 1, s - 1], 0, 40),
        "These belong to the same fact family. The whole is ".concat(s, " and the parts are ").concat(a, " and ").concat(b, ", so joining the two parts brings you right back to the whole."),
        "".concat(s, " minus ").concat(b, " equals ").concat(a, ". So what is ").concat(a, " plus ").concat(b, "?")
      );
    }
    const target = rint(8, 16);
    const p = rint(2, target - 2);
    const key = "".concat(p, " + ").concat(target - p);
    return q(
      "Which one means the same as ".concat(target, "?"),
      "",
      mpChoices(key, ["".concat(p, " + ").concat(target - p + 1), "".concat(target, " + ").concat(p), "".concat(p + 1, " + ").concat(target - p)]),
      "The equal sign asks for the same value, not for the same look. Add up each choice and keep the one that lands exactly on ".concat(target, "."),
      "Which one means the same as ".concat(target, "?")
    );
  }
  function genPlaceValue(L) {
    L = L || 2;
    const t = rint(1, 8);
    if (t === 1) {
      let h = rint(1, 9), te = rint(1, 9), o = rint(1, 9), guard = 0;
      while (guard++ < 60 && (h === te || te === o || h === o)) {
        h = rint(1, 9);
        te = rint(1, 9);
        o = rint(1, 9);
      }
      const n = h * 100 + te * 10 + o;
      const spot = pick([["hundreds", h, h * 100], ["tens", te, te * 10], ["ones", o, o]]);
      const dig = spot[1], worth = spot[2];
      return q(
        "In the number ".concat(n, ", what is the ").concat(dig, " worth?"),
        mpBaseTen(n),
        numChoices(worth, [dig, dig * 10, dig * 100, n].filter((x) => x !== worth), 0, 999),
        "A digit is worth different amounts depending on where it sits. The ".concat(dig, " is in the ").concat(spot[0], " place, and each ").concat(spot[0] === "hundreds" ? "hundred is a whole flat of 100" : spot[0] === "tens" ? "ten is a rod of 10" : "one is a single cube", "."),
        "In the number ".concat(n, ", what is the ").concat(dig, " worth?")
      );
    }
    if (t === 2) {
      const h = rint(1, 9), te = rint(1, 9), o = rint(1, 9);
      const n = h * 100 + te * 10 + o;
      const swapped = h * 100 + o * 10 + te;
      return q(
        "".concat(h * 100, " + ").concat(te * 10, " + ").concat(o, " = ?"),
        "",
        numChoices(n, [swapped, h * 100 + o, h * 100 + te * 10, n + 10].filter((x) => x !== n), 100, 999),
        "Each piece names one place. The ".concat(h * 100, " fills the hundreds place, the ").concat(te * 10, " fills the tens place, and the ").concat(o, " fills the ones place. Stack them up in that order."),
        "What is ".concat(h * 100, " plus ").concat(te * 10, " plus ").concat(o, "?")
      );
    }
    if (t === 3) {
      const h = rint(1, 9), te = rint(1, 9), o = rint(1, 9);
      const n = h * 100 + te * 10 + o;
      const key = "".concat(h * 100, " + ").concat(te * 10, " + ").concat(o);
      return q(
        "Which one shows ".concat(n, " in expanded form?"),
        "",
        mpChoices(key, ["".concat(h * 100, " + ").concat(te * 10, " + ").concat(o * 10), "".concat(h * 100, " + ").concat(te, " + ").concat(o), "".concat(h * 10, " + ").concat(te * 10, " + ").concat(o)]),
        "Expanded form pulls a number apart by place. Say the number out loud: ".concat(h, " hundreds, ").concat(te, " tens, ").concat(o, " ones. Each part keeps its zeros so it stays the right size."),
        "Which one shows ".concat(n, " in expanded form?")
      );
    }
    if (t === 4) {
      const h = rint(1, 9), te = rint(2, 9), o = rint(1, 9);
      const n = h * 100 + te * 10 + o;
      const swapped = h * 100 + o * 10 + te;
      const noTens = h * 100 + o;
      return q(
        'Which number is "'.concat(mpWords(n), '"?'),
        "",
        numChoices(n, [swapped, noTens, h * 100 + te * 10, n + 100].filter((x) => x !== n), 100, 999),
        "Listen for the word hundred. Everything said before it fills the hundreds place, and the rest names the tens and then the ones, in that order.",
        "Which number is ".concat(mpWords(n), "?")
      );
    }
    if (t === 5) {
      const sym = pick([">", "<", "="]);
      const a = rint(120, 899);
      let b;
      if (sym === "=") b = a;
      else if (sym === ">") b = a - rint(1, 90);
      else b = a + rint(1, 90);
      const key = "".concat(a, " ").concat(sym, " ").concat(b);
      const wrongs = [];
      [">", "<", "="].forEach((s) => {
        if (s !== sym) wrongs.push("".concat(a, " ").concat(s, " ").concat(b));
      });
      let c = rint(120, 899);
      if (c === a) c = a === 899 ? 120 : a + 1;
      let d2 = c + pick([-40, -25, -12, 12, 25, 40]);
      if (d2 < 100) d2 = c + 30;
      wrongs.push("".concat(c, " ").concat(c > d2 ? "<" : ">", " ").concat(d2));
      return q(
        "Which statement is true?",
        "",
        mpChoices(key, wrongs),
        "Compare the hundreds digit first. If the hundreds match, move to the tens, and only then to the ones. The open end of the sign always faces the larger number, and the equal sign is right when every digit matches.",
        "Which statement is true? Look at the hundreds first."
      );
    }
    if (t === 6) {
      const step = pick([5, 10, 10, 100]);
      let s0;
      if (step === 5) s0 = rint(4, 100) * 5;
      else if (step === 10) s0 = rint(8, 60) * 10 + pick([0, 0, 0, 5]);
      else s0 = rint(1, 5) * 100 + rint(0, 9) * 10;
      const ans = s0 + step * 3;
      if (ans > 995) s0 = s0 - 200;
      const a0 = s0, a1 = s0 + step, a2 = s0 + step * 2, key = s0 + step * 3;
      return q(
        "Count by ".concat(step, "s. ").concat(a0, ", ").concat(a1, ", ").concat(a2, ", what comes next?"),
        "",
        numChoices(key, [key + step, key - step, key + 1, key - 1].filter((x) => x !== key && x > 0), 0, 1e3),
        "Every jump adds the same amount, so find the jump once and keep using it. Adding ".concat(step, " changes ").concat(step === 100 ? "only the hundreds digit" : step === 10 ? "the tens, and rolls into the hundreds when the tens pass ninety" : "the ones between 0 and 5, then bumps the tens", "."),
        "Count by ".concat(step, "s. ").concat(a0, ", ").concat(a1, ", ").concat(a2, ". What number comes next?")
      );
    }
    if (t === 7) {
      const more = rint(0, 1) === 1;
      const n = more ? rint(103, 796) : rint(203, 896);
      const ans = more ? n + 100 : n - 100;
      return q(
        "What is 100 ".concat(more ? "more" : "less", " than ").concat(n, "?"),
        mpBaseTen(n),
        numChoices(ans, [more ? n + 10 : n - 10, more ? n - 100 : n + 100, more ? n + 1 : n - 1, ans + 10].filter((x) => x !== ans), 0, 999),
        "One hundred is one whole flat. Add or take away a flat and the rods and cubes are untouched, so only the hundreds digit moves.",
        "What is 100 ".concat(more ? "more" : "less", " than ").concat(n, "?")
      );
    }
    const h8 = rint(1, 9), t8 = rint(0, 9), o8 = rint(0, 9);
    const n8 = h8 * 100 + t8 * 10 + o8;
    const swapped8 = h8 * 100 + o8 * 10 + t8;
    return q(
      "".concat(h8, " hundreds, ").concat(t8, " tens, and ").concat(o8, " ones. What number is that?"),
      mpBaseTen(n8),
      numChoices(n8, [swapped8, h8 * 100 + t8 * 10, h8 * 100 + o8, n8 + 10, n8 + 100, n8 - 100].filter((x) => x !== n8 && x >= 0), 0, 999),
      "Write one digit for each place, always in the same order: hundreds, then tens, then ones. A zero is still a digit, so it holds its place open.",
      "".concat(h8, " hundreds, ").concat(t8, " tens, and ").concat(o8, " ones. What number is that?")
    );
  }
  function genPatternRule(L) {
    L = L || 2;
    const t = rint(1, 6);
    if (t === 1) {
      const step = L === 1 ? pick([1, 2, 5]) : pick([2, 3, 4, 5, 10]);
      const s0 = L === 1 ? rint(1, 12) : rint(1, 45);
      const seq = [s0, s0 + step, s0 + step * 2, s0 + step * 3];
      const w1 = ["Add ".concat(step + 1), "Subtract ".concat(step)];
      if (step - 1 >= 1) w1.push("Add ".concat(step - 1));
      w1.push("Add ".concat(step + 2));
      return q(
        "".concat(seq.join(", "), ". What is the rule?"),
        "",
        mpChoices("Add ".concat(step), w1),
        "Look at what happens from one number to the next, every single time. The numbers are getting bigger, so the rule adds. Find the size of one jump and check that same jump works everywhere.",
        "".concat(seq.join(", "), ". What is the rule for this pattern?")
      );
    }
    if (t === 2) {
      const step = L === 1 ? pick([1, 2]) : pick([2, 3, 4, 5, 10]);
      const s0 = step * rint(4, 12) + rint(0, Math.min(9, step * 2));
      const seq = [s0, s0 - step, s0 - step * 2, s0 - step * 3];
      const w2 = ["Add ".concat(step), "Subtract ".concat(step + 1)];
      if (step - 1 >= 1) w2.push("Subtract ".concat(step - 1));
      w2.push("Subtract ".concat(step + 2));
      return q(
        "".concat(seq.join(", "), ". What is the rule?"),
        "",
        mpChoices("Subtract ".concat(step), w2),
        "The numbers are shrinking, so the rule takes away. Check the gap between the first two numbers, then make sure that same gap holds all the way down the list.",
        "".concat(seq.join(", "), ". What is the rule for this pattern?")
      );
    }
    if (t === 3) {
      const up = rint(0, 1) === 1;
      const step = pick([2, 3, 4, 5, 10]);
      const s0 = up ? rint(2, 40) : step * rint(4, 11) + rint(0, Math.min(9, step * 2));
      const d = up ? step : -step;
      const mk = (start, dd) => [start, start + dd, start + dd * 2, start + dd * 3].join(", ");
      const key = mk(s0, d);
      const bad1 = mk(s0, -d);
      const bad2 = [s0, s0 + d, s0 + d + (up ? step - 1 : -(step - 1)), s0 + d * 3].join(", ");
      const bad3 = mk(s0, up ? step + 1 : -(step + 1));
      return q(
        "The rule is ".concat(up ? "add" : "subtract", " ").concat(step, ". Which list follows the rule?"),
        "",
        mpChoices(key, [bad3, bad2, bad1]),
        "Test each list one jump at a time. A list only follows the rule if every single jump is the same size and goes the same direction.",
        "The rule is ".concat(up ? "add" : "subtract", " ").concat(step, ". Which list follows the rule?")
      );
    }
    if (t === 4) {
      const step = pick([2, 3, 4, 5]);
      const shown2 = rint(3, 4);
      const seq = [];
      for (let i = 1; i <= shown2; i++) seq.push(step * i);
      const ans = step * (shown2 + 1);
      const who = pick(MP_NAMES);
      const vis = mpArraySVG(shown2, step, pick(["dot", "square"]));
      const stem = "".concat(who, " builds a pattern. Each step adds another row. ").concat(seq.join(", "), ", how many in the next step?");
      return q(
        stem,
        vis,
        numChoices(ans, [ans + step, ans - 1, ans + 1, seq[shown2 - 1] + step - 1].filter((x) => x !== ans), 1, 60),
        "Compare each step with the one before it to find how much the pattern grows every time. Then add that same growth once more onto the last step you can see.",
        stem
      );
    }
    if (t === 5) {
      const sets = [["🔴", "🔵"], ["🟡", "🟢"], ["🚀", "🌙"], ["🐶", "🐱"], ["🏀", "🎾"]];
      const [x, y] = pick(sets);
      const shape = rint(1, 3);
      let unit, other1, other2, other3;
      if (shape === 1) {
        unit = x + y;
        other1 = x + x;
        other2 = x + y + y;
        other3 = y + x + x;
      } else if (shape === 2) {
        unit = x + y + y;
        other1 = x + y;
        other2 = y + y;
        other3 = x + x + y;
      } else {
        unit = x + x + y;
        other1 = x + y;
        other2 = x + x;
        other3 = x + y + y;
      }
      const strip = unit.repeat(3);
      return q(
        "Which part keeps repeating in this pattern?",
        '<span data-unit="'.concat(unit, '" style="display:inline-block;background:#fff;border:2px solid #D9E4F7;border-radius:14px;padding:10px 14px;font-size:30px;letter-spacing:4px;line-height:1.3">').concat(strip, "</span>"),
        mpChoices(unit, [other1, other2, other3]),
        "Read from the left and stop the moment the picture starts over again. Everything before that restart is the part that repeats, and it should fit into the strip perfectly with nothing left over.",
        "Look at the pattern. Which part keeps repeating?"
      );
    }
    const step6 = L === 1 ? pick([1, 2]) : pick([2, 3, 4, 5, 10]);
    const s6 = L === 1 ? rint(1, 12) : rint(1, 34);
    const seq6 = [s6, s6 + step6, s6 + step6 * 2, s6 + step6 * 3, s6 + step6 * 4];
    const idx = rint(1, 3);
    const ans6 = seq6[idx];
    const shown = seq6.map((v, i) => i === idx ? "__" : v).join(", ");
    return q(
      "Find the missing number.<br>".concat(shown),
      "",
      numChoices(ans6, [ans6 + 1, ans6 - 1, ans6 + step6, ans6 - step6].filter((x) => x > 0 && x !== ans6), 0, 90),
      "Work out the size of one jump using two numbers that are next to each other and not missing. Then jump that same amount to land on the blank.",
      "Find the missing number. ".concat(seq6.map((v, i) => i === idx ? "blank" : v).join(", "), ".")
    );
  }
  const PF_EMOJI = [
    ["🏀", "basketball"],
    ["🚀", "rocket"],
    ["🌙", "moon"],
    ["🐶", "dog"],
    ["🐱", "cat"],
    ["🍎", "apple"],
    ["🌸", "flower"],
    ["🐟", "fish"],
    ["🌟", "star"],
    ["🎾", "tennis ball"],
    ["🚗", "car"],
    ["🐸", "frog"]
  ];
  const PF_ORD = [
    "",
    "first",
    "second",
    "third",
    "fourth",
    "fifth",
    "sixth",
    "seventh",
    "eighth",
    "ninth",
    "tenth",
    "eleventh",
    "twelfth",
    "thirteenth",
    "fourteenth",
    "fifteenth",
    "sixteenth"
  ];
  const PF_UNITS = { 1: ["01", "001"], 2: ["012", "011", "001", "0011"], 3: ["011", "0011", "012", "0012", "0122"] };
  function genPatternFar(L) {
    const step = L === 1 || L === 2 || L === 3 ? L : 2;
    const bag = shuffle(PF_EMOJI.slice());
    const e = bag.slice(0, 4);
    const shape = pick(PF_UNITS[step]);
    const unit = shape.split("").map((i) => e[+i][0]);
    const len = unit.length;
    const shown = [];
    for (let i = 0; i < len * 2; i++) shown.push(unit[i % len]);
    const lo = len * 2 + 1, hi = step === 1 ? 10 : step === 2 ? 12 : 16;
    const pos = rint(Math.max(lo, step === 3 ? 10 : lo), Math.max(lo, hi));
    const ans = unit[(pos - 1) % len];
    const nm = (x) => {
      for (let i = 0; i < PF_EMOJI.length; i++) if (PF_EMOJI[i][0] === x) return PF_EMOJI[i][1];
      return "picture";
    };
    const inUnit = [];
    unit.forEach((u) => {
      if (inUnit.indexOf(u) < 0) inUnit.push(u);
    });
    const wrongs = inUnit.filter((u) => u !== ans).concat([e[3][0]]);
    const strip = '<span style="display:inline-block;background:#fff;border:2px solid #D9E4F7;border-radius:14px;padding:10px 14px;font-size:30px;letter-spacing:4px;line-height:1.3">' + shown.join("") + '</span><div style="font:600 13px system-ui;color:#8A97AD;margin-top:6px">the pattern keeps going the same way</div>';
    const say = shown.map(nm).join(", ");
    return q(
      "What will the ".concat(PF_ORD[pos], " picture be?"),
      strip,
      mpChoices(ans, shuffle(wrongs), Math.min(4, wrongs.length + 1)),
      "Find the part that repeats first. Here it is ".concat(len, " pictures long: ").concat(unit.map(nm).join(", "), ". ") + "That means picture ".concat(len, " ends the first turn, picture ").concat(len * 2, " ends the second turn, and so on. ") + "Count on in ".concat(len, "s until you get near ").concat(pos, ", then walk the last few one at a time."),
      "Here is the pattern. ".concat(say, ", and it keeps going the same way. What will the ").concat(PF_ORD[pos], " picture be?")
    );
  }
  function genMachineTable(L) {
    const step = L === 1 || L === 2 || L === 3 ? L : 2;
    const up = step === 1 ? true : rint(0, 1) === 1;
    const d = step === 1 ? pick([1, 2, 5]) : step === 2 ? pick([2, 3, 4, 5, 10]) : pick([2, 3, 4, 5, 6, 10, 20]);
    const cap2 = step === 1 ? 20 : step === 2 ? 50 : 99;
    const lo = up ? 1 : d + 1, hi = up ? Math.max(lo + 3, cap2 - d) : cap2;
    const ins = [];
    let guard = 0;
    while (ins.length < 4 && guard++ < 300) {
      const v = rint(lo, hi);
      if (ins.indexOf(v) < 0 && (up ? v + d <= cap2 : v - d >= 0)) ins.push(v);
    }
    while (ins.length < 4) ins.push(lo + ins.length);
    const outOf = (v) => up ? v + d : v - d;
    const ruleTxt = (up ? "Add " : "Subtract ") + d;
    const askRule = step === 1 ? false : rint(1, 3) === 1 ? false : rint(0, 1) === 1;
    const rows = (hideLast) => '<table style="border-collapse:collapse;margin:6px auto;font:700 17px system-ui;color:#1B2A4A"><tr><th style="border:2px solid #D9E4F7;padding:5px 16px;background:#EEF3FB">In</th><th style="border:2px solid #D9E4F7;padding:5px 16px;background:#EEF3FB">Out</th></tr>' + ins.map((v, i) => '<tr><td style="border:2px solid #D9E4F7;padding:5px 16px;text-align:center">' + v + '</td><td style="border:2px solid #D9E4F7;padding:5px 16px;text-align:center">' + (hideLast && i === 3 ? "<b>?</b>" : outOf(v)) + "</td></tr>").join("") + "</table>";
    if (askRule) {
      const w = [(up ? "Subtract " : "Add ") + d, (up ? "Add " : "Subtract ") + (d + 1)];
      if (d - 1 >= 1) w.push((up ? "Add " : "Subtract ") + (d - 1));
      w.push((up ? "Add " : "Subtract ") + (d + 2));
      const tbl = ins.slice(0, 3);
      const three = '<table style="border-collapse:collapse;margin:6px auto;font:700 17px system-ui;color:#1B2A4A"><tr><th style="border:2px solid #D9E4F7;padding:5px 16px;background:#EEF3FB">In</th><th style="border:2px solid #D9E4F7;padding:5px 16px;background:#EEF3FB">Out</th></tr>' + tbl.map((v) => '<tr><td style="border:2px solid #D9E4F7;padding:5px 16px;text-align:center">' + v + '</td><td style="border:2px solid #D9E4F7;padding:5px 16px;text-align:center">' + outOf(v) + "</td></tr>").join("") + "</table>";
      const mi = pick(MACH_FRAMES);
      const spoken2 = mi + " " + tbl.map((v) => v + " goes in and " + outOf(v) + " comes out.").join(" ") + " What is the rule?";
      return q(
        mi + " What is the rule?",
        three,
        mpChoices(ruleTxt, w),
        "Take one row at a time and ask what had to happen to the In number to make the Out number. " + (up ? "The Out number is bigger every time, so the machine adds. " : "The Out number is smaller every time, so the machine takes away. ") + "Work out the size of the change on the first row, then check that the very same change works on the other two rows as well.",
        spoken2
      );
    }
    const v3 = ins[3], ans = outOf(v3);
    const mi2 = pick(MACH_FRAMES);
    const spoken = mi2 + " " + ins.slice(0, 3).map((v) => v + " goes in and " + outOf(v) + " comes out.").join(" ") + " If " + v3 + " goes in, what comes out?";
    return q(
      mi2 + " If ".concat(v3, " goes in, what comes out?"),
      rows(true),
      numChoices(ans, [v3, ans + 1, ans - 1, up ? v3 - d : v3 + d].filter((x) => x >= 0 && x !== ans), 0, 99),
      "Use the rows that are already filled in to work out what the machine does, " + (up ? "then do that same adding to the last In number. " : "then do that same taking away to the last In number. ") + "Check your rule on all three finished rows before you trust it.",
      spoken
    );
  }
  function fmtN(n) {
    let x = String(Math.abs(n)), out = "";
    while (x.length > 3) {
      out = "," + x.slice(-3) + out;
      x = x.slice(0, -3);
    }
    return (n < 0 ? "-" : "") + x + out;
  }
  function sayN(n) {
    return n < 0 ? "negative " + fmtN(Math.abs(n)) : fmtN(n);
  }
  const FRAC_DEN_WORD = { 2: "half", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth", 8: "eighth", 10: "tenth", 12: "twelfth", 100: "hundredth" };
  function fracSay(a, b) {
    const w = FRAC_DEN_WORD[b] || "over " + b;
    if (FRAC_DEN_WORD[b]) return a === 1 ? "one " + w : sayN(a) + " " + (w === "half" ? "halve" : w) + "s";
    return sayN(a) + " over " + sayN(b);
  }
  function decSay(x) {
    const t = String(x);
    if (t.indexOf(".") < 0) return sayN(+t);
    const [wh, fr] = t.split(".");
    return sayN(+wh) + " point " + fr.split("").map((d) => d === "0" ? "zero" : sayN(+d)).join(" ");
  }
  function fracBarSVG(num, den, opts) {
    opts = opts || {};
    const W = 272, H = 52, pad = 6, cw = (W - 2 * pad) / den;
    let cells = "";
    for (let i = 0; i < den; i++) {
      cells += '<rect x="' + MG_r(pad + i * cw) + '" y="10" width="' + MG_r(cw) + '" height="32" fill="' + (i < num ? opts.fill || MG_BLUE : "#fff") + '" stroke="' + MG_INK + '" stroke-width="2"/>';
    }
    return MG_svg(W, H, cells, 300);
  }
  function fracLineSVG(den, markNum) {
    const W = 300, H = 64, x0 = 18, x1 = 282;
    let b = '<line x1="' + x0 + '" y1="38" x2="' + x1 + '" y2="38" stroke="' + MG_INK + '" stroke-width="2.5"/>';
    for (let i = 0; i <= den; i++) {
      const x = MG_r(x0 + (x1 - x0) * i / den);
      b += '<line x1="' + x + '" y1="31" x2="' + x + '" y2="45" stroke="' + MG_INK + '" stroke-width="2"/>';
      if (i === 0) b += MG_txt(x, 58, "0", 13, MG_INK, 700, "middle");
      if (i === den) b += MG_txt(x, 58, "1", 13, MG_INK, 700, "middle");
    }
    if (markNum != null) {
      const x = MG_r(x0 + (x1 - x0) * markNum / den);
      b += '<path d="M' + x + ' 24 l-6 -10 h12 z" fill="' + MG_RED + '"/>';
    }
    return MG_svg(W, H, b, 320);
  }
  function intLineSVG(lo, hi, mark) {
    const W = 300, H = 60, x0 = 16, x1 = 284, n = hi - lo;
    let b = '<line x1="' + x0 + '" y1="34" x2="' + x1 + '" y2="34" stroke="' + MG_INK + '" stroke-width="2.5"/>';
    for (let v = lo; v <= hi; v++) {
      const x = MG_r(x0 + (x1 - x0) * (v - lo) / n);
      b += '<line x1="' + x + '" y1="28" x2="' + x + '" y2="40" stroke="' + MG_INK + '" stroke-width="2"/>';
      if (v === 0 || v === lo || v === hi || v === mark) b += MG_txt(x, 54, String(v), 12, v === mark ? MG_RED : MG_INK, 700, "middle");
    }
    if (mark != null) {
      const x = MG_r(x0 + (x1 - x0) * (mark - lo) / n);
      b += '<circle cx="' + x + '" cy="34" r="6" fill="' + MG_RED + '" opacity="0.85"/>';
    }
    return MG_svg(W, H, b, 320);
  }
  const NK_EMO = [
    ["🚀", "rocket", "rockets"],
    ["⭐", "star", "stars"],
    ["🍎", "apple", "apples"],
    ["🐶", "puppy", "puppies"],
    ["⚽", "ball", "balls"],
    ["🐟", "fish", "fish"]
  ];
  function genNumK() {
    const t = rint(1, 5);
    if (t === 5) {
      const start = rint(3, 6);
      const seq = [start, start - 1, start - 2];
      return q(
        "Count backward. " + seq.join(", ") + ", what comes next?",
        "",
        numChoices(start - 3, [start - 4 >= 0 ? start - 4 : start + 1, start - 2, start], 0, 8),
        "Counting backward means each number is one less. After " + (start - 2) + " comes " + (start - 3) + ".",
        "Count backward with me. " + seq.join(", ") + ". What number comes next?"
      );
    }
    const [e, one, many] = pick(NK_EMO);
    if (t === 1) {
      const n2 = rint(1, 10);
      return q(
        "Count. How many " + many + "?",
        '<div style="font-size:' + (n2 > 6 ? 26 : 34) + 'px;letter-spacing:5px">' + e.repeat(n2) + "</div>",
        numChoices(n2, [n2 + 1, n2 - 1, n2 + 2], 0, 12),
        "Touch each one as you count. Say one number for each " + one + ", and the last number you say is how many there are.",
        "Count the " + many + ". How many do you see?"
      );
    }
    if (t === 2) {
      const a = rint(1, 5);
      let b = rint(1, 5);
      while (b === a) b = rint(1, 5);
      const [e2, , many2] = pick(NK_EMO.filter((x) => x[0] !== e));
      const Q = q(
        "Which group has MORE?",
        '<div style="font-size:30px;letter-spacing:5px">' + e.repeat(a) + '</div><div style="font-size:30px;letter-spacing:5px;margin-top:6px">' + e2.repeat(b) + "</div>",
        [{ label: "The " + many, correct: a > b }, { label: "The " + many2, correct: b > a }],
        "Count each group. " + sayN(a) + " and " + sayN(b) + ". The bigger count is the group with more.",
        "Look at both groups. Which group has more?"
      );
      return Q;
    }
    if (t === 3) {
      const n2 = rint(1, 5);
      return q(
        "Which number tells how many?",
        '<div style="font-size:34px;letter-spacing:6px">' + e.repeat(n2) + "</div>",
        numChoices(n2, [n2 + 1, n2 - 1, n2 + 2], 0, 7),
        "Count out loud, one number for each " + one + ". The number you end on is the answer.",
        "Count the " + many + ". Which number tells how many?"
      );
    }
    const n = rint(1, 4);
    return q(
      (n === 1 ? "Here is " : "Here are ") + sayN(n) + " " + (n === 1 ? one : many) + ". How many is one more?",
      '<div style="font-size:34px;letter-spacing:6px">' + e.repeat(n) + "</div>",
      numChoices(n + 1, [n, n + 2, n - 1], 0, 7),
      "One more means the next number you say when you count. After " + sayN(n) + " comes " + sayN(n + 1) + ".",
      (n === 1 ? "Here is " : "Here are ") + sayN(n) + " " + (n === 1 ? one : many) + ". How many is one more than " + sayN(n) + "?"
    );
  }
  const PV_NAMES = ["ones", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands", "millions"];
  function genPVUp(B) {
    const t = rint(1, 3);
    if (t === 1) {
      const places = B === 3 ? 3 : rint(4, 6);
      let digs = [];
      for (let i = 0; i <= places; i++) digs.push(i === places ? rint(1, 9) : rint(0, 9));
      const pi2 = rint(1, places);
      if (digs[pi2] === 0) digs[pi2] = rint(1, 9);
      const n = +digs.slice().reverse().join("");
      const d2 = digs[pi2], val = d2 * Math.pow(10, pi2);
      return q(
        "What is the value of the " + d2 + " in " + fmtN(n) + "?",
        "",
        numChoices(val, [d2, d2 * Math.pow(10, pi2 - 1), d2 * Math.pow(10, pi2 + 1), val + d2], 0, 9e6),
        "Find which place the " + d2 + " sits in. It is in the " + PV_NAMES[pi2] + " place, and a " + d2 + " there is worth " + fmtN(val) + ". The same digit is worth ten times more each place it moves to the left.",
        "What is the value of the digit " + d2 + " in the number " + sayN(n) + "?"
      );
    }
    if (t === 2) {
      const places = B === 3 ? rint(2, 3) : rint(3, 6);
      let digs = [];
      for (let i = 0; i <= places; i++) digs.push(i === places ? rint(1, 9) : rint(0, 9));
      const pi2 = rint(0, places);
      if (digs[pi2] === 0) digs[pi2] = rint(1, 9);
      for (let i = 0; i <= places; i++) if (i !== pi2 && digs[i] === digs[pi2]) digs[i] = (digs[i] + 1) % 10;
      if (digs[places] === 0) digs[places] = 1;
      const n = +digs.slice().reverse().join("");
      const wrong = [pi2 - 1, pi2 + 1, pi2 + 2].filter((x) => x >= 0 && x <= places).map((x) => PV_NAMES[x]);
      return q(
        "In " + fmtN(n) + ", which place is the " + digs[pi2] + " in?",
        "",
        choicesFrom(PV_NAMES[pi2], wrong),
        "Start at the ones place on the right and name each place as you move left: " + PV_NAMES.slice(0, Math.min(places + 1, 5)).join(", ") + ". Stop when you reach the " + digs[pi2] + ".",
        "In the number " + sayN(n) + ", which place is the digit " + digs[pi2] + " in?"
      );
    }
    if (B === 3) {
      const h = rint(1, 9), te = rint(1, 9), o = rint(1, 9);
      const n = h * 100 + te * 10 + o;
      const key = h * 100 + " + " + te * 10 + " + " + o;
      return q(
        "Which shows " + fmtN(n) + " in expanded form?",
        "",
        choicesFrom(key, [h + " + " + te + " + " + o, h * 100 + " + " + te + " + " + o, h * 10 + " + " + te * 10 + " + " + o]),
        "Expanded form pulls the number apart by place: the " + h + " is " + h * 100 + ", the " + te + " is " + te * 10 + ", and the " + o + " is just " + o + ". Put plus signs between the parts.",
        "Which answer shows " + sayN(n) + " in expanded form? The choices are written on the screen."
      );
    }
    const d = rint(2, 9);
    const pi = rint(1, B === 4 ? 4 : 5);
    const small = d * Math.pow(10, pi - 1), big = d * Math.pow(10, pi);
    return q(
      "A " + d + " in the " + PV_NAMES[pi] + " place is worth how many times as much as a " + d + " in the " + PV_NAMES[pi - 1] + " place?",
      "",
      numChoices(10, [100, d, 2], 1, 1e3),
      "Each place is worth ten times the place to its right. A " + d + " in the " + PV_NAMES[pi] + " place is " + fmtN(big) + ", and in the " + PV_NAMES[pi - 1] + " place it is " + fmtN(small) + ". " + fmtN(big) + " is ten times " + fmtN(small) + ".",
      "A " + d + " in the " + PV_NAMES[pi] + " place is worth how many times as much as a " + d + " in the " + PV_NAMES[pi - 1] + " place?"
    );
  }
  function genRoundUp(B) {
    if (B >= 5 && rint(0, 1)) {
      const wh = rint(2, 89), te = rint(1, 9), hu = rint(1, 9);
      const x = wh + te / 10 + hu / 100;
      const xs = wh + "." + te + hu;
      const toTenth = Math.round(x * 10) / 10;
      return q(
        "Round " + xs + " to the nearest tenth.",
        "",
        choicesFrom(String(toTenth), [String(Math.round(x)), String((toTenth * 10 + (hu >= 5 ? -1 : 1)) / 10), xs]),
        "Look one place past the tenths, at the hundredths digit. It is " + hu + ". " + (hu >= 5 ? "Five or more rounds the tenths digit up one." : "Less than five keeps the tenths digit the same."),
        "Round " + decSay(xs) + " to the nearest tenth."
      );
    }
    const unit = B === 3 ? pick([10, 100]) : pick([10, 100, 1e3, B >= 4 ? 1e4 : 1e3]);
    const lo = unit === 10 ? 12 : unit === 100 ? 120 : unit === 1e3 ? 1200 : 12e3;
    let n = rint(lo, unit === 10 ? 97 : unit === 100 ? 970 : unit === 1e3 ? 9700 : 97e3);
    if (n % unit === 0) n += rint(1, unit - 1);
    if (Math.abs(n % unit - unit / 2) < 1) n += 2;
    const down = n - n % unit, up = down + unit;
    const key = n % unit >= unit / 2 ? up : down;
    const uname = unit === 10 ? "ten" : unit === 100 ? "hundred" : unit === 1e3 ? "thousand" : "ten thousand";
    return q(
      "Round " + fmtN(n) + " to the nearest " + uname + ".",
      "",
      numChoices(key, [key === up ? down : up, key + unit, key - unit], 0, 12e4),
      fmtN(n) + " sits between " + fmtN(down) + " and " + fmtN(up) + ". Find the halfway point, " + fmtN(down + unit / 2) + ", and ask which side " + fmtN(n) + " is on. It is closer to " + fmtN(key) + ".",
      "Round " + sayN(n) + " to the nearest " + uname + "."
    );
  }
  function genCompareUp(B) {
    const t = rint(1, 3);
    if (t === 1 || B === 3) {
      const digits2 = B === 3 ? rint(3, 4) : B === 4 ? rint(4, 6) : 6;
      const base2 = Math.pow(10, digits2 - 1);
      const pos = Math.pow(10, rint(1, digits2 - 2));
      const a2 = rint(base2 + 4 * pos, base2 * 10 - 1 - 4 * pos);
      let b = a2 + pick([-1, 1]) * pos * rint(1, 4);
      if (b === a2) b = a2 + pos;
      const big = Math.max(a2, b), small = Math.min(a2, b);
      return q(
        "Which sign makes this true?<br><b>" + fmtN(a2) + " &#9633; " + fmtN(b) + "</b>",
        "",
        choicesFrom(a2 > b ? ">" : "<", ["=", a2 > b ? "<" : ">"]),
        "Both numbers have the same number of digits, so compare place by place from the left. The first place where the digits differ decides it: " + fmtN(big) + " is greater than " + fmtN(small) + ".",
        "Which sign makes this true? " + sayN(a2) + ", blank, " + sayN(b) + ". The signs are on the screen."
      );
    }
    if (t === 2 && B >= 5) {
      const sets = [
        { list: ["0.3", "1/2", "0.75"], key: "0.3, 1/2, 0.75", say: "zero point three, one half, and zero point seven five" },
        { list: ["1/4", "0.5", "4/5"], key: "1/4, 0.5, 4/5", say: "one fourth, zero point five, and four fifths" },
        { list: ["0.2", "2/5", "0.9"], key: "0.2, 2/5, 0.9", say: "zero point two, two fifths, and zero point nine" },
        { list: ["1/5", "0.35", "3/4"], key: "1/5, 0.35, 3/4", say: "one fifth, zero point three five, and three fourths" }
      ];
      const it = pick(sets);
      const rev = it.list.slice().reverse().join(", ");
      const swap = [it.list[1], it.list[0], it.list[2]].join(", ");
      const swap2 = [it.list[0], it.list[2], it.list[1]].join(", ");
      return q(
        "Put these in order from least to greatest: " + it.list.slice().sort(() => Math.random() - 0.5).join(", "),
        "",
        choicesFrom(it.key, [rev, swap, swap2]),
        "Turn everything into the same kind of number. Tenths and hundredths work well: turn each fraction into a decimal, then line them up.",
        "Put these in order from least to greatest: " + it.say + ". The orders are written on the screen."
      );
    }
    const digits = B === 4 ? 5 : 6;
    const base = Math.pow(10, digits - 1);
    const a = rint(base + 5 * Math.pow(10, digits - 3), base * 10 - 1 - 3 * Math.pow(10, digits - 2));
    const opts = [a, a + Math.pow(10, digits - 2) * rint(1, 3), a - Math.pow(10, digits - 3) * rint(1, 5), a + rint(10, 90)];
    const uniq = [...new Set(opts)].slice(0, 4);
    while (uniq.length < 4) uniq.push(uniq[uniq.length - 1] + 7);
    const key = Math.max.apply(null, uniq);
    return q(
      "Which number is the greatest?",
      "",
      uniq.map((v) => ({ label: fmtN(v), correct: v === key })).sort(() => Math.random() - 0.5),
      "All the numbers have " + digits + " digits, so compare from the left, place by place. The first place where they differ picks the winner.",
      "Which number is the greatest? The numbers are written on the screen."
    );
  }
  function genFracNum(B) {
    const t = B === 3 ? rint(1, 3) : rint(2, 5);
    if (t === 1) {
      const den = pick([2, 3, 4, 6, 8]);
      const num = rint(1, den - 1);
      const wrongs = [den + "/" + num, (num === 1 ? num + 1 : num - 1) + "/" + den, num + "/" + (den === 2 ? 4 : den - 1)].filter((w) => w !== num + "/" + den);
      return q(
        "What fraction of the bar is shaded?",
        fracBarSVG(num, den),
        choicesFrom(num + "/" + den, wrongs),
        "The bottom number counts the equal parts in the whole bar: " + den + ". The top number counts the shaded parts: " + num + ". So the fraction is " + fracSay(num, den) + ".",
        "Look at the bar. What fraction of the bar is shaded?"
      );
    }
    if (t === 2) {
      const den = pick([2, 3, 4, 6, 8]);
      const num = rint(1, den - 1);
      return q(
        "What fraction does the arrow show?",
        fracLineSVG(den, num),
        choicesFrom(num + "/" + den, [den + "/" + num, (num === den - 1 ? num - 1 : num + 1) + "/" + den, num + "/" + (den + 2)]),
        "The line from 0 to 1 is cut into " + den + " equal jumps, so each jump is " + fracSay(1, den) + ". The arrow sits after " + sayN(num) + " jumps, at " + fracSay(num, den) + ".",
        "Look at the number line. What fraction does the arrow show?"
      );
    }
    if (t === 3) {
      const pairD = pick([[2, 3], [3, 4], [2, 4], [4, 8], [3, 6], [4, 6]]);
      const bigD = pairD[0], smallD = pairD[1];
      const Q = q(
        "Which is greater, 1/" + bigD + " or 1/" + smallD + "?",
        fracBarSVG(1, bigD) + fracBarSVG(1, smallD, { fill: MG_GRN }),
        choicesFrom("1/" + bigD, ["1/" + smallD, "They are equal"]),
        "Cutting a bar into more pieces makes each piece smaller. " + sayN(smallD) + " pieces means smaller pieces than " + sayN(bigD) + " pieces, so " + fracSay(1, bigD) + " is the bigger piece.",
        "Which is greater, " + fracSay(1, bigD) + " or " + fracSay(1, smallD) + "? Both bars are on the screen."
      );
      return Q;
    }
    if (t === 4) {
      const rows = [[1, 2, 2, 4], [1, 2, 3, 6], [1, 3, 2, 6], [2, 3, 4, 6], [1, 4, 2, 8], [3, 4, 6, 8], [2, 5, 4, 10], [1, 5, 2, 10]];
      const r = pick(rows);
      const key2 = r[2] + "/" + r[3];
      const wrongs = [r[2] + "/" + (r[3] + r[1]), r[2] + 1 + "/" + r[3], r[0] + "/" + r[3]].filter((w) => w !== key2);
      return q(
        "Which fraction is equal to " + r[0] + "/" + r[1] + "?",
        fracBarSVG(r[0], r[1]),
        choicesFrom(key2, wrongs),
        "Multiply the top and the bottom by the same number and the fraction keeps its value, because you cut every piece into the same number of smaller pieces. " + fracSay(r[0], r[1]) + " equals " + fracSay(r[2], r[3]) + ".",
        "Which fraction is equal to " + fracSay(r[0], r[1]) + "? The choices are written on the screen."
      );
    }
    const pairs = [[3, 4, 2, 3], [5, 8, 1, 2], [2, 5, 1, 2], [3, 8, 1, 4], [5, 6, 3, 4], [7, 10, 3, 5], [2, 3, 3, 5], [7, 8, 5, 6]];
    const pr = pick(pairs);
    const aBig = pr[0] / pr[1] > pr[2] / pr[3];
    const key = aBig ? pr[0] + "/" + pr[1] : pr[2] + "/" + pr[3];
    const other = aBig ? pr[2] + "/" + pr[3] : pr[0] + "/" + pr[1];
    return q(
      "Which fraction is greater, " + pr[0] + "/" + pr[1] + " or " + pr[2] + "/" + pr[3] + "?",
      "",
      choicesFrom(key, [other, "They are equal"]),
      "Compare each fraction to one half first, or give both the same bottom number. Written with a common denominator, " + fracSay(key.split("/")[0] * 1, key.split("/")[1] * 1) + " comes out bigger.",
      "Which fraction is greater, " + fracSay(pr[0], pr[1]) + " or " + fracSay(pr[2], pr[3]) + "?"
    );
  }
  function genDecNum(B) {
    const t = B === 4 ? rint(1, 3) : rint(2, 4);
    if (t === 1) {
      const n = rint(1, 9), d = pick([10, 100]);
      const dec = d === 10 ? "0." + n : n < 10 ? "0.0" + n : "0." + n;
      return q(
        "Which decimal equals " + n + "/" + d + "?",
        "",
        choicesFrom(dec, [d === 10 ? "0.0" + n : "0." + n, String(n), d === 10 ? n + ".0" : "0." + n + "0" !== dec ? "0." + n + "0" : String(n) + ".1"].filter((w) => w !== dec)),
        "The first place after the point counts tenths and the second counts hundredths. " + fracSay(n, d) + " written as a decimal is " + decSay(dec) + ".",
        "Which decimal equals " + fracSay(n, d) + "? The choices are written on the screen."
      );
    }
    if (t === 2) {
      const a2 = rint(1, 8);
      const x = "0." + a2, y = "0." + (a2 - 0) + rint(0, 4);
      const pairsList = B >= 5 ? [["0.4", "0.35"], ["0.5", "0.49"], ["0.62", "0.7"], ["0.8", "0.79"], ["0.31", "0.4"], ["0.245", "0.3"], ["0.52", "0.516"]] : [["0.4", "0.35"], ["0.5", "0.49"], ["0.62", "0.7"], ["0.8", "0.79"], ["0.31", "0.4"]];
      const prd = pick(pairsList);
      const key2 = +prd[0] > +prd[1] ? prd[0] : prd[1];
      const other = key2 === prd[0] ? prd[1] : prd[0];
      return q(
        "Which is greater, " + prd[0] + " or " + prd[1] + "?",
        "",
        choicesFrom(key2, [other, "They are equal"]),
        "More digits does not mean a bigger number. Line the decimals up at the point and compare place by place: tenths first, then hundredths. " + decSay(key2) + " wins in the first place where they differ.",
        "Which is greater, " + decSay(prd[0]) + " or " + decSay(prd[1]) + "?"
      );
    }
    if (t === 3) {
      const wh = rint(1, 9), te = rint(1, 9), hu = rint(1, 9);
      const xs2 = wh + "." + te + hu;
      const which = rint(0, 1);
      const digit = which ? hu : te;
      const key2 = which ? digit + " hundredths" : digit + " tenths";
      return q(
        "In " + xs2 + ", what is the value of the " + digit + "?",
        "",
        choicesFrom(key2, [which ? digit + " tenths" : digit + " hundredths", digit + " ones", digit + " " + (which ? "thousandths" : "ones")]),
        "The first place after the point is tenths, the second is hundredths. Count the places to find where the " + digit + " lives.",
        "In the number " + decSay(xs2) + ", what is the value of the digit " + digit + "?"
      );
    }
    const a = rint(1, 9), bq = rint(0, 9), c = rint(1, 9);
    const xs = "0." + a + bq + c;
    const key = c + " thousandths";
    return q(
      "In " + xs + ", what is the value of the last digit, the " + c + "?",
      "",
      choicesFrom(key, [c + " hundredths", c + " tenths", c + " thousands"]),
      "After the point the places go tenths, hundredths, thousandths. The " + c + " sits third after the point, so it counts thousandths.",
      "In the number " + decSay(xs) + ", what is the value of the last digit, the " + c + "?"
    );
  }
  const PRIMES_TO_30 = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
  function genFactors(B) {
    const t = rint(1, 3);
    if (t === 1) {
      const n = pick([12, 18, 20, 24, 28, 30, 36]);
      const facs = [];
      for (let i = 1; i <= n; i++) if (n % i === 0) facs.push(i);
      const key = pick(facs.filter((f) => f > 1 && f < n));
      const nonfacs = [];
      for (let i = 2; i < n; i++) if (n % i !== 0) nonfacs.push(i);
      const wrongs2 = [];
      while (wrongs2.length < 3) {
        const w = pick(nonfacs);
        if (wrongs2.indexOf(w) < 0) wrongs2.push(w);
      }
      return q(
        "Which number is a factor of " + n + "?",
        "",
        choicesFrom(String(key), wrongs2.map(String)),
        "A factor divides the number with nothing left over. Test each choice: does it go into " + n + " evenly? " + key + " works because " + key + " times " + n / key + " is exactly " + n + ".",
        "Which number is a factor of " + sayN(n) + "?"
      );
    }
    if (t === 2) {
      const base = rint(3, 9);
      const key = base * rint(3, 9);
      const wrongs2 = [key + 1, key - 1, base * 10 + rint(1, base - 1)].filter((w) => w % base !== 0);
      return q(
        "Which number is a multiple of " + base + "?",
        "",
        choicesFrom(String(key), wrongs2.map(String)),
        "Multiples of " + base + " are what you land on when you skip count by " + base + ". Check each choice by dividing: " + key + " divided by " + base + " comes out even.",
        "Which number is a multiple of " + sayN(base) + "?"
      );
    }
    const prime = pick(PRIMES_TO_30.slice(B >= 5 ? 2 : 0));
    const comps = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 21, 22, 25, 26, 27];
    const wrongs = [];
    while (wrongs.length < 3) {
      const w = pick(comps);
      if (wrongs.indexOf(w) < 0) wrongs.push(w);
    }
    return q(
      "Which of these numbers is prime?",
      "",
      choicesFrom(String(prime), wrongs.map(String)),
      "A prime number has exactly two factors, one and itself. Each wrong choice can be split into a multiplication of two smaller numbers, but " + prime + " cannot.",
      "Which of these numbers is prime?"
    );
  }
  function genNegExp(B) {
    const t = rint(1, 3);
    if (t === 1) {
      const m = rint(-5, -1);
      return q(
        "What number does the dot show?",
        intLineSVG(-6, 6, m),
        numChoices(m, [-m, m - 1, m + 1], -8, 8),
        "Numbers to the left of zero are negative. Count the jumps from zero going left: " + Math.abs(m) + " jumps lands on " + sayN(m) + ".",
        "Look at the number line. What number does the dot show?"
      );
    }
    if (t === 2) {
      const a = rint(-7, -1);
      let b = rint(-7, 2);
      while (b === a) b = rint(-7, 2);
      const key = Math.max(a, b);
      return q(
        "Which is greater, " + sayN(a).replace("negative ", "-") + " or " + sayN(b).replace("negative ", "-") + "?",
        "",
        choicesFrom(String(key), [String(Math.min(a, b)), "They are equal"]),
        "On the number line, greater always means farther to the right. " + sayN(key) + " sits to the right of " + sayN(Math.min(a, b)) + ", even though " + sayN(Math.min(a, b)) + " might look bigger without its sign.",
        "Which is greater, " + sayN(a) + " or " + sayN(b) + "?"
      );
    }
    const base = pick([2, 3, 4, 5, 10]);
    const ex = base === 10 ? rint(2, 4) : base <= 3 ? rint(2, 3) : 2;
    const val = Math.pow(base, ex);
    return q(
      "What is " + base + "<sup>" + ex + "</sup>?",
      "",
      numChoices(val, [base * ex, base + ex, Math.pow(base, ex - 1)], 1, 12e3),
      "The small raised number counts how many times to multiply the base by itself. " + base + " to the power of " + ex + " means " + Array(ex).fill(base).join(" times ") + ", which is " + fmtN(val) + ".",
      "What is " + sayN(base) + " to the power of " + sayN(ex) + "?"
    );
  }
  function genOpsK() {
    const [e, one, many] = pick(NK_EMO);
    if (rint(0, 1)) {
      const a2 = rint(1, 3), b2 = rint(1, 5 - a2);
      return q(
        "Count them all. " + sayN(a2) + " and " + sayN(b2) + " more. How many?",
        '<div style="font-size:32px;letter-spacing:5px">' + e.repeat(a2) + ' <b style="font-size:22px">+</b> ' + e.repeat(b2) + "</div>",
        numChoices(a2 + b2, [a2 + b2 - 1, a2 + b2 + 1, b2], 0, 7),
        "Count the first group, then keep counting through the second group without starting over. " + sayN(a2) + ", then " + Array.from({ length: b2 }, (_, i) => sayN(a2 + 1 + i)).join(", ") + ".",
        "Here are " + sayN(a2) + " " + (a2 === 1 ? one : many) + " and " + sayN(b2) + " more. Count them all. How many?"
      );
    }
    const a = rint(2, 5), b = rint(1, a - 1);
    return q(
      sayN(a) + " " + many + ". " + sayN(b) + " hop away. How many are left?",
      '<div style="font-size:32px;letter-spacing:5px">' + e.repeat(a - b) + '<span style="opacity:.25">' + e.repeat(b) + "</span></div>",
      numChoices(a - b, [a - b + 1, a - b - 1, a], 0, 7),
      "Taking away means counting what is still there. Cover the ones that left and count the rest.",
      sayN(a) + " " + many + ". " + sayN(b) + " hop away. How many are left?"
    );
  }
  function genMulDiv(B) {
    const t = rint(1, 4);
    if (t === 1) {
      const a = B === 3 ? rint(2, 9) : rint(3, 9), b = B === 3 ? rint(2, 9) : rint(3, 9);
      const useArray = B === 3 && rint(0, 1);
      return q(
        a + " × " + b + " = ?",
        useArray ? mpArraySVG(a, b, pick(["dot", "square"])) : "",
        numChoices(a * b, [a * b + a, a * b - b, a + b, a * (b + 1)], 1, 100),
        useArray ? "The picture shows " + a + " rows with " + b + " in each row. Skip count by " + b + ", one count for each row." : "Say the " + a + "s facts or the " + b + "s facts, whichever you know better. " + a + " groups of " + b + " makes " + a * b + ".",
        a + " times " + b + " equals what?"
      );
    }
    if (t === 2) {
      const b = rint(2, 9), ans = rint(2, 9), a = b * ans;
      return q(
        a + " ÷ " + b + " = ?",
        "",
        numChoices(ans, [ans + 1, ans - 1, b, a - b], 1, 90),
        "Division asks a multiplication question backwards: " + b + " times what makes " + a + "? The fact " + b + " × " + ans + " = " + a + " answers it.",
        a + " divided by " + b + " equals what?"
      );
    }
    if (t === 3) {
      const b = rint(2, 9), ans = rint(2, 9), a = b * ans;
      return q(
        "Find the missing number.<br><b>" + b + " × __ = " + a + "</b>",
        "",
        numChoices(ans, [ans + 1, ans - 1, a - b], 1, 90),
        "Ask: " + b + " times what number lands on " + a + "? Skip count by " + b + " until you reach " + a + " and count how many jumps it took.",
        b + " times what number equals " + a + "?"
      );
    }
    if (B === 3) {
      const a = rint(2, 9), tens = rint(2, 9) * 10;
      return q(
        a + " × " + tens + " = ?",
        "",
        numChoices(a * tens, [a * tens / 10, a * tens + 10, a * (tens + 10)], 1, 900),
        "Use the basic fact first: " + a + " × " + tens / 10 + " = " + a * tens / 10 + ". Then the answer is ten times that, because " + tens + " is ten times " + tens / 10 + ".",
        a + " times " + sayN(tens) + " equals what?"
      );
    }
    const times = rint(2, 6), small = rint(3, 9), big = times * small;
    const who = pick(MP_NAMES), who2 = pick(MP_NAMES.filter((x) => x !== who));
    const stem = who + " has " + small + " cards. " + who2 + " has " + times + " times as many. How many cards does " + who2 + " have?";
    return q(
      stem,
      "",
      numChoices(big, [small + times, big + small, big - small], 1, 60),
      "Times as many means multiply. " + times + " groups of " + small + " is " + big + ". Adding " + times + " would only give " + (small + times) + ", and that is the trap.",
      stem
    );
  }
  function genMultiOp(B) {
    const t = rint(1, 3);
    if (t === 1) {
      const a2 = B >= 5 ? rint(1212, 8978) : rint(123, 489), b2 = B >= 5 ? rint(1145, 7867) : rint(112, 398);
      if (rint(0, 1)) {
        return q(
          fmtN(a2) + " + " + fmtN(b2) + " = ?",
          "",
          numChoices(a2 + b2, [a2 + b2 - 100, a2 + b2 + 10, a2 + b2 - 10, a2 + b2 + 1e3], 1, 2e4),
          "Line the numbers up by place and add from the ones. Carry a ten or a hundred across when a column passes nine.",
          sayN(a2) + " plus " + sayN(b2) + " equals what?"
        );
      }
      const hi = Math.max(a2, b2), lo = Math.min(a2, b2);
      return q(
        fmtN(hi) + " - " + fmtN(lo) + " = ?",
        "",
        numChoices(hi - lo, [hi - lo + 10, hi - lo - 10, hi - lo + 100], 0, 2e4),
        "Line the numbers up by place and subtract from the ones, borrowing from the next place when a column comes up short.",
        sayN(hi) + " minus " + sayN(lo) + " equals what?"
      );
    }
    if (t === 2) {
      const a2 = B >= 5 ? rint(23, 89) : rint(12, 49), b2 = B >= 5 ? rint(12, 29) : rint(3, 9);
      return q(
        a2 + " × " + b2 + " = ?",
        "",
        numChoices(a2 * b2, [a2 * b2 + a2, a2 * b2 - b2, (a2 - 10) * b2 + 10], 1, 3e3),
        "Break " + a2 + " into " + Math.floor(a2 / 10) * 10 + " and " + a2 % 10 + ". Multiply each part by " + b2 + ", then add the two answers together. Splitting by place keeps the work honest.",
        a2 + " times " + b2 + " equals what?"
      );
    }
    const b = rint(3, 9), quo = B >= 5 ? rint(21, 98) : rint(12, 29), r = rint(1, b - 1);
    const a = b * quo + r;
    return q(
      a + " ÷ " + b + " = ?  Pick the answer with the remainder.",
      "",
      choicesFrom(quo + " R" + r, [quo + 1 + " R" + r, quo + " R" + (r === 1 ? b - 1 : r - 1), quo - 1 + " R" + r]).map((c) => ({ label: c.label, correct: c.correct, say: String(c.label).replace(/(\d+) R(\d+)/, "$1 remainder $2") })),
      "Find the biggest multiple of " + b + " that fits inside " + a + ". That is " + b + " × " + quo + " = " + b * quo + ". What is left over, " + r + ", is the remainder, and a remainder is always smaller than the divisor.",
      a + " divided by " + b + " equals what? Pick the answer with the remainder."
    );
  }
  function simplerForm(n, d) {
    let a = n, b = d;
    while (b) {
      const r = a % b;
      a = b;
      b = r;
    }
    if (a < 2) return "";
    return d / a === 1 ? " And " + n + "/" + d + " is the same as " + n / a + " whole" + (n / a === 1 ? "" : "s") + "." : " A simpler way to write " + n + "/" + d + " is " + n / a + "/" + d / a + ".";
  }
  function genFracOps(B) {
    const t = B === 4 ? rint(1, 2) : rint(1, 4);
    if (t === 1) {
      const den2 = pick([4, 5, 6, 8, 10]);
      const x = rint(1, den2 - 2), y = rint(1, den2 - 1 - x);
      const addQ = rint(0, 1);
      if (addQ) {
        return q(
          x + "/" + den2 + " + " + y + "/" + den2 + " = ?",
          fracBarSVG(x, den2),
          choicesFrom(x + y + "/" + den2, [x + y + "/" + den2 * 2, x * y + "/" + den2 !== x + y + "/" + den2 ? x * y + "/" + den2 : x + y + 1 + "/" + den2, x + y - 1 + "/" + den2]),
          "The pieces are the same size, " + (den2 === 2 ? "halve" : FRAC_DEN_WORD[den2]) + "s, so just add how many pieces you have: " + x + " plus " + y + " is " + (x + y) + ". The bottom number does not change, because the size of the pieces did not change." + simplerForm(x + y, den2),
          fracSay(x, den2) + " plus " + fracSay(y, den2) + " equals what?"
        );
      }
      const big = Math.max(x, y) + 1 < den2 ? Math.max(x, y) + rint(1, den2 - 1 - Math.max(x, y)) : den2 - 1;
      const small = rint(1, big - 1);
      return q(
        big + "/" + den2 + " - " + small + "/" + den2 + " = ?",
        "",
        choicesFrom(big - small + "/" + den2, [big - small + "/" + (den2 - den2 / 2 > 0 && den2 % 2 === 0 ? den2 / 2 : den2 * 2), big - small + 1 + "/" + den2, big + small + "/" + den2]),
        "Same size pieces again, so subtract the counts: " + big + " pieces take away " + small + " pieces leaves " + (big - small) + " pieces. The denominator stays " + den2 + "." + simplerForm(big - small, den2),
        fracSay(big, den2) + " minus " + fracSay(small, den2) + " equals what?"
      );
    }
    if (t === 2) {
      const den2 = pick([2, 3, 4, 5]);
      let w2 = rint(2, 5);
      while (w2 === den2) w2 = rint(2, 5);
      const n = rint(2, 4);
      const num = 1;
      const tot = w2;
      return q(
        w2 + " × 1/" + den2 + " = ?",
        "",
        choicesFrom(w2 + "/" + den2, [w2 + "/" + den2 * w2, "1/" + den2 * w2, w2 * den2 + "/" + den2]),
        w2 + " copies of " + fracSay(1, den2) + " is " + w2 + " pieces that are each one " + FRAC_DEN_WORD[den2] + ", so the answer is " + fracSay(w2, den2) + ". Multiply the top by the whole number and leave the bottom alone." + simplerForm(w2, den2),
        w2 + " times " + fracSay(1, den2) + " equals what?"
      );
    }
    if (t === 3) {
      const rows = [[1, 2, 1, 4, 3, 4], [1, 2, 1, 6, 4, 6], [1, 3, 1, 6, 3, 6], [1, 4, 1, 8, 3, 8], [1, 2, 1, 8, 5, 8], [1, 3, 2, 6, 4, 6], [3, 4, 1, 8, 7, 8], [1, 2, 3, 8, 7, 8]];
      const r = pick(rows);
      return q(
        r[0] + "/" + r[1] + " + " + r[2] + "/" + r[3] + " = ?",
        "",
        choicesFrom(r[4] + "/" + r[5], [r[0] + r[2] + "/" + (r[1] + r[3]), r[4] + 1 + "/" + r[5], r[0] + r[2] + "/" + r[3] !== r[4] + "/" + r[5] ? r[0] + r[2] + "/" + r[3] : r[4] - 1 + "/" + r[5]]),
        "The pieces are different sizes, so first rewrite " + fracSay(r[0], r[1]) + " as " + (r[3] === 2 ? "halve" : FRAC_DEN_WORD[r[3]]) + "s. Then the pieces match and you can add the counts. Adding tops and bottoms straight across is the trap answer." + simplerForm(r[4], r[5]),
        fracSay(r[0], r[1]) + " plus " + fracSay(r[2], r[3]) + " equals what?"
      );
    }
    if (rint(0, 1)) {
      const den2 = pick([2, 3, 4, 5]), w2 = den2 * rint(2, 5);
      const num = rint(1, den2 - 1);
      return q(
        "What is " + num + "/" + den2 + " of " + w2 + "?",
        "",
        numChoices(w2 * num / den2, [w2 / den2, w2 * num, w2 - den2], 1, 60),
        "Cut " + w2 + " into " + den2 + " equal groups: each group is " + w2 / den2 + ". Then take " + num + " of those groups. " + num + " groups of " + w2 / den2 + " is " + w2 * num / den2 + ".",
        "What is " + fracSay(num, den2) + " of " + sayN(w2) + "?"
      );
    }
    const den = pick([2, 3, 4]), w = rint(2, 4);
    return q(
      w + " ÷ 1/" + den + " = ?",
      "",
      numChoices(w * den, [w, den, w + den], 1, 30),
      "The question asks how many pieces of size " + fracSay(1, den) + " fit inside " + w + " wholes. Each whole holds " + den + " of them, so " + w + " wholes hold " + w * den + ".",
      w + " divided by " + fracSay(1, den) + " equals what?"
    );
  }
  function genDecOps(B) {
    const t = B === 4 ? 1 : rint(1, 3);
    if (t === 1) {
      const a = rint(125, 899) / 100, b = rint(105, 650) / 100;
      const add = rint(0, 1);
      const hi = Math.max(a, b), lo = Math.min(a, b);
      const ans2 = add ? Math.round((a + b) * 100) / 100 : Math.round((hi - lo) * 100) / 100;
      const shown = add ? "$" + a.toFixed(2) + " + $" + b.toFixed(2) : "$" + hi.toFixed(2) + " - $" + lo.toFixed(2);
      const w1 = Math.round((ans2 + 0.1) * 100) / 100, w2 = Math.round((ans2 - 0.1) * 100) / 100, w3 = Math.round((ans2 + 1) * 100) / 100;
      return q(
        shown + " = ?",
        "",
        choicesFrom("$" + ans2.toFixed(2), ["$" + w1.toFixed(2), "$" + w2.toFixed(2), "$" + w3.toFixed(2)]),
        "Line the amounts up at the decimal point so cents sit under cents and dollars under dollars, then " + (add ? "add" : "subtract") + " the way you would with whole numbers.",
        (add ? decSay(a.toFixed(2)) + " dollars plus " + decSay(b.toFixed(2)) : decSay(hi.toFixed(2)) + " dollars minus " + decSay(lo.toFixed(2))) + " dollars equals how much?"
      );
    }
    if (t === 2) {
      const tenths = rint(2, 9), w = rint(2, 9);
      const a = tenths / 10;
      const ans2 = Math.round(tenths * w) / 10;
      return q(
        a.toFixed(1) + " × " + w + " = ?",
        "",
        choicesFrom(String(ans2), [String(Math.round(a * w)), String(tenths * w), String(Math.round((ans2 + 0.4) * 10) / 10)].filter((x) => x !== String(ans2))),
        "Think of " + a.toFixed(1) + " as " + tenths + " tenths. " + tenths + " tenths times " + w + " is " + tenths * w + " tenths, and " + tenths * w + " tenths is " + ans2 + ".",
        decSay(a.toFixed(1)) + " times " + w + " equals what?"
      );
    }
    const base = rint(2, 9) + rint(1, 9) / 10;
    const mul = pick([10, 100]);
    const ans = Math.round(base * mul * 10) / 10;
    return q(
      base.toFixed(1) + " × " + mul + " = ?",
      "",
      choicesFrom(fmtN(ans), [fmtN(ans * 10), base.toFixed(1), String(Math.round(ans / 10 * 10) / 10)].filter((x) => x !== fmtN(ans))),
      "Multiplying by " + mul + " slides every digit " + (mul === 10 ? "one place" : "two places") + " up the place value chart, which looks like the decimal point moving " + (mul === 10 ? "one spot" : "two spots") + " to the right.",
      decSay(base.toFixed(1)) + " times " + sayN(mul) + " equals what?"
    );
  }
  function genWordUp(B) {
    const who = pick(MP_NAMES), who2 = pick(MP_NAMES.filter((x) => x !== who));
    const t = rint(1, 3);
    if (t === 1) {
      const g = rint(3, 6), per = rint(4, 9), extra = rint(5, 20);
      const add = rint(0, 1);
      const first = g * per, ans = add ? first + extra : Math.max(first - extra, 1);
      const stem2 = who + " packs " + g + " boxes with " + per + " books in each box" + (add ? ", then finds " + extra + " more books." : ", then gives away " + extra + " books.") + " How many books now?";
      return q(
        stem2,
        "",
        numChoices(ans, [first, add ? first - extra : first + extra, g * per + (add ? extra : -extra) + per], 1, 80),
        "Two steps hide in this problem. First the boxes: " + g + " boxes of " + per + " is " + first + ". Then " + (add ? "add the found books." : "take away the ones given away.") + " Stopping after step one is the trap.",
        stem2
      );
    }
    if (t === 2 && B >= 4) {
      const per = rint(3, 6), kids = per * rint(4, 8) + rint(1, per - 1);
      const full = Math.floor(kids / per), need = full + 1;
      const stem2 = "There are " + kids + " riders. Each boat holds " + per + ". How many boats are needed so everyone gets a seat?";
      return q(
        stem2,
        "",
        numChoices(need, [full, kids % per, need + 1], 1, 40),
        kids + " divided by " + per + " is " + full + " boats with " + kids % per + (kids % per === 1 ? " rider" : " riders") + " left standing. " + (kids % per === 1 ? "That rider still needs" : "Those riders still need") + " a boat, so round up to " + need + ". A remainder of people is not something you can drop.",
        stem2
      );
    }
    const a = B === 3 ? rint(26, 89) : rint(126, 489), b = B === 3 ? rint(12, a - 9) : rint(45, a - 30);
    const stem = who + " scored " + fmtN(a) + " points. " + who2 + " scored " + fmtN(b) + ". How many more points did " + who + " score?";
    return q(
      stem,
      "",
      numChoices(a - b, [a + b, a - b + 10, a - b - 10], 1, 1e3),
      "How many more is a comparison, and comparisons subtract. " + fmtN(a) + " minus " + fmtN(b) + " is " + fmtN(a - b) + ". Adding the two scores answers a different question, and that is the trap.",
      stem
    );
  }
  function genPatUp(B) {
    const t = rint(1, 3);
    if (t === 1) {
      const mul = rint(0, 1) === 1 || B === 3;
      const d = B === 3 ? curGrade() <= 2 ? pick([2, 5]) : pick([2, 3, 4, 5]) : pick([3, 4, 5, 6, 7]);
      const ins = [];
      let guard = 0;
      while (ins.length < 4 && guard++ < 200) {
        const v = mul ? rint(2, 9) : d * rint(2, 9);
        if (ins.indexOf(v) < 0) ins.push(v);
      }
      const outOf = (v) => mul ? v * d : v / d;
      const rows = ins.slice(0, 3).map((v) => v + " goes in and " + outOf(v) + " comes out.").join(" ");
      const v3 = ins[3], ans = outOf(v3);
      const tbl = '<table style="border-collapse:collapse;margin:6px auto;font:700 17px system-ui;color:#1B2A4A"><tr><th style="border:2px solid #D9E4F7;padding:5px 16px;background:#EEF3FB">In</th><th style="border:2px solid #D9E4F7;padding:5px 16px;background:#EEF3FB">Out</th></tr>' + ins.map((v, i) => '<tr><td style="border:2px solid #D9E4F7;padding:5px 16px;text-align:center">' + v + '</td><td style="border:2px solid #D9E4F7;padding:5px 16px;text-align:center">' + (i === 3 ? "<b>?</b>" : outOf(v)) + "</td></tr>").join("") + "</table>";
      const mi3 = pick(MACH_FRAMES);
      return q(
        mi3 + " If " + v3 + " goes in, what comes out?",
        tbl,
        numChoices(ans, [mul ? v3 + d : v3 - d, ans + 1, ans - 1], 1, 100),
        "Test the finished rows: each Out is the In " + (mul ? "times " : "divided by ") + d + ". Adding " + d + " fits none of the rows, and that is the trap. Apply the same rule to " + v3 + ".",
        mi3 + " " + rows + " If " + v3 + " goes in, what comes out?"
      );
    }
    if (t === 2) {
      if (B >= 5) {
        const a = rint(2, 6), b = rint(2, 6), c = rint(2, 5);
        const withParens = rint(0, 1);
        const key = withParens ? (a + b) * c : a + b * c;
        const trap = withParens ? a + b * c : (a + b) * c;
        const shown = withParens ? "(" + a + " + " + b + ") × " + c : a + " + " + b + " × " + c;
        return q(
          "What is " + shown + "?",
          "",
          numChoices(key, [trap, key + c, key - c], 1, 80),
          withParens ? "Parentheses go first. " + a + " plus " + b + " is " + (a + b) + ", then times " + c + " gives " + key + ". Ignoring the parentheses lands on " + trap + ", and that is the trap." : "Multiplication happens before addition even though it comes later in the line. " + b + " times " + c + " is " + b * c + ", then add " + a + ". Working left to right lands on " + trap + ", and that is the trap.",
          "What is " + (withParens ? "open parenthesis, " + a + " plus " + b + ", close parenthesis, times " + c : a + " plus " + b + " times " + c) + "?"
        );
      }
      const st = curGrade() <= 2 ? rint(2, 9) : rint(2, 5), mul = curGrade() <= 2 ? 2 : pick([2, 3]), addv = rint(1, 4);
      const seq = [st];
      for (let i = 0; i < 3; i++) seq.push(seq[seq.length - 1] * mul + (B === 3 ? 0 : addv));
      const nxt = seq[seq.length - 1] * mul + (B === 3 ? 0 : addv);
      return q(
        seq.join(", ") + ", ... What comes next?",
        "",
        numChoices(nxt, [seq[seq.length - 1] + (seq[seq.length - 1] - seq[seq.length - 2]), nxt + mul, nxt - mul], 1, 900),
        B === 3 ? "Each number is the one before it times " + mul + ". Check it on every pair of neighbors before you trust it, then multiply once more." : "Two things happen at every jump: times " + mul + ", then plus " + addv + ". Test the rule on every pair of neighbors, then run it one more time. Adding the last gap only works for patterns that grow by the same amount, and this one does not.",
        seq.join(", ") + ". What comes next?"
      );
    }
    if (B >= 4) {
      const useMul = B >= 5 && rint(0, 1);
      if (useMul) {
        const n = rint(3, 9), k = rint(3, 9);
        return q(
          "If n × " + n + " = " + n * k + ", what is n?",
          "",
          numChoices(k, [n, n * k - n, k + 1], 1, 90),
          "The letter n holds a hidden number. Ask: " + n + " times what makes " + n * k + "? Division finds it: " + n * k + " divided by " + n + " is " + k + ".",
          "If n times " + n + " equals " + n * k + ", what is n?"
        );
      }
      const add = rint(4, 9), tot = add + rint(5, 30);
      return q(
        "If n + " + add + " = " + tot + ", what is n?",
        "",
        numChoices(tot - add, [tot + add, tot - add + 1, tot - add - 1], 1, 60),
        "The letter n holds a hidden number. Undo the plus " + add + " by subtracting it from both sides: n is " + tot + " minus " + add + ".",
        "If n plus " + add + " equals " + tot + ", what is n?"
      );
    }
    return genPatternRule(3);
  }
  function genMeaUp(B) {
    const t = rint(1, 4);
    if (t === 1) {
      const h1 = rint(1, 10), m1 = pick([15, 20, 25, 30, 35, 40, 45, 50]);
      const addM = pick([25, 30, 35, 40, 45, 50]);
      let m2 = m1 + addM, h2 = h1;
      if (m2 < 60) {
        m2 = m1 + (60 - m1) + pick([5, 10, 15]);
      }
      if (m2 >= 60) {
        h2 = h1 + Math.floor(m2 / 60);
        m2 = m2 % 60;
      }
      const mins = (h2 - h1) * 60 + (m2 - m1);
      const fmt = (h, m) => h + ":" + (m < 10 ? "0" : "") + m;
      const sayT = (h, m) => h + " " + (m === 0 ? "o'clock" : m < 10 ? "oh " + m : m);
      return q(
        "A movie starts at " + fmt(h1, m1) + " and ends at " + fmt(h2, m2) + ". How long is it?",
        "",
        choicesFrom(mins + " minutes", [mins + 10 + " minutes", mins - 10 + " minutes", mins + 60 + " minutes"]),
        "Count up in friendly jumps. From " + fmt(h1, m1) + " to " + (h1 + 1) + ":00 is " + (60 - m1) + " minutes, then on to " + fmt(h2, m2) + " is " + m2 + " more. Together that is " + mins + " minutes.",
        "A movie starts at " + sayT(h1, m1) + " and ends at " + sayT(h2, m2) + ". How long is the movie in minutes?"
      );
    }
    if (t === 2) {
      const rowsBase = [
        ["feet", "inches", 12, rint(2, 9), "foot"],
        ["yards", "feet", 3, rint(2, 9), "yard"],
        ["meters", "centimeters", 100, rint(2, 9), "meter"],
        ["minutes", "seconds", 60, rint(2, 5), "minute"],
        ["hours", "minutes", 60, rint(2, 5), "hour"],
        ["kilograms", "grams", 1e3, rint(2, 4), "kilogram"],
        ["liters", "milliliters", 1e3, rint(2, 4), "liter"]
      ];
      const r = pick(B === 3 ? rowsBase.slice(0, 2).concat([rowsBase[4]]) : rowsBase);
      const ans = r[2] * r[3];
      return q(
        "How many " + r[1] + " are in " + r[3] + " " + r[0] + "?",
        "",
        numChoices(ans, [ans + r[2], ans - r[2], r[3] + r[2]], 1, 9e3),
        "One " + r[4] + " holds " + r[2] + " " + r[1] + ". " + r[3] + " of them hold " + r[3] + " times " + r[2] + ", which is " + fmtN(ans) + ". Going from a big unit to a small unit always multiplies.",
        "How many " + r[1] + " are in " + r[3] + " " + r[0] + "?"
      );
    }
    if (t === 3) {
      const L = rint(4, 12), W = rint(2, Math.min(9, L - 1));
      const wantArea = rint(0, 1);
      const grid = (function() {
        const cw = 18, pad = 6;
        let b = "";
        for (let y = 0; y < W; y++) for (let x = 0; x < L; x++)
          b += '<rect x="' + (pad + x * cw) + '" y="' + (pad + y * cw) + '" width="' + cw + '" height="' + cw + '" fill="#EAF1FF" stroke="' + MG_INK + '" stroke-width="1.4"/>';
        return MG_svg(L * cw + 2 * pad, W * cw + 2 * pad, b, 320);
      })();
      if (wantArea) {
        return q(
          "The rectangle is " + L + " units long and " + W + " units wide. What is its AREA?",
          grid,
          numChoices(L * W, [2 * (L + W), L + W, L * W + L], 1, 200),
          "Area counts the unit squares that cover the rectangle: " + L + " columns of " + W + " squares, so " + L + " times " + W + " is " + L * W + " square units. The perimeter, " + 2 * (L + W) + ", is the trap answer.",
          "The rectangle is " + L + " units long and " + W + " units wide. What is its area in square units?"
        );
      }
      return q(
        "The rectangle is " + L + " units long and " + W + " units wide. What is its PERIMETER?",
        grid,
        numChoices(2 * (L + W), [L * W, L + W, 2 * (L + W) + 2], 1, 200),
        "Perimeter walks the fence around the outside: two lengths and two widths. " + L + " plus " + W + " is " + (L + W) + ", doubled is " + 2 * (L + W) + " units. The area, " + L * W + ", is the trap answer.",
        "The rectangle is " + L + " units long and " + W + " units wide. What is its perimeter in units?"
      );
    }
    if (B >= 5 && rint(0, 1)) {
      const l = rint(2, 4), w = rint(2, 3), h = rint(2, 3);
      const vol = l * w * h;
      const cu = 16, ox = 30, oy = 18;
      let b = "";
      for (let z = h - 1; z >= 0; z--) for (let y = 0; y < w; y++) for (let x = 0; x < l; x++) {
        const px = ox + x * cu + y * 7, py = oy + (h - 1 - z) * cu + y * 5;
        b += '<rect x="' + px + '" y="' + py + '" width="' + cu + '" height="' + cu + '" fill="#DCE9FF" stroke="' + MG_INK + '" stroke-width="1.3"/>';
      }
      const vis = MG_svg(ox + l * cu + w * 7 + 16, oy + h * cu + w * 5 + 16, b, 300);
      return q(
        "The box is " + l + " cubes long, " + w + " cubes wide and " + h + " cubes tall. How many unit cubes fill it?",
        vis,
        numChoices(vol, [l * w, l + w + h, vol + l * w], 1, 60),
        "One layer holds " + l + " times " + w + ", which is " + l * w + " cubes. The box stacks " + h + " layers, so " + l * w + " times " + h + " is " + vol + " cubes. Counting one layer and stopping is the trap.",
        "The box is " + l + " cubes long, " + w + " cubes wide and " + h + " cubes tall. How many unit cubes fill the whole box?"
      );
    }
    if (B === 3) return genGraph(3);
    const marks = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5];
    const counts = {};
    const chosen = [];
    for (let i = 0; i < rint(7, 9); i++) {
      const m = pick(marks.slice(1, 6));
      counts[m] = (counts[m] || 0) + 1;
      chosen.push(m);
    }
    const sorted = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a - b);
    const most = sorted[0];
    if (sorted[1] && counts[sorted[1]] === counts[most]) counts[most]++;
    const fracName = (v) => {
      const map = { "0.25": "1/4", "0.5": "1/2", "0.75": "3/4", "1": "1", "1.25": "1 1/4", "1.5": "1 1/2" };
      return map[String(v)] || String(v);
    };
    const fracSayName = (v) => {
      const map = { "0.25": "one fourth", "0.5": "one half", "0.75": "three fourths", "1": "one", "1.25": "one and one fourth", "1.5": "one and one half" };
      return map[String(v)] || String(v);
    };
    const W2 = 300, x0 = 24, x1 = 276;
    let b2 = '<line x1="' + x0 + '" y1="66" x2="' + x1 + '" y2="66" stroke="' + MG_INK + '" stroke-width="2.5"/>';
    marks.forEach((m) => {
      const x = MG_r(x0 + (x1 - x0) * m / 1.5);
      b2 += '<line x1="' + x + '" y1="60" x2="' + x + '" y2="72" stroke="' + MG_INK + '" stroke-width="2"/>';
      b2 += MG_txt(x, 86, fracName(m), 10, MG_INK, 700, "middle");
      const c = counts[m] || 0;
      for (let i = 0; i < c; i++) b2 += '<circle cx="' + x + '" cy="' + (52 - i * 11) + '" r="4.5" fill="' + MG_BLUE + '"/>';
    });
    const vis2 = MG_svg(W2, 96, b2, 320);
    return q(
      "The line plot shows how far each snail crawled, in feet. Which distance happened MOST often?",
      vis2,
      choicesFrom(fracName(most), Object.keys(counts).filter((k) => k !== most).slice(0, 3).map(fracName).concat(["1 3/4"]).slice(0, 3)),
      "Each dot is one snail, stacked over its distance. The tallest stack marks the distance that happened most often. Count the dots in each stack before you answer.",
      "The line plot shows how far each snail crawled, in feet. Which distance happened most often?"
    );
  }
  function angleSVG(deg) {
    const cx = 40, cy = 64, len = 52;
    const rad = -deg * Math.PI / 180;
    const x2 = MG_r(cx + len * Math.cos(rad)), y2 = MG_r(cy + len * Math.sin(rad));
    let b = '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + len) + '" y2="' + cy + '" stroke="' + MG_INK + '" stroke-width="3" stroke-linecap="round"/>';
    b += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + MG_INK + '" stroke-width="3" stroke-linecap="round"/>';
    if (deg === 90) b += '<path d="M' + (cx + 13) + " " + cy + ' v-13 h-13" fill="none" stroke="' + MG_RED + '" stroke-width="2"/>';
    else b += '<path d="M' + (cx + 16) + " " + cy + " A16 16 0 0 0 " + MG_r(cx + 16 * Math.cos(rad)) + " " + MG_r(cy + 16 * Math.sin(rad)) + '" fill="none" stroke="' + MG_RED + '" stroke-width="2"/>';
    b += '<circle cx="' + cx + '" cy="' + cy + '" r="3.5" fill="' + MG_INK + '"/>';
    return MG_svg(110, 80, b, 150);
  }
  function quadSVG(kind) {
    const shapes = {
      square: '<rect x="18" y="12" width="56" height="56" fill="#DCE9FF" stroke="' + MG_INK + '" stroke-width="2.5"/>',
      rectangle: '<rect x="8" y="22" width="76" height="40" fill="#DFF3E7" stroke="' + MG_INK + '" stroke-width="2.5"/>',
      rhombus: '<polygon points="46,10 78,40 46,70 14,40" fill="#F3E6FF" stroke="' + MG_INK + '" stroke-width="2.5"/>',
      parallelogram: '<polygon points="26,16 84,16 66,64 8,64" fill="#FFEFD9" stroke="' + MG_INK + '" stroke-width="2.5"/>',
      trapezoid: '<polygon points="28,16 64,16 84,64 8,64" fill="#FFE3DC" stroke="' + MG_INK + '" stroke-width="2.5"/>'
    };
    return MG_svg(92, 80, shapes[kind] || "", 130);
  }
  function triSVG(kind) {
    const shapes = {
      equilateral: '<polygon points="46,10 80,66 12,66" fill="#DCE9FF" stroke="' + MG_INK + '" stroke-width="2.5"/>',
      isosceles: '<polygon points="46,8 66,66 26,66" fill="#DFF3E7" stroke="' + MG_INK + '" stroke-width="2.5"/>',
      scalene: '<polygon points="20,14 84,34 34,66 " fill="#F3E6FF" stroke="' + MG_INK + '" stroke-width="2.5"/>',
      right: '<polygon points="16,10 16,66 78,66" fill="#FFEFD9" stroke="' + MG_INK + '" stroke-width="2.5"/><path d="M16 53 h13 v13" fill="none" stroke="' + MG_RED + '" stroke-width="2"/>'
    };
    return MG_svg(92, 80, shapes[kind] || "", 130);
  }
  function coordSVG(px, py) {
    const n = 6, cell = 34, ox = 30, oy = 16;
    let b = "";
    for (let i = 0; i <= n; i++) {
      b += '<line x1="' + (ox + i * cell) + '" y1="' + oy + '" x2="' + (ox + i * cell) + '" y2="' + (oy + n * cell) + '" stroke="#C9D8F0" stroke-width="1.4"/>';
      b += '<line x1="' + ox + '" y1="' + (oy + i * cell) + '" x2="' + (ox + n * cell) + '" y2="' + (oy + i * cell) + '" stroke="#C9D8F0" stroke-width="1.4"/>';
      b += MG_txt(ox + i * cell, oy + n * cell + 16, String(i), 11, MG_INK, 700, "middle");
      if (i > 0) b += MG_txt(ox - 10, oy + n * cell - i * cell + 4, String(i), 11, MG_INK, 700, "middle");
    }
    b += '<line x1="' + ox + '" y1="' + (oy + n * cell) + '" x2="' + (ox + n * cell) + '" y2="' + (oy + n * cell) + '" stroke="' + MG_INK + '" stroke-width="2.5"/>';
    b += '<line x1="' + ox + '" y1="' + oy + '" x2="' + ox + '" y2="' + (oy + n * cell) + '" stroke="' + MG_INK + '" stroke-width="2.5"/>';
    b += '<circle cx="' + (ox + px * cell) + '" cy="' + (oy + (n - py) * cell) + '" r="6" fill="' + MG_RED + '"/>';
    return MG_svg(ox + n * cell + 14, oy + n * cell + 24, b, 300);
  }
  const MACH_FRAMES = ["A machine changes every number the same way.", "This machine follows one secret rule.", "Every number that goes into this machine comes out changed by the same rule."];
  const QUAD_PROPS = {
    square: "four equal sides and four square corners",
    rectangle: "two long sides, two short sides and four square corners",
    rhombus: "four equal sides with slanted corners",
    parallelogram: "two pairs of parallel sides with slanted corners",
    trapezoid: "exactly one pair of parallel sides"
  };
  const SOLIDS_UP = [
    ["cube", "6 square faces that are all the same size", 6, 12, 8],
    ["rectangular prism", "6 flat faces like a cereal box", 6, 12, 8],
    ["square pyramid", "a square bottom and 4 triangle faces that meet at a point", 5, 8, 5],
    ["cylinder", "2 flat circle faces and one curved side, like a can", 2, 0, 0],
    ["cone", "1 flat circle face and a point at the top", 1, 0, 1],
    ["sphere", "no flat faces at all, round every way you turn it", 0, 0, 0]
  ];
  const POLY_UP = [["triangle", 3], ["quadrilateral", 4], ["pentagon", 5], ["hexagon", 6], ["octagon", 8], ["decagon", 10]];
  function genShpUp(B) {
    const t = B >= 5 ? pick([1, 2, 4, 4, 3]) : rint(1, 6);
    if (t === 5) {
      const [name, desc, f] = pick(SOLIDS_UP);
      const wrongs = SOLIDS_UP.filter((x) => x[0] !== name).map((x) => x[0]);
      return q(
        "Which solid figure has " + desc + "?",
        "",
        choicesFrom(name, wrongs.slice(0, 3)),
        "Picture each solid in your hands and check the clue against it. Only the " + name + " matches: " + desc + ".",
        "Which solid figure has " + desc + "?"
      );
    }
    if (t === 6) {
      if (rint(0, 1)) {
        const [name, desc, faces] = pick(SOLIDS_UP.slice(0, 3));
        return q(
          "How many faces does a " + name + " have?",
          "",
          numChoices(faces, [faces + 2, faces - 1, faces + 1], 1, 14),
          "Count in an order so nothing gets missed: top and bottom first, then the sides. A " + name + " has " + faces + " faces.",
          "How many faces does a " + name + " have?"
        );
      }
      const pool = B >= 5 ? POLY_UP : POLY_UP.slice(0, 5);
      const [pname, sides] = pick(pool);
      const art = /^[aeiou]/.test(pname) ? "an " : "a ";
      return q(
        "How many sides does " + art + pname + " have?",
        "",
        numChoices(sides, [sides + 1, sides - 1, sides + 2], 3, 12),
        "The name carries the number: " + art + pname + " always has " + sides + " straight sides, no matter how it is stretched or turned.",
        "How many sides does " + art + pname + " have?"
      );
    }
    if (t === 1) {
      const kind = pick(["right", "acute", "obtuse"]);
      const deg = kind === "right" ? 90 : kind === "acute" ? pick([15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70]) : pick([100, 105, 110, 115, 120, 125, 130, 135, 140, 145, 150, 155, 160]);
      return q(
        "What kind of angle is this?",
        angleSVG(deg),
        choicesFrom(kind, ["right", "acute", "obtuse"].filter((k) => k !== kind)),
        "Compare the opening to a square corner. A right angle matches the corner of a piece of paper exactly, an acute angle opens less than that, and an obtuse angle opens more." + (B >= 4 ? " This one measures about " + deg + " degrees." : ""),
        "Look at the angle. What kind of angle is this?"
      );
    }
    if (t === 2) {
      const QUAD_WRONGS = {
        square: ["trapezoid", "hexagon", "pentagon"],
        rectangle: ["rhombus", "trapezoid", "hexagon"],
        rhombus: ["rectangle", "trapezoid", "pentagon"],
        parallelogram: ["trapezoid", "rectangle", "hexagon"],
        trapezoid: ["parallelogram", "rhombus", "rectangle"]
      };
      const kind = pick(Object.keys(QUAD_WRONGS));
      return q(
        "This shape has " + QUAD_PROPS[kind] + ". What is it called?",
        quadSVG(kind),
        choicesFrom(kind, QUAD_WRONGS[kind]),
        "Check the properties one at a time against the picture: count the equal sides, look for square corners, and look for sides that run the same direction like train tracks. Only the " + kind + " matches all of them.",
        "This shape has " + QUAD_PROPS[kind] + ". What is it called?"
      );
    }
    if (t === 3) {
      const kind = pick(B >= 4 ? ["equilateral", "isosceles", "scalene", "right"] : ["equilateral", "isosceles", "scalene"]);
      const names = { equilateral: "all three sides equal", isosceles: "exactly two sides equal", scalene: "no sides equal", right: "one square corner" };
      let wrongs = ["equilateral", "isosceles", "scalene", "right"].filter((k) => k !== kind);
      if (kind === "right") wrongs = ["equilateral", "isosceles"];
      if (kind === "scalene") wrongs = wrongs.filter((k) => k !== "right");
      return q(
        "This triangle has " + names[kind] + ". What kind of triangle is it?",
        triSVG(kind),
        choicesFrom(kind, wrongs.slice(0, 3)),
        "Match the clue to the name: equilateral means all sides equal, isosceles means two sides equal, scalene means every side different, and a right triangle carries a square corner.",
        "This triangle has " + names[kind] + ". What kind of triangle is it?"
      );
    }
    if (B >= 5) {
      const px = rint(0, 5);
      let py = rint(0, 5);
      if (px === 0 && py === 0) py = rint(1, 5);
      const flip = "(" + py + ", " + px + ")";
      const wrongs = [flip, "(" + px + ", " + (py === 5 ? py - 1 : py + 1) + ")", "(" + (px === 5 ? px - 1 : px + 1) + ", " + py + ")"].filter((w) => w !== "(" + px + ", " + py + ")");
      return q(
        "What are the coordinates of the point?",
        coordSVG(px, py),
        choicesFrom("(" + px + ", " + py + ")", wrongs),
        "Read across first, then up. The point sits " + px + " across and " + py + " up, so it is (" + px + ", " + py + "). Reading up before across gives " + flip + ", and that is the trap.",
        "Look at the grid. What are the coordinates of the point? Read across first, then up."
      );
    }
    const rows = [["square", 4], ["rectangle", 2], ["equilateral triangle", 3], ["circle", 0], ["trapezoid", 1]];
    const r = pick(rows);
    const vis = r[0] === "circle" ? '<svg width="80" height="80" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="24" fill="#DCE9FF" stroke="#1B2A4A" stroke-width="2.5"/></svg>' : r[0] === "square" ? quadSVG("square") : r[0] === "rectangle" ? quadSVG("rectangle") : r[0] === "trapezoid" ? quadSVG("trapezoid") : triSVG("equilateral");
    if (r[0] === "circle") {
      return q(
        "How many lines of symmetry does a circle have?",
        vis,
        choicesFrom("more than you can count", ["exactly 2", "exactly 4", "none"]),
        "Any straight line through the center folds a circle onto itself perfectly, and there are endless lines through the center. So a circle has more lines of symmetry than anyone could count.",
        "How many lines of symmetry does a circle have?"
      );
    }
    return q(
      "How many lines of symmetry does this " + r[0] + " have?",
      vis,
      numChoices(r[1], [r[1] + 1, r[1] > 0 ? r[1] - 1 : 2, r[1] + 2], 0, 9),
      "A line of symmetry folds the shape onto itself with no overhang. Try folds through the middle both ways and through the corners, and count only the ones that match perfectly.",
      "How many lines of symmetry does this " + r[0] + " have?"
    );
  }
  const SYL_WORDS = {
    3: [
      ["basket", "bas-ket", 2],
      ["pencil", "pen-cil", 2],
      ["window", "win-dow", 2],
      ["sunset", "sun-set", 2],
      ["rabbit", "rab-bit", 2],
      ["picnic", "pic-nic", 2],
      ["magnet", "mag-net", 2],
      ["napkin", "nap-kin", 2],
      ["banana", "ba-nan-a", 3],
      ["elephant", "el-e-phant", 3],
      ["umbrella", "um-brel-la", 3],
      ["tomato", "to-ma-to", 3]
    ],
    4: [
      ["calculator", "cal-cu-la-tor", 4],
      ["information", "in-for-ma-tion", 4],
      ["helicopter", "hel-i-cop-ter", 4],
      ["alligator", "al-li-ga-tor", 4],
      ["invitation", "in-vi-ta-tion", 4],
      ["watermelon", "wa-ter-mel-on", 4],
      ["dictionary", "dic-tion-ar-y", 4],
      ["electricity", "e-lec-tric-i-ty", 5],
      ["caterpillar", "cat-er-pil-lar", 4],
      ["thermometer", "ther-mom-e-ter", 4],
      ["operation", "op-er-a-tion", 4],
      ["territory", "ter-ri-tor-y", 4]
    ],
    5: [
      ["vocabulary", "vo-cab-u-lar-y", 5],
      ["refrigerator", "re-frig-er-a-tor", 5],
      ["imagination", "i-mag-i-na-tion", 5],
      ["congratulations", "con-grat-u-la-tions", 5],
      ["opportunity", "op-por-tu-ni-ty", 5],
      ["communication", "com-mu-ni-ca-tion", 5],
      ["responsibility", "re-spon-si-bil-i-ty", 6],
      ["encyclopedia", "en-cy-clo-pe-di-a", 6],
      ["auditorium", "au-di-to-ri-um", 5],
      ["observatory", "ob-ser-va-tor-y", 5]
    ]
  };
  const SYL_SPLIT = [
    ["helmet", "hel-met", ["he-lmet", "helm-et", "h-elmet"]],
    ["cactus", "cac-tus", ["ca-ctus", "cact-us", "c-actus"]],
    ["velvet", "vel-vet", ["ve-lvet", "velv-et", "v-elvet"]],
    ["trumpet", "trum-pet", ["tru-mpet", "trump-et", "t-rumpet"]],
    ["blanket", "blan-ket", ["bla-nket", "blank-et", "b-lanket"]],
    ["winter", "win-ter", ["wi-nter", "wint-er", "w-inter"]],
    ["tablet", "tab-let", ["ta-blet", "tabl-et", "t-ablet"]],
    ["muffin", "muf-fin", ["mu-ffin", "muff-in", "m-uffin"]],
    ["dentist", "den-tist", ["de-ntist", "dent-ist", "d-entist"]],
    ["costume", "cos-tume", ["co-stume", "cost-ume", "c-ostume"]],
    ["rabbit", "rab-bit", ["ra-bbit", "rabb-it", "r-abbit"]],
    ["napkin", "nap-kin", ["na-pkin", "napk-in", "n-apkin"]],
    ["picnic", "pic-nic", ["pi-cnic", "picn-ic", "p-icnic"]],
    ["basket", "bas-ket", ["ba-sket", "bask-et", "b-asket"]],
    ["window", "win-dow", ["wi-ndow", "wind-ow", "w-indow"]],
    ["sunset", "sun-set", ["su-nset", "suns-et", "s-unset"]],
    ["magnet", "mag-net", ["ma-gnet", "magn-et", "m-agnet"]],
    ["pencil", "pen-cil", ["pe-ncil", "penc-il", "p-encil"]]
  ];
  const SYL_OPEN = [
    ["bacon", "ba-con", "open", "a", "The first syllable ends with its vowel, ba, and an open syllable lets the vowel say its own name."],
    ["silent", "si-lent", "open", "i", "The first syllable ends with its vowel, si, and an open syllable lets the vowel say its own name."],
    ["frozen", "fro-zen", "open", "o", "The first syllable ends with its vowel, fro, and an open syllable lets the vowel say its own name."],
    ["basket", "bas-ket", "closed", "a", "The first syllable ends with a consonant, bas, and a closed syllable keeps its vowel short."],
    ["music", "mu-sic", "open", "u", "The first syllable ends with its vowel, mu, and an open syllable lets the vowel say its own name."],
    ["paper", "pa-per", "open", "a", "The first syllable ends with its vowel, pa, and an open syllable lets the vowel say its own name."],
    ["tiger", "ti-ger", "open", "i", "The first syllable ends with its vowel, ti, and an open syllable lets the vowel say its own name."],
    ["robot", "ro-bot", "open", "o", "The first syllable ends with its vowel, ro, and an open syllable lets the vowel say its own name."],
    ["planet", "plan-et", "closed", "a", "The first syllable ends with a consonant, plan, and a closed syllable keeps its vowel short."],
    ["magnet", "mag-net", "closed", "a", "The first syllable ends with a consonant, mag, and a closed syllable keeps its vowel short."],
    ["picnic", "pic-nic", "closed", "i", "The first syllable ends with a consonant, pic, and a closed syllable keeps its vowel short."],
    ["pumpkin", "pump-kin", "closed", "u", "The first syllable ends with a consonant, pump, and a closed syllable keeps its vowel short."]
  ];
  const SYL_STRESS = [
    ["hotel", "the second part", "the first part", "ho-TEL"],
    ["music", "the first part", "the second part", "MU-sic"],
    ["guitar", "the second part", "the first part", "gui-TAR"],
    ["window", "the first part", "the second part", "WIN-dow"],
    ["begin", "the second part", "the first part", "be-GIN"],
    ["balloon", "the second part", "the first part", "ba-LLOON"],
    ["forget", "the second part", "the first part", "for-GET"],
    ["garden", "the first part", "the second part", "GAR-den"],
    ["finish", "the first part", "the second part", "FIN-ish"],
    ["monster", "the first part", "the second part", "MON-ster"],
    ["surprise", "the second part", "the first part", "sur-PRISE"],
    ["pillow", "the first part", "the second part", "PIL-low"]
  ];
  function genSylUp(B) {
    const t = B >= 5 ? pick([1, 2, 3, 4, 4]) : B === 4 ? pick([1, 2, 3, 3]) : pick([1, 1, 2]);
    if (t === 1) {
      const bank = B >= 5 ? SYL_WORDS[5].concat(SYL_WORDS[4]) : B === 4 ? SYL_WORDS[4].concat(SYL_WORDS[3].slice(8)) : SYL_WORDS[3];
      const [w2, split, n] = pick(bank);
      return q(
        "How many syllables are in the word you hear?<br><b>" + w2 + "</b>",
        "",
        numChoices(n, [n + 1, n - 1, n + 2], 1, 7),
        "Clap once for every beat: " + split.split("-").join(", ") + ". Each clap is one syllable, and every syllable holds one vowel sound.",
        "How many syllables are in this word? " + w2 + ". Say it slowly and clap the beats. " + w2 + "."
      );
    }
    if (t === 2) {
      const [w2, key2, wrongs] = pick(SYL_SPLIT);
      const Q = q(
        "Which way splits <b>" + w2 + "</b> into syllables correctly?",
        "",
        choicesFrom(key2, wrongs),
        "The word has two consonants standing between its vowels, so it splits between them: " + key2.split("-").join(", then ") + ". Each piece keeps one vowel sound.",
        "Which way splits the word " + w2 + " into syllables correctly? Look at the choices on the screen."
      );
      return Q;
    }
    if (t === 3) {
      const [w2, split, kind, vowel, why] = pick(SYL_OPEN);
      const long = kind === "open";
      const key2 = long ? "It ends its syllable, so it says its name" : "A consonant closes its syllable, so it stays short";
      const wrong1 = long ? "A consonant closes its syllable, so it stays short" : "It ends its syllable, so it says its name";
      return q(
        "In <b>" + w2 + "</b>, why does the " + vowel + " in the first syllable sound the way it does?",
        "",
        choicesFrom(key2, [wrong1, "It is silent in this word"]),
        why + " Split it " + split.split("-").join(", ") + " and listen.",
        "Listen to the word " + w2 + ". " + w2 + ". Why does the " + vowel + " in the first syllable sound the way it does? The reasons are written on the screen."
      );
    }
    const [w, key, wrong, shown] = pick(SYL_STRESS);
    return q(
      "Which part of <b>" + w + "</b> is stressed, the part you say the loudest?",
      "",
      choicesFrom(key, [wrong]),
      "Every long word has one stressed syllable, the one that gets punched: " + shown + ". Say it both ways and only one sounds like real English.",
      "Listen. " + w + ". Say it out loud. Which part of " + w + " is stressed, the part you say the loudest?"
    );
  }
  const MORPH_PRE = [
    ["un", "not, or the opposite of", [["unkind", "not kind"], ["unlock", "the opposite of lock"], ["unfair", "not fair"], ["unhappy", "not happy"]]],
    ["re", "again", [["reread", "read again"], ["reheat", "heat again"], ["rebuild", "build again"], ["retell", "tell again"]]],
    ["pre", "before", [["preheat", "heat before"], ["preview", "look at before"], ["pregame", "before the game"], ["preschool", "school that comes before school"]]],
    ["dis", "not, or the opposite of", [["disagree", "not agree"], ["disappear", "the opposite of appear"], ["dishonest", "not honest"], ["distrust", "not trust"]]],
    ["mis", "wrongly", [["misspell", "spell wrongly"], ["misplace", "put in the wrong place"], ["miscount", "count wrongly"], ["misread", "read wrongly"]]],
    ["over", "too much", [["overfill", "fill too much"], ["overcook", "cook too much"], ["oversleep", "sleep too long"]]]
  ];
  const MORPH_SUF = [
    ["less", "without", [["fearless", "without fear"], ["careless", "without care"], ["spotless", "without a spot"], ["endless", "without an end"]]],
    ["ful", "full of", [["joyful", "full of joy"], ["careful", "full of care"], ["colorful", "full of color"], ["thankful", "full of thanks"]]],
    ["able", "can be", [["breakable", "can be broken"], ["washable", "can be washed"], ["readable", "can be read"], ["foldable", "can be folded"]]],
    ["tion", "the act of", [
      ["celebration", "the act of celebrating", ["a person who celebrates", "without celebrating", "able to be celebrated"]],
      ["invention", "the act of inventing", ["a person who invents", "without inventing", "able to be invented"]],
      ["protection", "the act of protecting", ["a person who protects", "without protecting", "able to be protected"]],
      ["decoration", "the act of decorating", ["a person who decorates", "without decorating", "able to be decorated"]]
    ]]
  ];
  const MORPH_ROOT = [
    ["port", "carry", [["transport", "to carry from one place to another"], ["portable", "light enough to be carried"], ["export", "to carry goods out of a country"]]],
    ["dict", "say", [["predict", "to say what will happen before it does"], ["dictate", "to say words for someone else to write"]]],
    ["spect", "look", [["inspect", "to look at something very closely"], ["spectator", "a person who looks on and watches"]]],
    ["aud", "hear", [["audible", "loud enough to be heard"], ["audience", "the people who hear a show"]]],
    ["vis", "see", [["visible", "able to be seen"], ["vision", "the power of seeing"]]],
    ["tele", "far", [["telescope", "a tool for seeing things far away"], ["telephone", "a tool for hearing a voice from far away"]]],
    ["graph", "write", [["autograph", "a name written in a person’s own hand"], ["paragraph", "a block of writing about one idea"]]],
    ["therm", "heat", [["thermometer", "a tool that measures heat"], ["thermos", "a bottle that holds in heat"]]]
  ];
  function genMorphUp(B) {
    const t = B >= 5 ? pick([2, 3, 3, 1]) : B === 4 ? pick([1, 2, 2, 3]) : 1;
    const scaffold = B === 3 || B === 4 && rint(0, 1) === 1;
    if (t === 1) {
      const [pre, meaning2, words2] = pick(MORPH_PRE);
      const [w2, def2] = pick(words2);
      const others2 = MORPH_PRE.filter((p) => p[0] !== pre && p[1] !== meaning2);
      const base = w2.slice(pre.length);
      const wrongs2 = [];
      while (wrongs2.length < 3) {
        const o = pick(others2);
        const fake = o[1] === "again" ? base + " again" : o[1] === "before" ? base + " before" : o[1] === "wrongly" ? base + " wrongly" : o[1] === "too much" ? base + " too much" : "not " + base;
        if (wrongs2.indexOf(fake) < 0 && fake !== def2) wrongs2.push(fake);
      }
      if (scaffold) return q(
        "The prefix <b>" + pre + "-</b> means <i>" + meaning2 + "</i>. What does <b>" + w2 + "</b> mean?",
        "",
        choicesFrom(def2, wrongs2),
        "Take the word apart: " + pre + " plus " + base + ". The prefix does its one job, " + meaning2 + ", to whatever word it sits on. So " + w2 + " means " + def2 + ".",
        "The prefix " + pre + " means " + meaning2 + ". What does the word " + w2 + " mean?"
      );
      return q(
        "What does the word <b>" + w2 + "</b> mean?",
        "",
        choicesFrom(def2, wrongs2),
        "Break it at the prefix: " + pre + " plus " + base + ". The prefix " + pre + " means " + meaning2 + ", so " + w2 + " means " + def2 + ".",
        "What does the word " + w2 + " mean?"
      );
    }
    if (t === 2) {
      const [suf, meaning2, words2] = pick(MORPH_SUF);
      const entry = pick(words2);
      const w2 = entry[0], def2 = entry[1];
      const base = w2.slice(0, w2.length - suf.length);
      const wrongs2 = entry[2] ? entry[2] : MORPH_SUF.filter((x) => x[0] !== suf && x[0] !== "tion").map((x) => {
        return x[1] === "without" ? "without " + base : x[1] === "full of" ? "full of " + base : "can be " + base + "ed";
      }).filter((x) => x !== def2).slice(0, 3);
      if (scaffold) return q(
        "The ending <b>-" + suf + "</b> means <i>" + meaning2 + "</i>. What does <b>" + w2 + "</b> mean?",
        "",
        choicesFrom(def2, wrongs2),
        "Split the word at the ending: " + base + " plus " + suf + ". The ending means " + meaning2 + ", so " + w2 + " means " + def2 + ".",
        "The ending " + suf + " means " + meaning2 + ". What does the word " + w2 + " mean?"
      );
      return q(
        "What does the word <b>" + w2 + "</b> mean?",
        "",
        choicesFrom(def2, wrongs2),
        "Split the word at the ending: " + base + " plus " + suf + ". The ending " + suf + " means " + meaning2 + ", so " + w2 + " means " + def2 + ".",
        "What does the word " + w2 + " mean?"
      );
    }
    const [root, meaning, words] = pick(MORPH_ROOT);
    const [w, def] = pick(words);
    const others = MORPH_ROOT.filter((r) => r[0] !== root);
    const wrongs = [];
    while (wrongs.length < 3) {
      const o = pick(others);
      const cand = pick(o[2])[1];
      if (wrongs.indexOf(cand) < 0 && cand !== def) wrongs.push(cand);
    }
    if (scaffold || B === 4) return q(
      "The root <b>" + root + "</b> means <i>" + meaning + "</i>. What does <b>" + w + "</b> mean?",
      "",
      choicesFrom(def, wrongs),
      "The root carries the core of the meaning. Anything built on " + root + " has something to do with " + meaning + ", and " + w + " means " + def + ".",
      "The root " + root + " means " + meaning + ". What does the word " + w + " mean?"
    );
    return q(
      "What does the word <b>" + w + "</b> mean?",
      "",
      choicesFrom(def, wrongs),
      "Hunt for the root inside it: " + root + ", which means " + meaning + ". Anything built on " + root + " is about " + meaning + ", and " + w + " means " + def + ".",
      "What does the word " + w + " mean?"
    );
  }
  const TRICKY_CTX = [
    {
      b: 3,
      a: "too",
      w: ["to", "two", "so"],
      s: "The soup was ___ hot for the baby to eat.",
      x: "Too means more than enough. To points somewhere, and two is the number."
    },
    {
      b: 3,
      a: "their",
      w: ["there", "then", "them"],
      s: "The players hung ___ jerseys in the lockers.",
      x: "Their shows the jerseys belong to the players."
    },
    {
      b: 3,
      a: "there",
      w: ["their", "then", "them"],
      s: "Set the groceries down over ___ by the pantry.",
      x: "There points at a place, over by the pantry."
    },
    {
      b: 4,
      a: "than",
      w: ["then", "that", "them"],
      s: "Amara can jump higher ___ anyone on the team.",
      x: "Than compares two things. Then tells when something happened, and this sentence is comparing, not telling time."
    },
    {
      b: 4,
      a: "then",
      w: ["than", "that", "when"],
      s: "We finished our chores and ___ rode our bikes to the creek.",
      x: "Then tells what happened next in time. Than only compares, and nothing is being compared here."
    },
    {
      b: 4,
      a: "your",
      w: ["you’re", "yours", "you"],
      s: "Do not forget ___ cleats on game day.",
      x: "Your shows the cleats belong to you. You’re is short for you are, and the sentence is not saying that you are cleats."
    },
    {
      b: 4,
      a: "you’re",
      w: ["your", "yours", "you"],
      s: "Coach says ___ starting at goalie on Saturday.",
      x: "You’re is short for you are: you are starting. Your would mean the starting belongs to you, which is not what the sentence says."
    },
    {
      b: 4,
      a: "quiet",
      w: ["quite", "quit", "quilt"],
      s: "The librarian asked us to keep the reading room ___.",
      x: "Quiet means without noise. Quite means very, and quit means to stop. Only one makes sense in a library."
    },
    {
      b: 4,
      a: "quite",
      w: ["quiet", "quit", "quilt"],
      s: "That riddle was ___ hard, and it took us all morning.",
      x: "Quite means very. A riddle cannot be silent or stop, so quiet and quit cannot fit."
    },
    {
      b: 4,
      a: "dessert",
      w: ["desert", "deserts", "desserts"],
      s: "We picked peach cobbler for ___ after dinner.",
      x: "Dessert with two s letters is the sweet course. The desert with one s is the dry sandy place. Cobbler is the sweet one."
    },
    {
      b: 4,
      a: "desert",
      w: ["dessert", "deserted", "desserts"],
      s: "Camels can cross the ___ without drinking for days.",
      x: "The desert with one s is the dry sandy place. Dessert with two s letters is the sweet course, and camels do not cross cake."
    },
    {
      b: 5,
      a: "lose",
      w: ["loose", "loss", "lost"],
      s: "Hold the map tight so we do not ___ it in the wind.",
      x: "Lose means to no longer have something. Loose with two o letters means not tight, and it describes things, it is not something you do to a map."
    },
    {
      b: 5,
      a: "loose",
      w: ["lose", "loss", "lost"],
      s: "The doorknob is ___ and jiggles every time you turn it.",
      x: "Loose means not tight, and that is exactly what a jiggling doorknob is. Lose means to misplace something."
    },
    {
      b: 5,
      a: "weather",
      w: ["whether", "wither", "weathers"],
      s: "The ___ turned stormy just before the picnic.",
      x: "Weather is what the sky is doing. Whether starts a choice between two things, and the sky is not choosing."
    },
    {
      b: 5,
      a: "whether",
      w: ["weather", "wither", "wetter"],
      s: "Jonah cannot decide ___ to play drums or piano.",
      x: "Whether starts a choice between two things, drums or piano. Weather is what the sky is doing."
    },
    {
      b: 5,
      a: "accept",
      w: ["except", "expect", "access"],
      s: "Nia was proud to ___ the award for her science project.",
      x: "Accept means to take what is offered. Except means leaving something out, and you do not leave out an award you just won."
    },
    {
      b: 5,
      a: "except",
      w: ["accept", "expect", "excess"],
      s: "Everyone finished the race ___ the runner with the twisted ankle.",
      x: "Except means leaving one out. Accept means to take what is offered, and this sentence is about who is left out."
    },
    {
      b: 3,
      a: "to",
      w: ["too", "two", "toe"],
      s: "After practice we walked ___ the corner store for ice pops.",
      x: "To points where you are going. Too means also or more than enough, and two is the number."
    },
    {
      b: 3,
      a: "two",
      w: ["to", "too", "tow"],
      s: "Only ___ tickets were left when we reached the window.",
      x: "Two is the number 2, and the sentence is counting tickets."
    },
    {
      b: 3,
      a: "they’re",
      w: ["their", "there", "then"],
      s: "Call the twins and ask if ___ coming to the park.",
      x: "They’re is short for they are: they are coming. Their shows owning and there points at a place."
    },
    {
      b: 4,
      a: "than",
      w: ["then", "them", "that"],
      s: "The championship game mattered more ___ any practice all season.",
      x: "Than compares the game with the practices. Then belongs to time, and nothing here is about when."
    },
    {
      b: 4,
      a: "then",
      w: ["than", "when", "that"],
      s: "Mix the batter first, and ___ pour it into the hot pan.",
      x: "Then tells you what to do next in time, first this, then that. Than only compares."
    },
    {
      b: 4,
      a: "your",
      w: ["you’re", "yours", "you"],
      s: "Hang ___ jacket by the door so it dries before the walk home.",
      x: "Your shows the jacket belongs to you. You’re is short for you are, and the sentence is not saying you are a jacket."
    },
    {
      b: 4,
      a: "you’re",
      w: ["your", "yours", "you"],
      s: "Text me when ___ done with homework and we can shoot hoops.",
      x: "You’re is short for you are: when you are done. Your would need something you own to follow it."
    },
    {
      b: 4,
      a: "quite",
      w: ["quiet", "quit", "quilt"],
      s: "The hike was ___ a bit longer than the map made it look.",
      x: "Quite means very or rather. Quiet means silent, and a hike cannot be silent or stop being on a map."
    },
    {
      b: 4,
      a: "quiet",
      w: ["quite", "quit", "quill"],
      s: "The baby finally fell asleep, so keep the hallway ___.",
      x: "Quiet means without noise, which is what a sleeping baby needs. Quite means very, and very hallway means nothing."
    },
    {
      b: 5,
      a: "lose",
      w: ["loose", "loss", "lost"],
      s: "If we ___ this round, the tournament is over for our team.",
      x: "Lose means to be defeated or to no longer have. Loose describes something not tight, and a round cannot be untight."
    },
    {
      b: 5,
      a: "loose",
      w: ["lose", "lost", "loss"],
      s: "One screw came ___ and the whole shelf started to lean.",
      x: "Loose means not fastened tight, exactly what a leaning shelf’s screw is. Lose is something you do, not something a screw is."
    },
    {
      b: 5,
      a: "weather",
      w: ["whether", "wither", "feather"],
      s: "Sailors check the ___ before they leave the harbor.",
      x: "Weather is what the sky and sea are doing. Whether opens a choice, and sailors are not checking a choice."
    },
    {
      b: 5,
      a: "whether",
      w: ["weather", "wither", "wetter"],
      s: "The coach has not decided ___ to start Ruby or Elena at guard.",
      x: "Whether opens the choice between Ruby and Elena. Weather belongs to the sky."
    },
    {
      b: 5,
      a: "accept",
      w: ["except", "expect", "excerpt"],
      s: "It takes practice to ___ advice without getting defensive.",
      x: "Accept means to take in what is offered, here the advice. Except leaves things out, which is backward."
    },
    {
      b: 5,
      a: "except",
      w: ["accept", "expect", "excess"],
      s: "The museum is open every day ___ Monday.",
      x: "Except carves one day out of the week. Accept would mean the museum takes Mondays as a gift, which is nonsense."
    }
  ];
  const SPELL_UP = {
    3: [
      ["because", ["becuase", "becase", "beacause"]],
      ["friend", ["freind", "frend", "friende"]],
      ["thought", ["thaught", "thougt", "thout"]],
      ["enough", ["enuff", "enogh", "enouhg"]],
      ["beautiful", ["beutiful", "beautifull", "butiful"]],
      ["favorite", ["favrite", "favorit", "faverite"]],
      ["different", ["diffrent", "diferent", "differant"]],
      ["tomorrow", ["tommorow", "tomorow", "tommorrow"]]
    ],
    4: [
      ["probably", ["probly", "probally", "probibly"]],
      ["surprise", ["suprise", "surprize", "serprise"]],
      ["library", ["libary", "liberry", "librery"]],
      ["calendar", ["calender", "calandar", "calinder"]],
      ["separate", ["seperate", "separete", "seprate"]],
      ["believe", ["beleive", "belive", "beleave"]],
      ["important", ["importent", "importint", "imporant"]],
      ["knowledge", ["knowlege", "nowledge", "knowledg"]],
      ["neighbor", ["nieghbor", "neighber", "naybor"]],
      ["straight", ["strait", "straght", "streight"]]
    ],
    5: [
      ["definitely", ["definately", "definitly", "definetly"]],
      ["immediately", ["immediatly", "imediately", "immedietly"]],
      ["restaurant", ["restaraunt", "resturant", "restuarant"]],
      ["disappear", ["dissapear", "disapear", "dissappear"]],
      ["recommend", ["reccomend", "recomend", "reccommend"]],
      ["embarrass", ["embarass", "embaress", "emberrass"]],
      ["necessary", ["neccessary", "necesary", "nessesary"]],
      ["occasion", ["ocassion", "occassion", "ocasion"]],
      ["privilege", ["priviledge", "privelege", "privilige"]],
      ["achievement", ["acheivement", "achievment", "acheivment"]]
    ]
  };
  const PLURALS_UP = [
    ["mouse", "mice", ["mouses", "mices", "meese"]],
    ["child", "children", ["childs", "childrens", "childes"]],
    ["foot", "feet", ["foots", "feets", "feetes"]],
    ["tooth", "teeth", ["tooths", "teeths", "toothes"]],
    ["goose", "geese", ["gooses", "geeses", "goose"]],
    ["wolf", "wolves", ["wolfs", "wolfes", "wolvs"]],
    ["leaf", "leaves", ["leafs", "leafes", "leavs"]],
    ["man", "men", ["mans", "mens", "manes"]],
    ["sheep", "sheep", ["sheeps", "shepe", "sheepes"]]
  ];
  function genTrickyUp(B) {
    const t = B >= 4 ? pick([1, 1, 2]) : rint(1, 3);
    if (t === 1) {
      const pool = TRICKY_CTX.filter((it2) => it2.b <= B);
      const it = pick(pool);
      const Q2 = q(
        'Which word finishes the sentence?<br><span class="passage">' + it.s + "</span>",
        "",
        choicesFrom(it.a, it.w),
        "Read the whole sentence and think about the job the word has to do. " + it.x,
        "Which word finishes this sentence? " + it.s.replace("___", "blank")
      );
      Q2.nosay = true;
      Q2.domain = "Vocabulary";
      return Q2;
    }
    if (t === 2) {
      const bank = SPELL_UP[Math.min(B, 5)] || SPELL_UP[3];
      const [w, wrongs2] = pick(bank);
      const Q2 = q(
        "Which spelling is correct?",
        "",
        choicesFrom(w, wrongs2),
        "Say it in chunks and spell each chunk before you pick: " + w.split("").join(" ") + ". Tricky words earn their keep one letter at a time.",
        "One of these spellings is correct. Which one is it? Look carefully at the choices."
      );
      Q2.nosay = true;
      Q2.domain = "Vocabulary";
      return Q2;
    }
    const [one, many, wrongs] = pick(PLURALS_UP);
    const Q = q(
      "What is the correct way to say more than one <b>" + one + "</b>?",
      "",
      choicesFrom(many, wrongs),
      "Some words refuse the usual s. The plural of " + one + " is " + many + ", an old form English kept, and adding s to it is the trap.",
      "What is the correct way to say more than one " + one + "?"
    );
    Q.domain = "Vocabulary";
    return Q;
  }
  const VCTX_UP = [
    {
      b: 3,
      w: "enormous",
      s: "The pumpkin was so enormous that it took three of us to roll it onto the wagon.",
      a: "very big",
      x: ["very small", "very orange", "very soft"],
      h: "Three children had to roll it together. Only a very big pumpkin needs that."
    },
    {
      b: 3,
      w: "fragile",
      s: "Grandma wrapped each fragile teacup in two layers of newspaper before the move.",
      a: "easy to break",
      x: ["easy to carry", "very old", "very clean"],
      h: "You wrap things in layers because they might break. The wrapping is the clue."
    },
    {
      b: 3,
      w: "ancient",
      s: "The museum keeps an ancient bowl that was made four thousand years ago.",
      a: "very old",
      x: ["very new", "very heavy", "very plain"],
      h: "Four thousand years ago tells you the age, and ancient points at that age."
    },
    {
      b: 3,
      w: "rapid",
      s: "The rapid current carried our raft downstream before we could even paddle.",
      a: "very fast",
      x: ["very slow", "very cold", "very deep"],
      h: "The raft moved before anyone could paddle. Only fast water does that."
    },
    {
      b: 3,
      w: "observe",
      s: "We sat still behind the bushes to observe the deer without scaring them.",
      a: "watch closely",
      x: ["chase away", "feed gently by hand", "call loudly"],
      h: "Sitting still and staying hidden is how you watch, not how you chase or feed."
    },
    {
      b: 3,
      w: "delighted",
      s: "Mateo was delighted when his little sister finally rode her bike without help.",
      a: "very pleased",
      x: ["very worried", "very confused", "very tired"],
      h: "A first bike ride with no help is happy news, and delighted matches it."
    },
    {
      b: 4,
      w: "reluctant",
      s: "Priya was reluctant to jump into the cold lake, so she stood on the dock a long while.",
      a: "not wanting to do something",
      x: ["excited to begin right away", "too tired to move", "unable to swim"],
      h: "Standing on the dock a long while shows she was holding back, not eager."
    },
    {
      b: 4,
      w: "abundant",
      s: "Berries were so abundant that summer that every pail in the house was full by noon.",
      a: "more than plenty",
      x: ["hard to find", "sour tasting", "completely out of season"],
      h: "Every pail full by noon means there was plenty and then some."
    },
    {
      b: 4,
      w: "conceal",
      s: "The fawn stays perfectly still to conceal itself in the tall grass.",
      a: "keep hidden",
      x: ["warm up", "stretch out", "show off"],
      h: "Staying still in tall grass is how an animal keeps out of sight."
    },
    {
      b: 4,
      w: "generous",
      s: "It was generous of Malik to give away half of his birthday candy to the twins.",
      a: "happy to share",
      x: ["careless with money", "hungry for more", "sorry for himself"],
      h: "Giving away half of your own birthday candy is sharing at its biggest."
    },
    {
      b: 4,
      w: "sturdy",
      s: "The old oak table is so sturdy that it has survived forty years of family dinners.",
      a: "strong and well built",
      x: ["wobbly and loose", "fancy and delicate", "light, thin and foldable"],
      h: "Forty years of dinners without breaking is the proof of strength."
    },
    {
      b: 4,
      w: "vacant",
      s: "The house on the corner has been vacant since the Parks family moved out in March.",
      a: "empty, with no one living there",
      x: ["freshly repainted just this spring", "up for rent at last", "noisy at night"],
      h: "The family moved out and nothing moved in. That is what vacant means."
    },
    {
      b: 5,
      w: "scarce",
      s: "Water grew scarce during the dry summer, so the town asked everyone to take shorter showers.",
      a: "hard to get, in short supply",
      x: ["dirty and unsafe", "cheaper than before", "flowing everywhere as usual again"],
      h: "A town only asks for shorter showers when there is not enough water to go around."
    },
    {
      b: 5,
      w: "deliberate",
      s: "Her deliberate walk to the podium, slow and steady, showed she had planned every word.",
      a: "done slowly and on purpose",
      x: ["done in a rush", "done entirely by lucky accident", "done in secret"],
      h: "Slow, steady and planned all point the same direction: on purpose."
    },
    {
      b: 5,
      w: "genuine",
      s: "His apology felt genuine because he looked me in the eye and fixed what he broke.",
      a: "real and honest",
      x: ["loud and showy", "quick and empty", "forced by a grown-up"],
      h: "Fixing what he broke is what separates a real apology from empty words."
    },
    {
      b: 5,
      w: "obstacle",
      s: "The fallen tree was one more obstacle between the hikers and the ridge.",
      a: "something standing in the way",
      x: ["a shortcut winding through the woods", "a place to rest", "a marker on the trail"],
      h: "It stood between the hikers and where they were going. That is what an obstacle does."
    },
    {
      b: 5,
      w: "persistent",
      s: "Ruby was persistent about the free throw, staying after practice every night until it fell.",
      a: "refusing to give up",
      x: ["naturally talented", "easily discouraged", "impatient with others"],
      h: "Every night until it fell is not talent or luck. It is refusing to quit."
    },
    {
      b: 5,
      w: "transform",
      s: "In one weekend the volunteers managed to transform the dusty lot into a garden.",
      a: "change completely",
      x: ["clean quickly", "sell quickly for money", "fence off"],
      h: "A dusty lot becoming a garden is not a small change. It is a complete one."
    },
    {
      b: 3,
      w: "gather",
      s: "Before the storm, the farmer hurried to gather the chickens into the barn.",
      a: "bring together",
      x: ["chase away", "count twice", "feed very slowly"],
      h: "Hurrying animals into one barn is bringing them together in one place."
    },
    {
      b: 3,
      w: "protect",
      s: "The mother bear stood in front of her cubs to protect them from the wolves.",
      a: "keep safe",
      x: ["show off", "carry away", "wake up"],
      h: "Standing between danger and the cubs is what keeping them safe looks like."
    },
    {
      b: 3,
      w: "exhausted",
      s: "After the double header, Malik was so exhausted he fell asleep at dinner.",
      a: "completely worn out",
      x: ["very hungry", "a little bored", "badly out of practice"],
      h: "Falling asleep at the table is past tired. It is worn all the way out."
    },
    {
      b: 4,
      w: "drowsy",
      s: "The warm bus and the long ride made half the team drowsy before the game.",
      a: "sleepy and slow",
      x: ["carsick and pale", "restless and loud", "nervous about losing"],
      h: "Warmth plus a long ride pulls eyelids down. Drowsy is the almost asleep feeling."
    },
    {
      b: 4,
      w: "imitate",
      s: "The parrot could imitate the doorbell so well that the dog ran to the door every time.",
      a: "copy a sound or action",
      x: ["ignore completely", "repair quietly", "frighten the dog on purpose"],
      h: "The dog was fooled because the parrot made the same sound. Copying is the trick."
    },
    {
      b: 4,
      w: "gradually",
      s: "The pond froze gradually, a thin skin of ice growing thicker each cold night.",
      a: "slowly, a little at a time",
      x: ["all at once, in a single night", "only at the edges", "earlier than usual"],
      h: "Each night adds a little. That is change by small steps, not in one jump."
    },
    {
      b: 5,
      w: "reluctantly",
      s: "Jordan reluctantly handed over the controller when his turn ended.",
      a: "in an unwilling way",
      x: ["in a cheerful way", "in a careless way", "in a very confused way"],
      h: "A turn ending is not something a player is glad about. The handover happens, but against his wishes."
    },
    {
      b: 5,
      w: "versatile",
      s: "A versatile player like Nia can play guard one night and center the next.",
      a: "able to do many different things well",
      x: ["taller than most players", "brand new to the whole team just this year", "too tired to switch positions"],
      h: "Guard one night, center the next: the sentence shows many jobs done by one player."
    },
    {
      b: 5,
      w: "subtle",
      s: "The clue was so subtle that three detectives walked right past it.",
      a: "not easy to notice",
      x: ["brightly colored", "completely fake", "carefully labeled in ink"],
      h: "Three trained detectives missing it tells you how quiet the clue was."
    },
    {
      b: 5,
      w: "dwindle",
      s: "By August the creek had dwindled to a trickle you could step across.",
      a: "shrink little by little",
      x: ["flood far over its banks", "freeze solid", "turn muddy"],
      h: "From creek to trickle is a slow shrinking, the opposite of the flood answer."
    }
  ];
  const FIG_UP = [
    {
      b: 4,
      s: "After the bell rang, the classroom was a zoo.",
      a: "The room got wild and noisy",
      x: ["Animals were kept in the room", "The class went on a field trip", "The room smelled terrible"],
      dev: "metaphor",
      h: "The room is called a zoo without using like or as. It borrows the zoo’s wildness, not its animals."
    },
    {
      b: 4,
      s: "Kofi ran like the wind down the sideline.",
      a: "Kofi ran very fast",
      x: ["Kofi ran into the wind", "Kofi zigzagged as he ran", "Kofi was out of breath"],
      dev: "simile",
      h: "Like the wind compares his running to the fastest thing the writer could think of."
    },
    {
      b: 4,
      s: "The wind whispered through the pines all night.",
      a: "The wind made a soft, quiet sound",
      x: ["The wind told the pine trees a secret", "The wind stopped at midnight", "The wind damaged the pines"],
      dev: "personification",
      h: "Wind cannot really whisper. Giving it a human voice paints how soft it sounded."
    },
    {
      b: 4,
      s: "By the last lap, my legs were noodles.",
      a: "My legs felt weak and wobbly",
      x: ["My legs were covered in mud", "My legs cramped into knots", "My legs moved faster than ever"],
      dev: "metaphor",
      h: "Legs are called noodles without like or as, borrowing how a noodle bends and flops."
    },
    {
      b: 5,
      s: "The old house groaned every time the wind picked up.",
      a: "The house creaked with humanlike sounds",
      x: ["The old house was about to fall down at last", "Someone inside was hurt", "The windows were left open"],
      dev: "personification",
      h: "Groaning is a human sound. The house only creaks, but the writer lets it complain."
    },
    {
      b: 5,
      s: "Her voice was as smooth as river stones.",
      a: "Her voice was calm and even",
      x: ["Her voice was cold and wet", "Her voice was hard to hear", "Her voice echoed off the walls"],
      dev: "simile",
      h: "As smooth as makes the comparison out loud, which is what a simile does."
    },
    {
      b: 5,
      s: "The deadline hung over the newsroom like a storm cloud.",
      a: "Everyone felt the deadline coming and worried",
      x: ["Rain leaked through the ceiling into the newsroom", "The lights in the office went out", "The reporters went home early"],
      dev: "simile",
      h: "Like a storm cloud compares the deadline to weather you can feel coming."
    },
    {
      b: 5,
      s: "Opportunity knocked, and this time Jordan answered.",
      a: "Jordan finally said yes to a big chance",
      x: ["Someone came knocking at Jordan’s front door", "Jordan heard a strange noise", "Jordan fixed the front door"],
      dev: "personification",
      h: "A chance cannot really knock. The writer turns it into a visitor at the door."
    },
    {
      b: 4,
      s: "The backpack weighed a ton by the last block.",
      a: "The backpack felt extremely heavy",
      x: ["The backpack actually weighed two thousand pounds", "The backpack ripped on the last block", "The walk was shorter than usual"],
      dev: "metaphor",
      h: "No backpack weighs a ton. The exaggerated weight paints how the last block felt."
    },
    {
      b: 4,
      s: "Her laugh was like sunshine breaking through clouds.",
      a: "Her laugh made everything feel brighter",
      x: ["She laughed only on sunny days", "Her laugh was too loud for the room", "The weather suddenly changed while she laughed"],
      dev: "simile",
      h: "Like sunshine tells you what the laugh did to the mood of the room."
    },
    {
      b: 5,
      s: "The last slice of pizza sat there, daring somebody to take it.",
      a: "Everyone wanted the slice but nobody moved first",
      x: ["The pizza had gone cold and stale", "Someone at the table had already claimed the slice", "The slice fell from the table"],
      dev: "personification",
      h: "Pizza cannot dare anyone. Giving it a dare shows the standoff around the table."
    },
    {
      b: 5,
      s: "By June, the garden was a green city, every stalk a tower with tenants.",
      a: "The garden had grown thick and full of living things",
      x: ["A city bought the garden in June", "The plants had grown taller than the buildings nearby", "Insects had ruined the whole garden"],
      dev: "metaphor",
      h: "Calling stalks towers with tenants paints a crowded, thriving garden, not a real city."
    }
  ];
  const MULTI_UP = [
    {
      w: "bark",
      s1: "The dog’s bark woke the whole street.",
      m1: "the sound a dog makes",
      s2: "Moss grew thick on the bark of the fallen log.",
      m2: "the outside skin of a tree",
      xtra: ["a kind of small boat", "a sharp bite from an angry dog"]
    },
    {
      w: "pitcher",
      s1: "The pitcher struck out the last batter in the ninth.",
      m1: "the player who throws the ball",
      s2: "She filled the pitcher with lemonade and carried it outside.",
      m2: "a container for pouring drinks",
      xtra: ["a framed photograph", "a catcher’s mitt"]
    },
    {
      w: "ruler",
      s1: "Use a ruler to draw the margin down the side of the page.",
      m1: "a tool for measuring and drawing lines",
      s2: "The ruler of the kingdom listened to the farmers’ complaints.",
      m2: "a person who leads a country",
      xtra: ["a complete set of laws written by a king", "a kind of map"]
    },
    {
      w: "current",
      s1: "The current pulled the canoe faster than we could steer it.",
      m1: "the moving water in a river",
      s2: "Keep your address current so the school can reach your family.",
      m2: "up to date",
      xtra: ["a kind of berry", "the electricity flowing in a wall wire"]
    },
    {
      w: "scale",
      s1: "The nurse asked Theo to step on the scale before his checkup.",
      m1: "a tool that measures weight",
      s2: "Each scale on the fish flashed silver in the sunlight.",
      m2: "one of the small plates covering a fish",
      xtra: ["a musical instrument with six metal strings", "a mountain path"]
    },
    {
      w: "note",
      s1: "Isaiah passed me a note asking to trade sandwiches.",
      m1: "a short written message",
      s2: "The last note of the song hung in the air.",
      m2: "a single musical sound",
      xtra: ["a kind of golden coin from long ago", "a promise kept"]
    }
  ];
  const REL_UP = [
    { b: 3, kind: "synonym", w: "rapid", a: "quick", x: ["slow", "loud", "careful"] },
    { b: 3, kind: "synonym", w: "gather", a: "collect", x: ["scatter", "drop", "count"] },
    { b: 3, kind: "antonym", w: "ancient", a: "modern", x: ["old", "broken", "famous"] },
    { b: 3, kind: "antonym", w: "enormous", a: "tiny", x: ["huge", "round", "heavy"] },
    { b: 4, kind: "synonym", w: "conceal", a: "hide", x: ["reveal", "lose", "clean"] },
    { b: 4, kind: "synonym", w: "sturdy", a: "solid", x: ["flimsy", "tall", "shiny"] },
    { b: 4, kind: "antonym", w: "generous", a: "selfish", x: ["kind", "wealthy", "cheerful"] },
    { b: 4, kind: "antonym", w: "vacant", a: "occupied", x: ["empty", "sparkling", "dark"] },
    { b: 5, kind: "synonym", w: "genuine", a: "sincere", x: ["fake", "loud", "graceful"] },
    { b: 5, kind: "synonym", w: "obstacle", a: "barrier", x: ["doorway", "helper", "reward"] },
    { b: 5, kind: "antonym", w: "scarce", a: "plentiful", x: ["rare", "dry", "expensive"] },
    { b: 5, kind: "antonym", w: "persistent", a: "quick to quit", x: ["stubborn", "patient", "well organized"] }
  ];
  const ANA_UP = [
    {
      b: 4,
      p: "Puppy is to dog as kitten is to ___",
      a: "cat",
      x: ["mouse", "whisker", "meow"],
      h: "A puppy is a young dog, so the answer must be the animal a kitten is young of."
    },
    {
      b: 4,
      p: "Author is to book as painter is to ___",
      a: "painting",
      x: ["paintbrush", "museum", "color"],
      h: "An author makes a book, so the answer is the thing a painter makes, not the tools."
    },
    {
      b: 4,
      p: "Freezing is to cold as boiling is to ___",
      a: "hot",
      x: ["water", "steam", "stove"],
      h: "Freezing is an extreme kind of cold, so the answer is what boiling is an extreme kind of."
    },
    {
      b: 5,
      p: "Whisper is to shout as glance is to ___",
      a: "stare",
      x: ["blink", "eye", "mirror"],
      h: "A whisper is a small quiet version of a shout. A glance is the small quick version of a stare."
    },
    {
      b: 5,
      p: "Scarce is to abundant as ancient is to ___",
      a: "modern",
      x: ["ruined", "valuable", "historic"],
      h: "Scarce and abundant are opposites, so the answer must be the opposite of ancient."
    },
    {
      b: 5,
      p: "Petal is to flower as page is to ___",
      a: "book",
      x: ["paper", "library", "writer"],
      h: "A petal is one part of a whole flower. A page is one part of a whole book. Paper is what a page is made of, and that is a different relationship."
    }
  ];
  function genVocUp(B) {
    const t = rint(1, 4);
    if (t === 1) {
      const pool2 = VCTX_UP.filter((v) => v.b <= Math.min(B, 5));
      const exact = pool2.filter((v) => v.b === Math.min(B, 5));
      const it = exact.length ? pick(exact) : pick(pool2);
      return q(
        "What does <b>" + it.w + '</b> mean in this sentence?<br><span class="passage">' + it.s + "</span>",
        "",
        choicesFrom(it.a, it.x),
        "The sentence itself holds the evidence. " + it.h,
        "Listen to the sentence. " + it.s + " What does " + it.w + " mean in this sentence?"
      );
    }
    if (t === 2 && B >= 4) {
      const pool2 = FIG_UP.filter((f2) => f2.b <= B);
      const f = pick(pool2);
      if (B >= 5 && rint(0, 1)) {
        const devs = ["simile", "metaphor", "personification"];
        return q(
          'What kind of figurative language is this?<br><span class="passage">' + f.s + "</span>",
          "",
          choicesFrom(f.dev, devs.filter((d) => d !== f.dev)),
          "A simile compares with like or as, a metaphor says one thing simply is another, and personification gives a thing human behavior. " + f.h,
          "Listen. " + f.s + " What kind of figurative language is this? The names are on the screen."
        );
      }
      return q(
        'What does the sentence really mean?<br><span class="passage">' + f.s + "</span>",
        "",
        choicesFrom(f.a, f.x),
        "Figurative language paints a picture instead of reporting facts. " + f.h,
        "Listen. " + f.s + " What does the sentence really mean?"
      );
    }
    if (t === 3) {
      const m = pick(MULTI_UP);
      const useFirst = rint(0, 1) === 1;
      const sen = useFirst ? m.s1 : m.s2;
      const key = useFirst ? m.m1 : m.m2;
      const other = useFirst ? m.m2 : m.m1;
      return q(
        "What does <b>" + m.w + '</b> mean in this sentence?<br><span class="passage">' + sen + "</span>",
        "",
        choicesFrom(key, [other].concat(m.xtra)),
        "The word " + m.w + " has more than one meaning, so the sentence has to choose for you. Everything around the word points at " + key + ".",
        "Listen to the sentence. " + sen + " What does " + m.w + " mean in this sentence?"
      );
    }
    if (rint(0, 1)) {
      const pool2 = REL_UP.filter((r2) => r2.b <= B);
      const r = pick(pool2);
      return q(
        "Which word is " + (r.kind === "synonym" ? "closest in meaning to" : "the opposite of") + " <b>" + r.w + "</b>?",
        "",
        choicesFrom(r.a, r.x),
        r.kind === "synonym" ? "Swap each choice into a sentence in place of " + r.w + " and keep the one that leaves the meaning alone." : "The opposite has to undo " + r.w + " completely, not just differ from it. Watch for the choice that is actually a near twin, because that is the trap.",
        "Which word is " + (r.kind === "synonym" ? "closest in meaning to" : "the opposite of") + " " + r.w + "?"
      );
    }
    const pool = ANA_UP.filter((a2) => a2.b <= Math.max(B, 4));
    const a = pick(pool);
    return q(
      a.p.replace("___", "__"),
      "",
      choicesFrom(a.a, a.x),
      "Name the relationship in the first pair out loud before you look at the choices. " + a.h,
      a.p.replace("___", "blank") + ". Which word finishes it?"
    );
  }
  const STO_UP = { 3: [], 4: [], 5: [], 6: [] };
  (function() {
    const P3_KITE = "Deja had worked on her kite for two weeks, and it showed. The tail was stitched from her old soccer socks, and the frame was sanded smooth. At the contest, a gust snapped her string on the very first climb. Deja watched the kite spin down into the field. Then she jogged over, tied the ends together with the knot her uncle had taught her, and launched again. Her kite finished last in every race that afternoon. Even so, three kids asked her to teach them the knot before they went home.";
    STO_UP[3].push(
      {
        d: "L",
        p: P3_KITE,
        q: "What lesson does this story teach best?",
        a: "Keep going when things go wrong",
        w: ["Always buy strong string", "Never fly kites in the wind", "Finishing first is what matters"],
        ex: "The story spends its time on what Deja does after the string snaps. She fixes it and flies again, and other kids respect her for it. The lesson lives in that choice, not in the string."
      },
      {
        d: "L",
        p: P3_KITE,
        q: "Why did three kids ask Deja to teach them the knot?",
        a: "They admired how she fixed her kite and kept flying",
        w: ["Her kite finished first in every race that afternoon", "They wanted to use her soccer socks", "Her uncle told them to ask her"],
        ex: "Her kite finished last, so it was not the winning that drew them. What they saw was the fix and the second launch. The first wrong answer says something the story never claims."
      },
      {
        d: "L",
        p: P3_KITE,
        q: "What snapped during the first climb?",
        a: "The kite string",
        w: ["The kite frame", "The stitched tail", "The spool handle"],
        ex: "The passage says a gust snapped her string on the very first climb. The frame and tail are described earlier, both holding together just fine."
      }
    );
    const P3_BEES = "A honeybee hive works like a busy kitchen where every cook knows her job. The youngest bees stay inside and clean the wax rooms. Older bees take a turn guarding the door, checking every bee that lands. The oldest bees do the flying. They visit hundreds of flowers a day and carry the sweet nectar home in a special stomach. When a flying bee finds a patch of good flowers, she does a waggle dance that tells the others which way to go and how far. Scientists have learned to read the dance almost as well as the bees can.";
    STO_UP[3].push(
      {
        d: "I",
        p: P3_BEES,
        q: "What is this passage mostly about?",
        a: "How bees share the work in a hive",
        w: ["How bees make wax rooms", "Why flowers need bees", "How scientists learn to dance like bees"],
        ex: "Every sentence hangs on one idea: different bees, different jobs. The wax rooms are one detail inside that idea, which is what makes that choice a trap."
      },
      {
        d: "I",
        p: P3_BEES,
        q: "Which bees do the flying?",
        a: "The oldest bees",
        w: ["The youngest bees", "The guard bees", "All the bees take turns"],
        ex: "The passage walks up the ages: youngest clean, older guard, oldest fly. Keeping the order straight is the whole question."
      },
      {
        d: "I",
        p: P3_BEES,
        q: "What does the waggle dance tell the other bees?",
        a: "Which way the flowers are and how far away",
        w: ["When the queen needs food", "Which bee takes the next turn guarding the door", "How to make a special stomach"],
        ex: "The dance is a map: direction and distance to the flowers. The other choices borrow hive words from the passage but the dance carries none of that news."
      }
    );
    const P3_MARBLE = 'Miles found the old marble under the porch steps, cloudy blue with a swirl of silver. His grandfather turned it in the light. "I lost this the summer I was nine," he said quietly. He told Miles about the alley tournaments, the chalk circles, the champion from Oak Street he never beat. Miles listened until the fireflies came out. When Grandpa handed the marble back, Miles shook his head. "Keep it," he said. "It waited for you, not me."';
    STO_UP[3].push(
      {
        d: "L",
        p: P3_MARBLE,
        q: "Why does Miles let Grandpa keep the marble?",
        a: "He understands the marble means more to Grandpa",
        w: ["He does not like the color blue", "Grandpa paid him for the marble", "He already has a bigger and shinier marble at home"],
        ex: "Miles says the marble waited for Grandpa, not for him. That is a boy noticing what a thing is worth to someone else, which is the heart of the story."
      },
      {
        d: "L",
        p: P3_MARBLE,
        q: "How does Grandpa feel when he sees the marble?",
        a: "Moved by an old memory",
        w: ["Angry that it was lost so long", "Confused about what it is", "Worried Miles will lose it"],
        ex: "He speaks quietly and the stories pour out, the tournaments and the champion he never beat. Quiet plus remembering is emotion, not anger or confusion."
      },
      {
        d: "L",
        p: P3_MARBLE,
        q: "Where did Miles find the marble?",
        a: "Under the porch steps",
        w: ["In a chalk circle", "In the alley on Oak Street", "In Grandpa’s pocket"],
        ex: "The first sentence places it under the porch steps. The alley and the chalk circles belong to Grandpa’s stories about long ago."
      }
    );
    const P3_SEEDS = "A plant cannot walk, but its seeds still travel. Maple seeds grow paper thin wings and helicopter down the wind, sometimes landing a whole field away. Burdock seeds are covered in tiny hooks that grab the fur of any fox or dog that brushes past. Coconut seeds float, riding ocean currents from one beach to another. And cherry seeds ride inside the birds that eat the fruit, dropping to the ground far from the tree. A seed that lands far from its parent gets more sun and more room to grow.";
    STO_UP[3].push(
      {
        d: "I",
        p: P3_SEEDS,
        q: "What is the main idea of this passage?",
        a: "Seeds travel away from their parent plants in many ways",
        w: ["Maple seeds grow paper thin wings to ride the autumn wind", "Birds enjoy eating cherries", "Plants cannot walk anywhere"],
        ex: "Wings, hooks, floating and birds are four examples of one idea, seeds on the move. The maple wing is a single example wearing a main idea costume."
      },
      {
        d: "I",
        p: P3_SEEDS,
        q: "How do burdock seeds travel?",
        a: "Their hooks catch onto animal fur",
        w: ["They helicopter on the wind", "They float away on the ocean currents", "They ride inside birds"],
        ex: "Each seed in the passage has its own trick. The hooks belong to burdock, the wings to maple, the floating to coconut, the bird ride to cherry."
      },
      {
        d: "I",
        p: P3_SEEDS,
        q: "Why is landing far from the parent plant good for a seed?",
        a: "It gets more sun and more room to grow",
        w: ["It stays much safer from hungry foxes", "It can find its way back later", "The wind is weaker far away"],
        ex: "The last sentence answers this in plain words: more sun, more room. The fox choice reuses an animal from the passage to point you the wrong way."
      }
    );
    const P3_LUNCH = "On the first day at his new school, Andre unpacked his lunch and heard a laugh from down the table. “What is that?” a boy asked, pointing at the jollof rice. Andre almost closed the lid. Instead he took a slow bite and said, “The best thing you have never tasted.” The boy leaned closer. By Friday, half the table was trading sandwiches for spoonfuls, and Andre’s mother had started packing a bigger container.";
    STO_UP[3].push(
      {
        d: "L",
        p: P3_LUNCH,
        q: "What kind of person is Andre?",
        a: "Confident and proud of who he is",
        w: ["Painfully shy and easily embarrassed", "Mean to kids who laugh", "Picky about what he eats"],
        ex: "For one second he almost closes the lid, and then he chooses the slow bite and the bold answer. The story shows his confidence winning."
      },
      {
        d: "L",
        p: P3_LUNCH,
        q: "How do you know the other kids changed their minds about the rice?",
        a: "By Friday they were trading sandwiches for spoonfuls",
        w: ["A boy at the lunch table asked Andre what the food was", "Andre took a slow bite of it", "His mother packed the lunch that morning"],
        ex: "The proof of a changed mind is the trading. The boy’s question happened before any minds changed, which is why it is the tempting wrong answer."
      },
      {
        d: "L",
        p: P3_LUNCH,
        q: "Why did Andre’s mother start packing a bigger container?",
        a: "Other kids wanted to share the jollof rice",
        w: ["Andre was still hungry after lunch", "The school asked her to pack more", "The lunch container had cracked open on day one"],
        ex: "Half the table was eating spoonfuls of it. More eaters means more rice, and nothing in the story says Andre stayed hungry."
      }
    );
    const P3_FIRE = "When the alarm bell rings, a firefighter has about one minute to be on the truck. Boots stand ready with the pants already rolled down around them, so one jump and a pull does the job of dressing. At the fire, each member of the crew has one task. The driver runs the pump that pushes water through the hoses. Two firefighters take the hose to the flames. Another carries a tool for opening locked doors and checking rooms. Nobody trades jobs in the middle of a fire, because in thick smoke, knowing exactly who does what saves time, and time saves lives.";
    STO_UP[3].push(
      {
        d: "I",
        p: P3_FIRE,
        q: "Why do firefighters keep their boots and pants set up together?",
        a: "So they can dress fast when the alarm rings",
        w: ["So the boots stay clean and dry between fires", "Because the fire station is small", "So no one takes the wrong pair"],
        ex: "The passage ties the boots straight to the one minute rule: one jump and a pull does the job of dressing. Speed is the reason."
      },
      {
        d: "I",
        p: P3_FIRE,
        q: "Who runs the pump at a fire?",
        a: "The driver",
        w: ["The two on the hose", "The one with the door tool", "The whole crew takes turns"],
        ex: "One job per member: the driver pumps, two carry the hose, one opens doors. The last sentence rules out taking turns in the middle of a fire."
      },
      {
        d: "I",
        p: P3_FIRE,
        q: "Why does the author say nobody trades jobs during a fire?",
        a: "Knowing who does what saves time, and time saves lives",
        w: ["Some jobs are too fun to give away", "Firefighters cannot hear each other over the roaring flames", "The chief would be angry about it"],
        ex: "The reason is spelled out at the end and it is about time, not feelings. In thick smoke, certainty about jobs is what keeps the crew fast."
      }
    );
    const P4_GLOVE = "The sporting goods store had exactly one left-handed catcher’s mitt, and it cost twelve dollars more than Theo had. He counted his money twice on the sidewalk, then walked back in and asked the owner if any work needed doing. For two Saturdays Theo swept the stockroom and untangled a barrel of jump ropes. On the third Saturday the owner slid the mitt across the counter in a bag. When Theo opened his wallet, the owner shook his head. “Already paid,” he said. “You covered the difference the first Saturday. The second one was you showing me who you are.”";
    STO_UP[4].push(
      {
        d: "L",
        p: P4_GLOVE,
        q: "Why did the owner refuse Theo’s money at the end?",
        a: "Theo’s work had already covered the cost, and his effort earned the rest",
        w: ["The mitt was too old to sell to anyone", "Theo had counted his money wrong out on the sidewalk that very first day", "The store was closing for good that day"],
        ex: "The owner says the first Saturday covered the difference and the second showed who Theo is. Work plus character settled the bill, and the story hands you that in his last words."
      },
      {
        d: "L",
        p: P4_GLOVE,
        q: 'What does the owner mean by "showing me who you are"?',
        a: "Theo kept working even after the debt was paid",
        w: ["Theo told the owner his full name", "Theo proved that he could really catch left-handed", "Theo showed the owner his empty wallet"],
        ex: "The owner is talking about the second Saturday, worked without owing anything. That extra Saturday is character in action, which is what the phrase points at."
      },
      {
        d: "L",
        p: P4_GLOVE,
        q: "Which happened FIRST in the story?",
        a: "Theo counted his money on the sidewalk",
        w: ["Theo untangled a barrel of jump ropes", "The owner slid the mitt across the counter", "The owner refused Theo’s wallet"],
        ex: "The counting happens before he walks back in to ask for work. The jump ropes, the bag and the refusal all come on later Saturdays."
      },
      {
        d: "L",
        p: P4_GLOVE,
        q: "What problem starts this story?",
        a: "The mitt cost more money than Theo had",
        w: ["The store had no left-handed mitts at all", "The owner needed help in the stockroom", "Theo lost his wallet on the sidewalk"],
        ex: "There was exactly one left-handed mitt and it cost twelve dollars more than Theo had. The store having none at all is close enough to tempt, and wrong."
      }
    );
    const P4_OCTO = "An octopus may be the ocean’s best escape artist. With no bones anywhere in its body, a fifty pound octopus can pour itself through a gap the size of a quarter, as long as its hard beak fits. Aquarium keepers tell stories of octopuses that lifted the lids of their own tanks at night, slid across the floor to eat crabs from a neighboring tank, and returned home before morning. An octopus can also change both the color and the texture of its skin in less than a second, matching coral, sand or stone so well that a diver can stare straight at one and see nothing but rock.";
    STO_UP[4].push(
      {
        d: "I",
        p: P4_OCTO,
        q: "What is the main idea of this passage?",
        a: "Octopuses have remarkable abilities for escaping and hiding",
        w: ["Octopuses enjoy sneaking out at night to eat crabs from other tanks", "An octopus has no bones in its body", "Divers cannot be trusted to spot rocks"],
        ex: "Squeezing, escaping and camouflage are all in service of one idea, the escape artist of the first sentence. The boneless body is the supporting detail wearing the crown."
      },
      {
        d: "I",
        p: P4_OCTO,
        q: "What decides whether an octopus can fit through a gap?",
        a: "Whether its hard beak fits through",
        w: ["Whether its skin matches the coral", "How many crabs it ate that night", "How heavy the tank lid is"],
        ex: "The body pours because it is boneless. The beak is the one hard part, so the beak sets the limit. The passage says this outright."
      },
      {
        d: "I",
        p: P4_OCTO,
        q: "Why does the author tell the aquarium story?",
        a: "To show the escape skill with a real example",
        w: ["To warn people not to keep octopuses", "To explain how aquarium lids lock shut", "To prove crabs are an octopus’s favorite food"],
        ex: "The story of the midnight crab raid is evidence for the claim that octopuses escape. Authors reach for examples when they want you to believe a big claim."
      },
      {
        d: "I",
        p: P4_OCTO,
        q: 'In this passage, what does "matching" the coral mean?',
        a: "Looking the same as the coral",
        w: ["Swimming beside the coral", "Eating small pieces of coral", "Racing another octopus to the coral"],
        ex: "The sentence is about color and texture changing so a diver sees nothing but rock. Matching here is about looks, the way socks match."
      }
    );
    const P4_HIKE = 'The night hike was Jordan’s idea, but halfway up the ridge he regretted it. Every snapped twig sounded like something circling. His little cousin Maya walked ahead, sweeping her flashlight low, completely calm. "How are you not scared?" Jordan finally asked. Maya shrugged. "I name the sounds," she said. "That tapping is a beetle. That rustle is wind in the sumac. Scary is just another word for I do not know what that is." Jordan tried it the rest of the way up. By the summit, the dark felt less like a stranger and more like a room with the lights off.';
    STO_UP[4].push(
      {
        d: "L",
        p: P4_HIKE,
        q: "What is Maya’s trick for staying calm in the dark?",
        a: "She names each sound she hears",
        w: ["She sweeps her flashlight low", "She walks in front of everyone", "She hums until the sounds stop"],
        ex: "She says it herself: I name the sounds. The flashlight is what she happens to be doing, which makes it the tempting answer aimed at the wrong target."
      },
      {
        d: "L",
        p: P4_HIKE,
        q: "What does the last sentence mean, that the dark felt like a room with the lights off?",
        a: "The dark began to feel ordinary instead of frightening",
        w: ["They finally reached a warm lighted cabin at the summit", "Jordan turned his flashlight off", "The hike ended indoors after all"],
        ex: "A room with the lights off is a familiar place, nothing hiding in it. The comparison shows Jordan’s fear shrinking into something ordinary."
      },
      {
        d: "L",
        p: P4_HIKE,
        q: "How does Jordan change during the story?",
        a: "He goes from frightened to nearly comfortable",
        w: ["He goes from brave to careful", "He decides night hikes were a bad idea all along", "He learns to walk in front of Maya"],
        ex: "He starts regretting his own idea and ends with the dark feeling ordinary. The story tracks that one change up the ridge."
      },
      {
        d: "L",
        p: P4_HIKE,
        q: "Why does every snapped twig frighten Jordan at first?",
        a: "He does not know what is making the sounds",
        w: ["Something large really is circling the trail", "Maya keeps telling scary stories", "His flashlight has stopped working"],
        ex: "Maya’s line gives the story’s answer: scary is another word for not knowing. Nothing in the passage says anything actually circles."
      }
    );
    const P4_MONARCH = "No single monarch butterfly ever makes the whole round trip. The monarchs that leave Mexico each spring fly north, lay eggs on milkweed, and die within weeks. Their children push farther north and do the same. It takes three or four short-lived generations to reach the northern summer fields. Then something remarkable happens: the last generation of the year is born different. It lives eight times longer than its parents, and instead of laying eggs it turns south and flies as far as three thousand miles, to mountain forests in Mexico it has never seen, sometimes to the very same trees its great-grandparents left.";
    STO_UP[4].push(
      {
        d: "I",
        p: P4_MONARCH,
        q: "What makes the last generation of the year remarkable?",
        a: "It lives far longer and flies the whole way south",
        w: ["It lays far more eggs than any of the other generations", "It is the largest butterfly generation", "It stays in the northern fields all winter"],
        ex: "The passage names two differences: eight times the lifespan, and the long southern flight instead of egg laying. The egg answer flips the truth exactly backward."
      },
      {
        d: "I",
        p: P4_MONARCH,
        q: "Why does no single monarch make the whole round trip?",
        a: "Most generations live only a few weeks",
        w: ["The mountains in Mexico stay far too cold", "Milkweed only grows in the south", "They lose their way without maps"],
        ex: "Spring monarchs die within weeks, so the trip has to be split across generations. The passage builds its whole structure on that fact."
      },
      {
        d: "I",
        p: P4_MONARCH,
        q: "What do the traveling monarchs sometimes find in Mexico?",
        a: "The same trees their great-grandparents left",
        w: ["The very same milkweed plants they hatched on", "Fields of northern summer flowers", "Other kinds of butterflies to follow"],
        ex: "The last line saves its best fact for the end: the very same trees, found by a butterfly that has never seen them. That is the wonder the author wants you to keep."
      },
      {
        d: "I",
        p: P4_MONARCH,
        q: "How is this passage organized?",
        a: "It follows the journey in the order it happens",
        w: ["It compares two different kinds of butterflies", "It lists problems and their solutions", "It argues monarchs should be protected"],
        ex: "Spring departure, generations pushing north, the different last generation flying south. The passage walks the loop in order, which is sequence structure."
      }
    );
    const P4_BOTTLE = "Every Tuesday, Room 12 weighed its trash. It started as a science unit, but it turned into a contest against themselves. Week one: nine pounds. The class swapped plastic baggies for lunch containers that went home and came back. Week four: six pounds. They started a scrap paper box by the pencil sharpener, and the janitor showed them which milk cartons could be recycled. Week nine: two pounds. When the principal asked how they had done it, Elena raised her hand. “We stopped throwing things away without looking at them first,” she said.";
    STO_UP[4].push(
      {
        d: "I",
        p: P4_BOTTLE,
        q: "What is Elena really saying in the last line?",
        a: "Paying attention to trash was the real change",
        w: ["The class stopped making any trash at all", "Looking at trash is a fun science unit", "The janitor quietly did most of the work for them"],
        ex: "Containers, scrap boxes and carton sorting all started with someone looking before tossing. Elena boils the whole nine weeks down to that habit."
      },
      {
        d: "I",
        p: P4_BOTTLE,
        q: "How much trash did Room 12 make in week nine?",
        a: "Two pounds",
        w: ["Nine pounds", "Six pounds", "Zero pounds"],
        ex: "The numbers march down through the passage: nine, six, two. Week nine is the last weigh-in, and zero never happens."
      },
      {
        d: "I",
        p: P4_BOTTLE,
        q: "Which change came first?",
        a: "Swapping baggies for containers that went home",
        w: ["Starting the scrap paper box by the sharpener", "Sorting the milk cartons", "Talking with the principal"],
        ex: "The container swap follows the nine pound weigh-in, before week four. The paper box and cartons come later on the way to two pounds."
      },
      {
        d: "I",
        p: P4_BOTTLE,
        q: "Why does the author include the weekly weights?",
        a: "To show the class’s progress with proof",
        w: ["To teach how to weigh things correctly", "To show trash is heavier than it looks", "To explain the janitor’s daily job"],
        ex: "Nine, six, two: the falling numbers are the evidence that the changes worked. Numbers in a passage like this are there to prove the point, not decorate it."
      }
    );
    const P4_ROBOT = "Priya’s robot could follow a line of black tape across the gym floor, but at the first tournament it spun in a slow circle and died. That night she did not touch the robot. She read the judge’s notes twice, wrote down three guesses about what went wrong, and taped them to her desk. Guess one was wrong. Guess two was wrong. Guess three, a loose wire under the battery, was right, and it had taken her nine days to find. At the second tournament her robot crossed the finish line dead last. Priya pumped her fist anyway. Crossing at all meant the wire had held.";
    STO_UP[4].push(
      {
        d: "L",
        p: P4_ROBOT,
        q: "Why does Priya celebrate a last place finish?",
        a: "Finishing proved her repair actually worked",
        w: ["Last place still won her a small trophy", "The other robots all spun in circles", "The judges wrote much kinder notes this second time"],
        ex: "Her fist pump is about the wire holding, not the ranking. The story sets that up by making the first failure a robot that could not cross at all."
      },
      {
        d: "L",
        p: P4_ROBOT,
        q: "How does Priya go about fixing her robot?",
        a: "She writes down guesses and tests them one by one",
        w: ["She takes apart and rebuilds the whole robot from scratch", "She asks the judges to repair the wire", "She practices driving it around the gym"],
        ex: "Three taped guesses, tested in order, nine days of patience. That is the scientific habit the story wants you to notice."
      },
      {
        d: "L",
        p: P4_ROBOT,
        q: "What was actually wrong with the robot?",
        a: "A loose wire under the battery",
        w: ["A torn line of black tape", "A worn out battery dead from overuse", "A judge’s scoring mistake"],
        ex: "Guess three names it: the loose wire under the battery. The battery itself was fine, which is exactly why that wrong answer tempts."
      }
    );
  })();
  (function() {
    const P4_CANYON = "Rosa kept a pencil map of the creek behind her grandmother’s house, and the summer she turned nine she decided the map needed a waterfall. The creek did not have one. It had a mossy step of limestone, barely taller than a milk jug, where the water folded over itself and hummed. Rosa spent an afternoon damming the flow with flat stones, stacking them until the step doubled in height. The hum became a splash you could hear from the porch. Her grandmother listened from her chair and smiled. “Every mapmaker fixes the world a little,” she said, “before the world fixes it back.” Sure enough, the spring floods took the dam apart by April. Rosa drew the waterfall on her map anyway, with a note: was here, will be again.";
    STO_UP[4].push(
      {
        d: "L",
        p: P4_CANYON,
        q: "What does Grandmother mean about mapmakers fixing the world?",
        a: "People shape places to match what they imagine",
        w: ["Maps must be redrawn again every single spring", "Dams are against the rules of the creek", "Old maps are usually full of mistakes"],
        ex: "Rosa built the waterfall her map wanted. Grandmother names that urge gently: mapmakers nudge the world toward their drawing, even knowing the world pushes back."
      },
      {
        d: "L",
        p: P4_CANYON,
        q: "What happened to Rosa’s dam?",
        a: "Spring floods washed it apart",
        w: ["Her grandmother took it down", "It grew over with moss", "It still stands behind the house"],
        ex: "The passage says the spring floods took the dam apart by April, right before the note on the map."
      },
      {
        d: "L",
        p: P4_CANYON,
        q: "What does Rosa’s note, was here, will be again, tell you about her?",
        a: "She plans to rebuild and refuses to give up her idea",
        w: ["She is angry at the spring floods", "She has decided maps should stay honest", "She is about to move far away from her grandmother’s house"],
        ex: "The note is a promise, not a complaint. Will be again means the waterfall lives in her plans even while the creek runs flat."
      },
      {
        d: "L",
        p: P4_CANYON,
        q: "What was the limestone step like before Rosa changed it?",
        a: "Barely taller than a milk jug, humming quietly",
        w: ["A roaring waterfall you could hear from the porch", "A dry shelf of cracked stone", "Too slippery for anyone to reach"],
        ex: "The story measures it against a milk jug and gives it a hum, saving the splash for after the stones were stacked."
      }
    );
    const P4_BRIDGE = "The oldest bridge in town is made of wood, and it sings. Ask anyone who has crossed it on a windy day. The planks were cut long ago from trees of slightly different ages, so each one dries and shrinks a little differently, and each one answers a footstep with its own note. The town has voted twice on whether to replace the bridge with steel. Steel lasts longer and costs less to keep. Both times, the vote failed by a handful of ballots. The mayor, asked why she voted no, did not talk about money. “Steel is quiet,” she said. “We would be saving a bridge and losing a song.”";
    STO_UP[4].push(
      {
        d: "I",
        p: P4_BRIDGE,
        q: "Why does each plank make a different note?",
        a: "The planks came from different trees and shrink differently",
        w: ["The morning wind carefully tunes every single plank of the bridge", "Carpenters carved notes into each plank", "The steel bolts underneath ring differently"],
        ex: "The passage traces the notes to the planks’ different ages and different drying. Nothing about carving or bolts appears anywhere."
      },
      {
        d: "I",
        p: P4_BRIDGE,
        q: "What were the two town votes about?",
        a: "Replacing the wooden bridge with a steel one",
        w: ["Raising money to repaint the old wooden bridge", "Closing the bridge on windy days", "Electing a new mayor for the town"],
        ex: "The vote was steel against wood, taken twice, failed twice by a handful of ballots."
      },
      {
        d: "I",
        p: P4_BRIDGE,
        q: "What does the mayor’s answer reveal about her reason?",
        a: "She values what the bridge means more than what it costs",
        w: ["She believes steel bridges are unsafe for a town this size", "She thinks the town cannot afford steel", "She wants the vote to be held again"],
        ex: "She sets money aside on purpose and names the song as the thing at stake. Hers is an argument about meaning, not engineering."
      },
      {
        d: "I",
        p: P4_BRIDGE,
        q: "Which sentence best states the main idea?",
        a: "The town keeps the bridge because meaning outweighs convenience",
        w: ["Steel bridges last much longer and cost less than wooden ones", "Windy days are the best time to cross the bridge", "Towns should vote twice on important questions"],
        ex: "The steel fact is true but it is one plank of the passage, not the whole span. The main idea has to hold the votes and the mayor’s answer too."
      }
    );
    const P5_LIGHTHOUSE = "For forty one years, Amara Boone climbed the hundred and seventeen steps of the Point Hollow light twice a night, at dusk and again past midnight, to trim the wick and wind the clockwork that turned the great lens. The logbook she kept is in the county museum now, and reading it is like watching patience itself take notes. Fog thick as wool. Wound the works. All well. Thousands of nights, four words at a time. Only one entry runs longer. In December of her nineteenth year on the point, a steamer lost its rudder in a gale, and the log for that night fills three pages, ending: All twenty six ashore by morning, cold, cursing, alive. Asked once why she stayed at so lonely a post, she said the sea never noticed her, but the ships did, and that was company enough.";
    STO_UP[5].push(
      {
        d: "L",
        p: P5_LIGHTHOUSE,
        q: "What does the phrase, watching patience itself take notes, suggest about the logbook?",
        a: "Its short, steady entries show a lifetime of quiet discipline",
        w: ["The entries are too messy to read today", "The keeper wrote her entries very slowly and carefully each night", "The museum added notes to every page"],
        ex: "Thousands of nights recorded four words at a time is patience made visible. The phrase praises the steadiness of the record, not its handwriting."
      },
      {
        d: "L",
        p: P5_LIGHTHOUSE,
        q: "Why does the December entry run three pages?",
        a: "A shipwreck rescue filled that night with events worth recording",
        w: ["Amara found herself with plenty of extra time during the long storm", "The museum required longer entries", "She was practicing her writing that winter"],
        ex: "The steamer, the gale and twenty six people brought ashore is the one night the routine broke, and the log stretches to hold it."
      },
      {
        d: "L",
        p: P5_LIGHTHOUSE,
        q: "What does Amara’s answer about the sea and the ships reveal?",
        a: "She found purpose in the lives her light protected",
        w: ["She was afraid of the open water", "She hoped a passing ship would someday take her away", "She disliked visitors to the lighthouse"],
        ex: "The sea never noticed her, but the ships did: her company was the sailors her lens kept off the rocks. Purpose stood in for people."
      },
      {
        d: "L",
        p: P5_LIGHTHOUSE,
        q: "What do the words, cold, cursing, alive, tell you about the rescued crew?",
        a: "They were miserable but every one of them survived",
        w: ["They were angry at the lighthouse keeper", "They refused to leave their ship until the morning came", "They slept warm in the lighthouse"],
        ex: "Three words, each doing work: the cold and the cursing admit the misery, and alive lands last because it is the word that matters."
      }
    );
    const P5_PIGEON = "In 1914, a passenger pigeon named Martha died in the Cincinnati Zoo, and with her an entire species ended. It had not been rare. A century earlier, passenger pigeons may have been the most numerous bird on Earth, flying in flocks so vast they darkened the sky for hours and broke tree limbs where they roosted. People assumed a bird that filled the sky could never run out. So the flocks were hunted by the trainload, the forests they nested in were cut, and each year the sky held fewer of them. The lesson conservationists draw from Martha is not only about pigeons. It is about the word plenty, and how quickly it can be spent when no one is keeping count.";
    STO_UP[5].push(
      {
        d: "I",
        p: P5_PIGEON,
        q: "What is the central lesson this passage draws from Martha?",
        a: "Even enormous abundance can be destroyed if no one guards it",
        w: ["Zoos are now the only truly safe home left for the rarest birds", "Passenger pigeons were weaker than other birds", "Hunting should be banned in every forest"],
        ex: "The last sentences turn the story into a warning about the word plenty. The pigeon is the example; the spending of abundance is the lesson."
      },
      {
        d: "I",
        p: P5_PIGEON,
        q: "Why did people fail to protect the passenger pigeon in time?",
        a: "They assumed a bird so numerous could never run out",
        w: ["They believed the birds had flown to another country", "They thought the zoos were breeding enough of them", "They could not find the flocks to count them"],
        ex: "The passage says it outright: a bird that filled the sky seemed beyond running out. The assumption, not ignorance of where they were, did the damage."
      },
      {
        d: "I",
        p: P5_PIGEON,
        q: "What made the flocks remarkable a century before Martha died?",
        a: "They were vast enough to darken the sky for hours",
        w: ["They sang more loudly than any other bird", "They lived far longer than most other wild birds", "They nested only in the Cincinnati Zoo"],
        ex: "The sky darkened for hours and limbs broke under their weight. The passage builds the sense of plenty first so the ending can spend it."
      },
      {
        d: "I",
        p: P5_PIGEON,
        q: "How is this passage mainly organized?",
        a: "It tells what happened and then draws a lesson from it",
        w: ["It compares two kinds of pigeons", "It lists the exact steps for saving endangered birds today", "It argues zoos need more funding"],
        ex: "History first, meaning second: the flocks, the hunting, the last bird, and then the turn to what Martha teaches. Story plus lesson is the frame."
      }
    );
  })();
  function genStoryUp(B) {
    const band = STO_UP[B] && STO_UP[B].length ? B : STO_UP[4].length ? 4 : 3;
    const s = pick(STO_UP[band]);
    const spoken = "Listen to the story. " + s.p + " Now here is the question. " + s.q;
    const Q = q(
      '<span class="passage">' + s.p + "</span>" + s.q,
      "",
      choicesFrom(s.a, s.w),
      s.ex || "",
      spoken
    );
    Q.domain = s.d === "L" ? LIT_D : INF_D;
    return Q;
  }
  (function() {
    const P5_RADIO = 'The radio was older than Dad, older than Aunt Cece, older than anyone who still lived in the house. It sat on the kitchen shelf with a cracked dial and a coat hanger for an antenna, and every Saturday morning Grandpa Isaiah turned it on before he even started the coffee. Static first, then a wobble, then the gospel station rising out of the noise like a swimmer surfacing. Marcus asked him once why he did not just play music on his phone, where the songs never wobbled. Grandpa thought about it while the percolator ticked. "Your phone plays it perfect," he agreed. "But this radio has been playing it to this kitchen since 1961. Some mornings I am not just listening to the song. I am listening to every Saturday this kitchen has ever had."';
    STO_UP[5].push(
      {
        d: "L",
        p: P5_RADIO,
        q: "Why does Grandpa Isaiah keep using the old radio?",
        a: "The radio connects him to decades of family mornings",
        w: ["His phone cannot pick up the little local gospel station", "He does not know how to play music on a phone", "The radio sounds clearer than the phone"],
        ex: "He admits the phone plays it perfect, which quietly removes both sound quality and know-how as reasons. What is left is his real answer: the radio holds sixty years of Saturdays."
      },
      {
        d: "L",
        p: P5_RADIO,
        q: "What does the author compare to a swimmer surfacing?",
        a: "The station rising out of the static",
        w: ["Grandpa reaching for the dial", "Steam rising up out of the percolator", "Marcus walking into the kitchen"],
        ex: "The music comes up through the noise the way a swimmer breaks the surface of water. The comparison lives right where the static gives way to song."
      },
      {
        d: "L",
        p: P5_RADIO,
        q: "What is the deepest meaning of Grandpa’s last sentence?",
        a: "Objects can hold memories that perfection cannot replace",
        w: ["Old machines were always built to last far better than new ones", "Songs sound best early in the morning", "Phones will wear out faster than radios"],
        ex: "He is not arguing about machines at all. Listening to every Saturday this kitchen has ever had is a way of saying the radio carries the family’s past, wobble and all."
      },
      {
        d: "L",
        p: P5_RADIO,
        q: "Why does the author mention the cracked dial and coat hanger antenna?",
        a: "To show the radio’s value is not in its condition",
        w: ["To explain why the gospel station wobbles some mornings", "To show the family cannot afford repairs", "To warn that the radio might break soon"],
        ex: "The battered details set up the puzzle the story answers: something this worn is still turned on first, before the coffee. Its worth must live somewhere other than its parts."
      }
    );
    const P5_WOLVES = "In 1995, scientists released fourteen wolves into Yellowstone National Park, where wolves had been gone for seventy years. What happened next surprised almost everyone. With wolves back, the elk stopped grazing lazily along the riverbanks. Willow and aspen trees, which the elk had been eating down to stubs, grew tall again. Songbirds returned to nest in the new branches. Beavers returned too, cutting the willows to build dams, and the dams made ponds where fish, frogs and ducks moved in. Even the riverbanks themselves changed, held firmer by the roots of the recovered trees. Scientists call this a trophic cascade: a change at the top of the food chain that pours downhill through an entire ecosystem, remaking it level by level.";
    STO_UP[5].push(
      {
        d: "I",
        p: P5_WOLVES,
        q: "What is a trophic cascade, as this passage uses it?",
        a: "A change at the top of a food chain that reshapes the whole system",
        w: ["A waterfall formed by beaver dams", "The long awaited return of one single missing species to a national park", "A disease that spreads among elk"],
        ex: "The definition arrives in the last sentence, and the whole passage before it is one long example: wolves at the top, and the change pouring downhill to trees, birds, beavers and riverbanks."
      },
      {
        d: "I",
        p: P5_WOLVES,
        q: "How did the wolves end up helping the songbirds?",
        a: "Elk grazed less, trees regrew, and birds nested in the new branches",
        w: ["The wolves hunted down and chased off all of the songbirds’ predators", "Wolves dug ponds where birds could drink", "The birds ate scraps the wolves left behind"],
        ex: "The chain runs in steps, and skipping a step breaks it: wolves changed the elk, the elk spared the willows, and only then did the branches return for nests."
      },
      {
        d: "I",
        p: P5_WOLVES,
        q: "Why does the author say even the riverbanks changed?",
        a: "To show how far the cascade reached beyond animals",
        w: ["To prove the wolves dug their dens into the riverbanks", "To explain where the elk went to hide", "To show the park needed fewer scientists"],
        ex: "Trees and birds are one thing, but land itself reshaping is the passage’s strongest evidence that a cascade remakes everything, not just the creatures in it."
      },
      {
        d: "I",
        p: P5_WOLVES,
        q: "Which sentence best summarizes this passage?",
        a: "Returning wolves set off changes that rebuilt the whole park",
        w: ["Fourteen gray wolves were released into Yellowstone back in 1995", "Beavers build dams that make ponds for fish and frogs", "Elk are dangerous to willow and aspen trees"],
        ex: "A summary must hold the whole passage. The release date, the beavers and the elk are all single links, and each one leaves the rest of the chain out."
      }
    );
    const P5_TRYOUT = "The list went up at 3:15, and by 3:16 Dara knew. Alternate. Not on the team, not off it: the girl they would call if somebody sprained an ankle. She rode home the long way, past the field where she had practiced corner kicks all August. Her older brother found her there at dusk, juggling the ball without being asked to. “You know what an alternate really is?” he said, flopping onto the grass. “First in line for next season.” Dara wiped her face with her sleeve and sent the ball back to him, harder than she needed to. She was at the field again the next morning before the dew burned off.";
    STO_UP[5].push(
      {
        d: "L",
        p: P5_TRYOUT,
        q: "What does Dara’s return to the field the next morning show?",
        a: "She has turned her disappointment into resolve",
        w: ["She expects a player to be injured soon", "Her older brother ordered her to keep practicing", "She has decided to quit the team politely"],
        ex: "The story never says how she feels after his words. It shows you instead: dawn, dew still down, back at work. Reading that action is the inference the question asks for."
      },
      {
        d: "L",
        p: P5_TRYOUT,
        q: "Why does Dara kick the ball back harder than she needed to?",
        a: "Her frustration comes out through the kick",
        w: ["She wants to end the conversation quickly", "She is showing off her strongest kick", "The wind carried the ball farther than planned"],
        ex: "A kick with extra force right after wiping her face is emotion leaking into action. The passage lets the body say what Dara will not."
      },
      {
        d: "L",
        p: P5_TRYOUT,
        q: "How does the brother reframe being an alternate?",
        a: "He calls it being first in line for next season",
        w: ["He says alternates practice less than starters", "He promises to talk with the coach", "He claims the list was posted by mistake"],
        ex: "His single line flips the meaning of the word: not the last cut, but the head of next year’s line. Reframing is his whole gift to her."
      },
      {
        d: "L",
        p: P5_TRYOUT,
        q: "From whose point of view is this story told?",
        a: "A narrator following Dara’s experience",
        w: ["Dara telling it herself with the word I", "The brother telling it years later", "The coach who posted the list"],
        ex: "The story stays glued to Dara but never says I. That is a narrator riding close behind one character, the most common seat in fiction."
      }
    );
    const P6_SODA = "Should schools sell sports drinks in their vending machines? The argument for them leans on choice: student athletes sweat, the drinks replace what sweat loses, and teenagers are old enough to pick their own beverages. But the numbers tell a different story. A typical bottle holds more than thirty grams of sugar, nearly as much as a soda, and most students buying one have just come from math class, not a workout. Dentists report that the drinks’ acid wears down tooth enamel faster than many sodas. And the athletes the machines are supposedly for? Trainers agree that for any practice under two hours, water rehydrates just as well, at no cost. A vending machine is not a scoreboard, but it still tells you what a school values.";
    STO_UP[6].push(
      {
        d: "I",
        p: P6_SODA,
        q: "What is the author’s position on sports drinks in schools?",
        a: "Schools should not sell them, because the case falls apart",
        w: ["Schools should sell them only to athletes after practices", "The author never takes a side on the question", "Schools should replace them with soda machines"],
        ex: "The author states the other side fairly, then dismantles it piece by piece: the sugar, the enamel, the trainers’ verdict on water. Presenting both sides is not the same as staying neutral."
      },
      {
        d: "I",
        p: P6_SODA,
        q: "Why does the author mention that buyers are coming from math class?",
        a: "To show most buyers are not sweating athletes at all",
        w: ["To argue math class should come after lunch", "To prove students are too tired to choose well", "To show exactly where the machines sit near the classrooms"],
        ex: "The drink’s whole defense is replacing sweat. A buyer from math class has not sweated, so the defense does not cover the actual customers. The detail is a quiet counterargument."
      },
      {
        d: "I",
        p: P6_SODA,
        q: "What does the last sentence mean?",
        a: "What a school sells reveals what it cares about",
        w: ["Vending machines should show game scores", "Schools value vending machines more than scoreboards", "Buying drinks helps pay for the scoreboard"],
        ex: "The sentence sets two objects side by side: a scoreboard announces values loudly, and a vending machine announces them quietly. The purchase list is a confession."
      },
      {
        d: "I",
        p: P6_SODA,
        q: "Which evidence in the passage comes from experts?",
        a: "Dentists on enamel and trainers on water",
        w: ["Students on their favorite flavors", "Coaches on winning championships", "Teachers on where vending machines belong"],
        ex: "Two named groups carry the expert weight: dentists reporting enamel wear, trainers agreeing water rehydrates for shorter practices. No student, coach or teacher testimony appears."
      }
    );
    const P6_LETTER = "My great-aunt Odessa wrote me one letter a year, every August, in handwriting that leaned like wheat in wind. I answered maybe half of them. There was always something better to do than sit with paper. She died the winter I turned eleven, and the following August no envelope came, which I had expected, and which still landed like a dropped stone. In the spring my mother handed me a shoebox. Every letter I had ever sent Aunt Odessa was inside, opened carefully along the top, kept in order by date. The half I never wrote was in there too, in a way: gaps between the rubber-banded bundles, spaces exactly the size of a boy’s attention.";
    STO_UP[6].push(
      {
        d: "L",
        p: P6_LETTER,
        q: "What do the gaps between the bundles represent?",
        a: "The letters the narrator never wrote back",
        w: ["Letters that were lost in the mail", "Room left for future letters", "Places where the old rubber bands had snapped"],
        ex: "The narrator says the missing half was in the box in a way, then names the gaps. The spaces stand for every unanswered August, absence made visible."
      },
      {
        d: "L",
        p: P6_LETTER,
        q: 'What does "landed like a dropped stone" tell you about the missing envelope?',
        a: "Expecting the loss did not soften its weight",
        w: ["The mailbox was damaged that August", "The narrator had forgotten his aunt by then", "The letter arrived late and heavy"],
        ex: "He says he expected no envelope, and the stone drops anyway. The simile carries the surprise of grief: knowing a thing is coming is not the same as being ready."
      },
      {
        d: "L",
        p: P6_LETTER,
        q: "Why did the narrator answer only half the letters?",
        a: "He always found something that seemed more worth his time",
        w: ["He could not read her leaning, wind-blown wheat-field handwriting", "His mother hid the letters in a shoebox", "Aunt Odessa asked him to stop writing"],
        ex: "There was always something better to do than sit with paper, he admits, and the story’s ache comes from how ordinary that reason is. The handwriting is described with love, not confusion."
      },
      {
        d: "L",
        p: P6_LETTER,
        q: "What was Aunt Odessa’s keeping of the letters most likely meant to show?",
        a: "Every word from the boy mattered to her",
        w: ["She planned to return them as a gift", "She wanted proof he owed her letters", "She collected stamps from the envelopes"],
        ex: "Opened carefully, kept in order, saved for years: the box is tenderness in physical form. Nothing in the story hints at debts or stamps, only at how much he was loved."
      }
    );
  })();
  const MG_FF = "ui-rounded,system-ui,-apple-system,Segoe UI,sans-serif";
  const MG_INK = "#1B2A4A";
  const MG_EDGE = "#D9E4F7";
  const MG_BLUE = "#2F6BFF";
  const MG_RED = "#E4573D";
  const MG_GOLD = "#F5B02E";
  const MG_GRN = "#2E9E63";
  const MG_PUR = "#7A4FD0";
  const MG_GREY = "#8A97AD";
  function MG_svg(W, H, body, maxW, data) {
    const card = '<rect x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '" rx="16" fill="#FFFFFF" stroke="' + MG_EDGE + '" stroke-width="2"/>';
    return "<svg" + (data || "") + ' viewBox="0 0 ' + W + " " + H + '" style="width:100%;max-width:' + (maxW || Math.min(W, 560)) + 'px;height:auto;display:block;margin:8px auto" aria-hidden="true">' + card + body + "</svg>";
  }
  function MG_txt(x, y, s, size, fill, weight, anchor) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || "middle") + '" font-family="' + MG_FF + '" font-size="' + size + '" font-weight="' + (weight || 800) + '" fill="' + (fill || MG_INK) + '">' + MG_esc(s) + "</text>";
  }
  function MG_esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function MG_r(n) {
    return Math.round(n * 100) / 100;
  }
  function MG_take(arr, k) {
    return shuffle(arr).slice(0, k);
  }
  function MG_wrongs(correct, prefs, min, max, k) {
    const out = [];
    for (const p of prefs) {
      if (out.length >= (k || 3)) break;
      if (p === correct || p < min || p > max) continue;
      if (out.indexOf(p) < 0) out.push(p);
    }
    let guard = 0;
    while (out.length < (k || 3) && guard++ < 400) {
      const d = correct + pick([-3, -2, -1, 1, 2, 3, 5, 10]);
      if (d !== correct && d >= min && d <= max && out.indexOf(d) < 0) out.push(d);
    }
    return out;
  }
  function MG_stack() {
    return '<div style="display:flex;flex-direction:column;gap:6px">' + Array.prototype.slice.call(arguments).join("") + "</div>";
  }
  const MG_ORD = ["first", "second", "third", "fourth", "fifth"];
  function rulerSVG(units, objLen, startAt, label) {
    units = Math.max(2, Math.round(units));
    objLen = Math.max(1, Math.round(objLen));
    startAt = Math.max(0, Math.round(startAt || 0));
    const lab = typeof label === "string" ? { u: label } : label || {};
    const unit = lab.u || "inches";
    const name = lab.name || "";
    const tint = lab.tint || MG_BLUE;
    const PAD = 26;
    let sp = 42;
    let W = PAD * 2 + sp * units;
    if (W > 600) {
      sp = (600 - PAD * 2) / units;
      W = 600;
    }
    const X = (v) => MG_r(PAD + v * sp);
    const barY = 26, barH = 30;
    const rulY = barY + barH + 16;
    const rulH = 46;
    const H = rulY + rulH + 26;
    let s = "";
    const bx = X(startAt), bw = MG_r(X(startAt + objLen) - X(startAt));
    s += '<rect x="' + bx + '" y="' + barY + '" width="' + bw + '" height="' + barH + '" rx="7" fill="' + tint + '" stroke="' + MG_INK + '" stroke-width="3"/>';
    if (name && bw > 62) s += MG_txt(MG_r(bx + bw / 2), barY + barH / 2 + 6, name, 15, "#FFFFFF", 800);
    s += '<line x1="' + bx + '" y1="' + (barY - 6) + '" x2="' + bx + '" y2="' + (rulY + rulH) + '" stroke="' + MG_GREY + '" stroke-width="2" stroke-dasharray="5 4"/>';
    s += '<line x1="' + MG_r(bx + bw) + '" y1="' + (barY - 6) + '" x2="' + MG_r(bx + bw) + '" y2="' + (rulY + rulH) + '" stroke="' + MG_GREY + '" stroke-width="2" stroke-dasharray="5 4"/>';
    s += '<rect x="' + (PAD - 10) + '" y="' + rulY + '" width="' + MG_r(sp * units + 20) + '" height="' + rulH + '" rx="6" fill="#FFF3D6" stroke="' + MG_INK + '" stroke-width="3"/>';
    const fs = Math.max(11, Math.min(17, sp * 0.42));
    for (let v = 0; v <= units; v++) {
      const x = X(v);
      s += '<line x1="' + x + '" y1="' + rulY + '" x2="' + x + '" y2="' + (rulY + 15) + '" stroke="' + MG_INK + '" stroke-width="3"/>';
      s += MG_txt(x, rulY + 15 + fs + 3, String(v), fs, MG_INK, 800);
      if (v < units) {
        const hx = MG_r(x + sp / 2);
        s += '<line x1="' + hx + '" y1="' + rulY + '" x2="' + hx + '" y2="' + (rulY + 9) + '" stroke="' + MG_INK + '" stroke-width="2"/>';
      }
    }
    s += MG_txt(W / 2, H - 8, unit, 14, MG_INK, 700);
    const data = ' data-units="' + units + '" data-objlen="' + objLen + '" data-startat="' + startAt + '" data-unit="' + MG_esc(unit) + '" data-name="' + MG_esc(name) + '"';
    return MG_svg(W, H, s, Math.min(W, 560), data);
  }
  const MG_OBJ_IN = [
    { n: "crayon", a: "a crayon" },
    { n: "pencil", a: "a pencil" },
    { n: "key", a: "a key" },
    { n: "spoon", a: "a spoon" },
    { n: "eraser", a: "an eraser" },
    { n: "straw", a: "a straw" },
    { n: "marker", a: "a marker" },
    { n: "ribbon", a: "a ribbon" },
    { n: "stick", a: "a stick" },
    { n: "leaf", a: "a leaf" }
  ];
  const MG_UNIT_TASK = [
    {
      what: "how long a pencil is",
      u: "inches",
      w: ["feet", "cups", "pounds"],
      why: "A pencil is small, so we measure it with the small unit."
    },
    {
      what: "how long a soccer field is",
      u: "feet",
      w: ["inches", "cups", "pounds"],
      why: "A field is huge, so we measure it with the big unit."
    },
    {
      what: "how tall a door is",
      u: "feet",
      w: ["inches", "cups", "pounds"],
      why: "A door is taller than you, so the big unit keeps the number small."
    },
    {
      what: "how much juice fits in a jug",
      u: "cups",
      w: ["inches", "feet", "pounds"],
      why: "Juice fills a space, so we measure how much it holds."
    },
    {
      what: "how heavy a watermelon is",
      u: "pounds",
      w: ["inches", "feet", "cups"],
      why: "Heavy is about weight, not about length."
    },
    {
      what: "how heavy a puppy is",
      u: "pounds",
      w: ["inches", "feet", "cups"],
      why: "Heavy is about weight, not about length."
    },
    {
      what: "how long a paper clip is",
      u: "inches",
      w: ["feet", "cups", "pounds"],
      why: "A paper clip is tiny, so the small unit fits it."
    },
    {
      what: "how long a school bus is",
      u: "feet",
      w: ["inches", "cups", "pounds"],
      why: "A bus is very long, so the big unit keeps the number small."
    }
  ];
  const MG_ESTIMATE = [
    { a: "a new crayon", v: 4, u: "inches" },
    { a: "a fork", v: 7, u: "inches" },
    { a: "a math book", v: 10, u: "inches" },
    { a: "a door", v: 7, u: "feet" },
    { a: "a school bus", v: 30, u: "feet" },
    { a: "a paper clip", v: 1, u: "inch" },
    { a: "a grown-up bed", v: 6, u: "feet" },
    { a: "a soccer goal", v: 20, u: "feet" },
    { a: "a dollar bill", v: 6, u: "inches" },
    { a: "a baseball bat", v: 3, u: "feet" }
  ];
  function genRuler(L) {
    L = L || 1;
    const set = L <= 1 ? [1, 1, 4, 5, 8] : L === 2 ? [1, 2, 3, 5, 6, 8, 10] : [2, 2, 3, 6, 7, 9, 10];
    const t = pick(set);
    const unitWord = pick(["inches", "centimeters"]);
    const uShort = unitWord === "inches" ? "inch" : "centimeter";
    if (t === 1) {
      const o = pick(MG_OBJ_IN);
      const units2 = unitWord === "inches" ? rint(6, 8) : rint(8, 10);
      const len = rint(2, units2 - 2);
      return q(
        "How many " + unitWord + " long is the " + o.n + "?",
        rulerSVG(units2, len, 0, { u: unitWord, name: o.n }),
        numChoices(len, [len + 1, len - 1, len + 2], 1, units2),
        "Count the SPACES between the numbers, not the tick marks. The " + o.n + " starts at 0, so the number under its far end tells the length.",
        "Look at the ruler. The " + o.n + " starts at zero. How many " + unitWord + " long is the " + o.n + "?"
      );
    }
    if (t === 2) {
      const o = pick(MG_OBJ_IN);
      const start = rint(2, 3);
      const len = pick([2, 3, 4, 5].filter((x) => x !== start));
      const units2 = start + len + rint(1, 2);
      const end = start + len;
      return q(
        "This " + o.n + " does not start at 0. How many " + unitWord + " long is it?",
        rulerSVG(units2, len, start, { u: unitWord, name: o.n, tint: MG_PUR }),
        numChoices(len, [end, len + 1, start, end + 1], 1, units2 + 1),
        "When something does not start at 0, do not just read the end number. Count the SPACES the " + o.n + " covers, from where it starts to where it stops.",
        "Look at the ruler. The " + o.n + " does not start at zero. It starts at " + start + ". How many " + unitWord + " long is the " + o.n + "?"
      );
    }
    if (t === 3) {
      const two = MG_take(MG_OBJ_IN, 2);
      const units2 = rint(8, 10);
      const big = rint(5, units2 - 1);
      const small = rint(2, big - 1);
      const diff = big - small;
      const vis2 = MG_stack(
        rulerSVG(units2, big, 0, { u: unitWord, name: two[0].n, tint: MG_BLUE }),
        rulerSVG(units2, small, 0, { u: unitWord, name: two[1].n, tint: MG_GRN })
      );
      return q(
        "How many " + unitWord + " longer is the " + two[0].n + " than the " + two[1].n + "?",
        vis2,
        numChoices(diff, [big + small, big, small, diff + 1], 1, big + small + 2),
        "Measure each one first, then SUBTRACT the smaller length from the bigger one. The word longer asks for the difference, not the total.",
        "Look at the two rulers. The " + two[0].n + " is on the top ruler and the " + two[1].n + " is on the bottom ruler. How many " + unitWord + " longer is the " + two[0].n + " than the " + two[1].n + "?"
      );
    }
    if (t === 4) {
      const e = pick(MG_ESTIMATE);
      const u = e.u;
      const key2 = e.v + " " + u;
      const cands = [e.v * 2, e.v + 5, Math.max(1, e.v - 1) === e.v ? e.v + 3 : Math.max(1, e.v - 1), e.v + 10, e.v * 3];
      const wrongs2 = [];
      for (const c of cands) {
        if (wrongs2.length >= 3) break;
        if (c === e.v) continue;
        const s = c + " " + u;
        if (wrongs2.indexOf(s) < 0) wrongs2.push(s);
      }
      return q(
        "About how long is " + e.a + "?",
        "",
        choicesFrom(key2, wrongs2, { n: 4 }),
        "Picture the object next to something you know. Your hand is about 5 inches across and a big step is about 1 foot, so use those to check your guess.",
        "About how long is " + e.a + "? Pick the best guess."
      );
    }
    if (t === 5) {
      const m = pick(MG_UNIT_TASK);
      return q(
        "Which unit would you use to measure " + m.what + "?",
        "",
        choicesFrom(m.u, m.w, { n: 4 }),
        m.why + " Match the size of the unit to the size of the job.",
        "Which unit would you use to measure " + m.what + "?"
      );
    }
    if (t === 6) {
      if (rint(0, 1)) {
        const feet = rint(2, 5);
        const inches = feet * 12;
        return q(
          "Sam measured one table two ways. He got " + feet + " and he got " + inches + ". Which number is the number of INCHES?",
          "",
          numChoices(inches, [feet, inches - 12, feet + 1, inches + 12], 1, 100),
          "Inches are smaller than feet, so it always takes MORE inches to cover the same table. The smaller the unit, the bigger the number.",
          "Sam measured one table two ways, in feet and in inches. He got " + feet + " and he got " + inches + ". Which of those numbers is the number of inches?"
        );
      }
      const small = rint(9, 14), big = rint(3, 5);
      const nm = pick(["a desk", "a rug", "a bench", "a shelf"]);
      return q(
        "Sam measured " + nm + " with short cubes and with long sticks. Which measure used the SHORT cubes?",
        MG_stack(
          rulerSVG(small, small, 0, { u: "short cubes", name: nm.slice(2), tint: MG_BLUE }),
          rulerSVG(big, big, 0, { u: "long sticks", name: nm.slice(2), tint: MG_GOLD })
        ),
        numChoices(small, [big, small - 1, big + 1, small + 1], 1, 40),
        "Short units are small, so you need MORE of them to cover the same thing. The bigger number always goes with the smaller unit.",
        "Look at the two rulers. The same " + nm.slice(2) + " was measured with short cubes and with long sticks. Which number tells how many SHORT cubes it took?"
      );
    }
    if (t === 7) {
      const o = pick(MG_OBJ_IN);
      const start = rint(20, 60), cut = rint(5, 15);
      if (rint(0, 1)) {
        const ans2 = start - cut;
        return q(
          cap(artA(o.n)) + " is " + start + " inches long. Sam cuts off " + cut + " inches. How long is the " + o.n + " now?",
          "",
          numChoices(ans2, [start + cut, ans2 - 1, ans2 + 1, ans2 - 10], 1, 120),
          "Cutting a piece off makes it SHORTER, so take away. You can count back by tens first and then by ones.",
          cap(artA(o.n)) + " is " + start + " inches long. Sam cuts off " + cut + " inches. How long is the " + o.n + " now, in inches?"
        );
      }
      const ans = start + cut;
      return q(
        cap(artA(o.n)) + " is " + start + " inches long. Sam tapes on " + cut + " more inches. How long is it now?",
        "",
        numChoices(ans, [start - cut, ans - 1, ans + 1, ans + 10], 1, 120),
        "Adding a piece makes it LONGER, so add. Start at the big number and count on, tens first.",
        cap(artA(o.n)) + " is " + start + " inches long. Sam tapes on " + cut + " more inches. How long is the " + o.n + " now, in inches?"
      );
    }
    if (t === 8) {
      const four = MG_take(MG_OBJ_IN, 4);
      const askLongest = rint(0, 1) === 1;
      const chain = four[0].n + " is longer than the " + four[1].n + ". The " + four[1].n + " is longer than the " + four[2].n + ". The " + four[2].n + " is longer than the " + four[3].n + ".";
      const key2 = askLongest ? four[0].n : four[3].n;
      const wrongs2 = four.map((o) => o.n).filter((n) => n !== key2);
      return q(
        "The " + chain + " Which one is the " + (askLongest ? "longest" : "shortest") + "?",
        "",
        choicesFrom(cap(key2), wrongs2.map(cap), { n: 4 }),
        "Line them up in your head from the statements. If A beats B and B beats C, then A beats C too, so the one at the " + (askLongest ? "top" : "bottom") + " of the line wins.",
        "Listen carefully. The " + chain + " Which one is the " + (askLongest ? "longest" : "shortest") + "?"
      );
    }
    if (t === 9) {
      const two = MG_take(MG_OBJ_IN, 2);
      const big = rint(12, 40), small = rint(4, big - 3);
      const diff = big - small;
      return q(
        "The " + two[0].n + " is " + big + " inches long. The " + two[1].n + " is " + small + " inches long. How much longer is the " + two[0].n + "?",
        "",
        numChoices(diff, [big + small, diff + 1, diff - 1, big], 1, 90),
        "How much longer means find the DIFFERENCE. Start at the smaller number and count up to the bigger one, or subtract.",
        "The " + two[0].n + " is " + big + " inches long. The " + two[1].n + " is " + small + " inches long. How many inches longer is the " + two[0].n + "?"
      );
    }
    const three = MG_take(MG_OBJ_IN, 3);
    const units = rint(9, 10);
    const lens = shuffle([rint(2, 3), rint(4, 6), rint(7, units - 1)]);
    const vis = MG_stack(
      rulerSVG(units, lens[0], 0, { u: unitWord, name: three[0].n, tint: MG_BLUE }),
      rulerSVG(units, lens[1], 0, { u: unitWord, name: three[1].n, tint: MG_GRN }),
      rulerSVG(units, lens[2], 0, { u: unitWord, name: three[2].n, tint: MG_GOLD })
    );
    const order = [0, 1, 2].sort((a, b) => lens[a] - lens[b]).map((i) => three[i].n);
    const key = order.join(", ");
    const perms = [[0, 2, 1], [1, 0, 2], [2, 1, 0], [1, 2, 0], [2, 0, 1]];
    const wrongs = [];
    for (const p of perms) {
      const s = p.map((i) => order[i]).join(", ");
      if (s !== key && wrongs.indexOf(s) < 0) wrongs.push(s);
      if (wrongs.length >= 3) break;
    }
    return q(
      "Which list puts them in order from SHORTEST to longest?",
      vis,
      choicesFrom(key, wrongs, { n: 4 }),
      "Measure all three first and write the numbers down. Then find the smallest number and build the list up from there.",
      "Look at the three rulers. There is " + three[0].a + ", " + three[1].a + " and " + three[2].a + ". Which answer puts them in order from shortest to longest?"
    );
  }
  function barGraphSVG(title, rows, opts) {
    opts = opts || {};
    const step = opts.step || 1;
    const vals = rows.map((r) => r.value);
    let max = opts.max || Math.ceil((Math.max.apply(null, vals) + 1) / step) * step;
    if (max < step * 2) max = step * 2;
    const n = rows.length;
    const barW = n >= 5 ? 46 : 54, gap = n >= 5 ? 16 : 24;
    const AX = 46, TOP = title ? 40 : 16, PLOT = 190, LBL = 44;
    const plotW = n * barW + (n - 1) * gap;
    const W = AX + plotW + 26, H = TOP + PLOT + LBL;
    const Y = (v) => MG_r(TOP + PLOT * (1 - v / max));
    let s = "";
    if (title) s += MG_txt(W / 2, 26, title, 17, MG_INK, 800);
    for (let v = 0; v <= max; v += step) {
      const y = Y(v);
      s += '<line x1="' + AX + '" y1="' + y + '" x2="' + (W - 14) + '" y2="' + y + '" stroke="' + (v === 0 ? MG_INK : MG_EDGE) + '" stroke-width="' + (v === 0 ? 3 : 2) + '"/>';
      s += MG_txt(AX - 10, y + 5, String(v), 14, MG_INK, 800, "end");
    }
    s += '<line x1="' + AX + '" y1="' + TOP + '" x2="' + AX + '" y2="' + Y(0) + '" stroke="' + MG_INK + '" stroke-width="3"/>';
    const tints = [MG_BLUE, MG_GOLD, MG_GRN, MG_PUR, MG_RED];
    rows.forEach((r, i) => {
      const x = AX + 10 + i * (barW + gap);
      const y = Y(r.value), h = MG_r(Y(0) - y);
      s += '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + Math.max(h, 2) + '" rx="4" fill="' + (r.tint || tints[i % tints.length]) + '" stroke="' + MG_INK + '" stroke-width="2.5"/>';
      s += MG_txt(x + barW / 2, TOP + PLOT + 22, r.label, 14, MG_INK, 800);
    });
    if (opts.axis) s += MG_txt(W / 2, H - 8, opts.axis, 13, MG_INK, 700);
    const data = ' data-labels="' + MG_esc(rows.map((r) => r.label).join(",")) + '" data-values="' + vals.join(",") + '" data-max="' + max + '" data-step="' + step + '"';
    return MG_svg(W, H, s, Math.min(W, 520), data);
  }
  function linePlotSVG(title, data) {
    const lo = Math.min.apply(null, data), hi = Math.max.apply(null, data);
    const min = lo, max = hi;
    const n = max - min + 1;
    const counts = {};
    data.forEach((v) => {
      counts[v] = (counts[v] || 0) + 1;
    });
    const tallest = Math.max.apply(null, Object.keys(counts).map((k) => counts[k]));
    const PAD = 34;
    let sp = 52;
    let W = PAD * 2 + sp * (n - 1);
    if (W > 560) {
      sp = (560 - PAD * 2) / (n - 1);
      W = 560;
    }
    const lines = !title ? [] : title.length * 10 + 16 > W && title.indexOf(" in ") > 0 ? [title.slice(0, title.lastIndexOf(" in ")), title.slice(title.lastIndexOf(" in ") + 1)] : [title];
    W = Math.max(W, Math.max.apply(null, [0].concat(lines.map((t) => t.length))) * 10 + 16);
    const LEFT = (W - sp * (n - 1)) / 2;
    const TOP = lines.length ? 16 + lines.length * 22 : 14;
    const rowH = 24;
    const lineY = TOP + tallest * rowH + 14;
    const H = lineY + 46;
    const X = (v) => MG_r(LEFT + (v - min) * sp);
    let s = "";
    lines.forEach((t, i) => {
      s += MG_txt(W / 2, 25 + i * 22, t, 17, MG_INK, 800);
    });
    s += '<line x1="' + MG_r(LEFT - 16) + '" y1="' + lineY + '" x2="' + MG_r(W - LEFT + 16) + '" y2="' + lineY + '" stroke="' + MG_INK + '" stroke-width="4" stroke-linecap="round"/>';
    for (let v = min; v <= max; v++) {
      const x = X(v);
      s += '<line x1="' + x + '" y1="' + (lineY - 7) + '" x2="' + x + '" y2="' + (lineY + 7) + '" stroke="' + MG_INK + '" stroke-width="3"/>';
      s += MG_txt(x, lineY + 26, String(v), 15, MG_INK, 800);
      const c = counts[v] || 0;
      for (let i = 0; i < c; i++) {
        s += MG_txt(x, lineY - 16 - i * rowH, "X", 19, MG_BLUE, 800);
      }
    }
    const data2 = ' data-min="' + min + '" data-max="' + max + '" data-values="' + data.slice().sort((a, b) => a - b).join(",") + '"';
    return MG_svg(W, H, s, Math.min(W, 520), data2);
  }
  const MG_TOPICS = [
    {
      t: "Favorite Fruit",
      v: "chose",
      who: "children",
      c: [
        { l: "Apple", s: "apples" },
        { l: "Grape", s: "grapes" },
        { l: "Peach", s: "peaches" },
        { l: "Plum", s: "plums" }
      ]
    },
    {
      t: "Pets We Have",
      v: "have",
      who: "children",
      c: [
        { l: "Dog", s: "dogs" },
        { l: "Cat", s: "cats" },
        { l: "Fish", s: "fish" },
        { l: "Bird", s: "birds" }
      ]
    },
    {
      t: "How We Get To School",
      v: "take",
      who: "children",
      c: [
        { l: "Bus", s: "the bus" },
        { l: "Car", s: "the car" },
        { l: "Train", s: "the train" },
        { l: "Van", s: "the van" }
      ]
    },
    {
      t: "Recess Games",
      v: "picked",
      who: "children",
      c: [
        { l: "Tag", s: "tag" },
        { l: "Ball", s: "ball" },
        { l: "Swing", s: "swings" },
        { l: "Slide", s: "the slide" }
      ]
    },
    {
      t: "Snack Day",
      v: "picked",
      who: "children",
      c: [
        { l: "Apple", s: "apples" },
        { l: "Chips", s: "chips" },
        { l: "Corn", s: "corn" },
        { l: "Cheese", s: "cheese" }
      ]
    },
    {
      t: "Stickers We Won",
      v: "won",
      who: "friends",
      c: [
        { l: "Star", s: "stars" },
        { l: "Moon", s: "moons" },
        { l: "Heart", s: "hearts" },
        { l: "Bolt", s: "bolts" }
      ]
    }
  ];
  function MG_graphVals(k, step, lo, hi) {
    const pool = [];
    for (let v = lo; v <= hi; v += step) pool.push(v);
    return shuffle(pool).slice(0, k);
  }
  function MG_barSpoken(topic) {
    return "Look at the bar graph called " + topic.t + ". The numbers up the side tell how many. ";
  }
  function MG_star(cx, cy, r, fill) {
    let pts = [];
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r * 0.42 : r;
      const a = Math.PI / 5 * i - Math.PI / 2;
      pts.push(MG_r(cx + rad * Math.cos(a)) + "," + MG_r(cy + rad * Math.sin(a)));
    }
    return '<polygon points="' + pts.join(" ") + '" fill="' + fill + '"/>';
  }
  function tallySVG(title, rows) {
    const GW = 66, MW = 9, MH = 26;
    const most = Math.max.apply(null, rows.map((r) => r.value));
    const wide = Math.floor(most / 5) * GW + most % 5 * MW;
    const LBL = 118, TOP = title ? 46 : 16, RH = 44;
    const W = LBL + wide + 34, H = TOP + rows.length * RH + 12;
    let s = "";
    if (title) s += MG_txt(W / 2, 28, title, 17, MG_INK, 800);
    rows.forEach((r, i) => {
      const y = TOP + i * RH, mid = y + RH / 2;
      if (i) s += '<line x1="14" y1="' + y + '" x2="' + (W - 14) + '" y2="' + y + '" stroke="' + MG_EDGE + '" stroke-width="2"/>';
      s += MG_txt(LBL - 14, mid + 6, r.label, 15, MG_INK, 800, "end");
      const top = MG_r(mid - MH / 2), bot = MG_r(mid + MH / 2);
      let x = LBL, left = r.value;
      while (left >= 5) {
        for (let k = 0; k < 4; k++)
          s += '<line x1="' + (x + k * MW) + '" y1="' + top + '" x2="' + (x + k * MW) + '" y2="' + bot + '" stroke="' + MG_INK + '" stroke-width="3"/>';
        s += '<line x1="' + (x - 4) + '" y1="' + (bot - 2) + '" x2="' + (x + 4 * MW - 5) + '" y2="' + (top + 2) + '" stroke="' + MG_RED + '" stroke-width="3"/>';
        x += GW;
        left -= 5;
      }
      for (let k = 0; k < left; k++)
        s += '<line x1="' + (x + k * MW) + '" y1="' + top + '" x2="' + (x + k * MW) + '" y2="' + bot + '" stroke="' + MG_INK + '" stroke-width="3"/>';
    });
    s += '<line x1="' + (LBL - 8) + '" y1="' + TOP + '" x2="' + (LBL - 8) + '" y2="' + (TOP + rows.length * RH) + '" stroke="' + MG_INK + '" stroke-width="3"/>';
    return MG_svg(W, H, s, Math.min(W, 520));
  }
  function pictoSVG(title, rows, per) {
    const SW = 30, LBL = 118, TOP = title ? 68 : 16, RH = 38;
    const most = Math.max.apply(null, rows.map((r) => Math.round(r.value / per)));
    const W = LBL + most * SW + 26, H = TOP + rows.length * RH + 14;
    const tints = [MG_BLUE, MG_GOLD, MG_GRN, MG_PUR, MG_RED];
    let s = "";
    if (title) s += MG_txt(W / 2, 26, title, 17, MG_INK, 800);
    s += MG_star(W / 2 - 62, 46, 10, MG_GOLD);
    s += MG_txt(
      W / 2 - 46,
      51,
      "stands for " + per + (per === 1 ? " child" : " children"),
      14,
      MG_INK,
      700,
      "start"
    );
    rows.forEach((r, i) => {
      const y = TOP + i * RH, mid = y + RH / 2;
      if (i) s += '<line x1="14" y1="' + y + '" x2="' + (W - 14) + '" y2="' + y + '" stroke="' + MG_EDGE + '" stroke-width="2"/>';
      s += MG_txt(LBL - 14, mid + 6, r.label, 15, MG_INK, 800, "end");
      const n = Math.round(r.value / per);
      for (let k = 0; k < n; k++) s += MG_star(LBL + 14 + k * SW, mid, 12, tints[i % 5]);
    });
    s += '<line x1="' + (LBL - 8) + '" y1="' + TOP + '" x2="' + (LBL - 8) + '" y2="' + (TOP + rows.length * RH) + '" stroke="' + MG_INK + '" stroke-width="3"/>';
    return MG_svg(W, H, s, Math.min(W, 520));
  }
  function genTally(L) {
    L = L || 1;
    const topic = pick(MG_TOPICS), cats = topic.c.slice(0, 4);
    const hi = L <= 1 ? 12 : L === 2 ? 17 : 19;
    const vals = MG_graphVals(4, 1, L <= 1 ? 3 : 5, hi);
    const rows = cats.map((c, i) => ({ label: c.l, value: vals[i] }));
    const G = tallySVG(topic.t, rows);
    const intro = "Look at the tally chart called " + topic.t + ". A bundle of four standing marks with one mark struck across them counts as five. ";
    const fives = "Tally marks come in bundles of five. Count the bundles by five, five, ten, fifteen, and then add the leftover single marks one at a time.";
    const t = L <= 1 ? pick([1, 1, 2, 3]) : pick([1, 2, 3, 4, 4]);
    if (t === 1) {
      const i = rint(0, 3), v = vals[i];
      return q(
        "How many " + topic.who + " " + topic.v + " " + cats[i].s + "?",
        G,
        numChoices(v, [Math.floor(v / 5) + v % 5, v - 5, v + 1, v - 1], 1, 30),
        fives,
        intro + "How many " + topic.who + " " + topic.v + " " + cats[i].s + "?"
      );
    }
    if (t === 2) {
      const best = cats[vals.indexOf(Math.max.apply(null, vals))].l;
      return q(
        "Which one got the MOST marks?",
        G,
        choicesFrom(best, cats.map((c) => c.l).filter((x) => x !== best)),
        "The longest row of marks is the winner. You can see it without counting, but count it anyway to be sure, because a bundle of five is wider than five single marks.",
        intro + "Which one got the most marks?"
      );
    }
    if (t === 3) {
      const ord = [0, 1, 2, 3].sort((a2, b2) => vals[b2] - vals[a2]);
      const a = ord[0], b = ord[3], d = vals[a] - vals[b];
      return q(
        "How many more " + topic.who + " " + topic.v + " " + cats[a].s + " than " + cats[b].s + "?",
        G,
        numChoices(d, [vals[a] + vals[b], vals[a], d + 1, d - 1], 1, 40),
        "Count each row first and write both numbers down. How many MORE means take the smaller number away from the bigger one. Do not add them together.",
        intro + "How many more " + topic.who + " " + topic.v + " " + cats[a].s + " than " + cats[b].s + "?"
      );
    }
    const sum = vals.reduce((x, y) => x + y, 0);
    return q(
      "How many " + topic.who + " are on the whole chart?",
      G,
      numChoices(sum, [sum - vals[0], sum + 1, sum - 1, sum - 5], 1, 80),
      "The whole chart means every row added together. Count each row on its own first, then add the four numbers. Adding the two biggest first keeps it tidy.",
      intro + "How many " + topic.who + " are on the whole chart?"
    );
  }
  function genPicto(L) {
    L = L || 1;
    const per = L <= 1 ? 1 : 2;
    const topic = pick(MG_TOPICS), cats = topic.c.slice(0, 4);
    const vals = per === 1 ? MG_graphVals(4, 1, 2, 8) : MG_graphVals(4, 2, 4, 16);
    const rows = cats.map((c, i) => ({ label: c.l, value: vals[i] }));
    const G = pictoSVG(topic.t, rows, per);
    const intro = "Look at the picture graph called " + topic.t + ". Each star stands for " + (per === 1 ? "one child" : "two children") + ". ";
    const key = per === 1 ? "In this graph one star means one child, so counting the stars in the row gives you the answer straight away." : "Read the key before you count. Each star is worth two children, so the number of stars is only half the answer. Count the stars, then count them again by twos.";
    const t = per === 1 ? pick([1, 1, 2, 3]) : pick([1, 1, 3, 4, 5]);
    if (t === 1) {
      const i = rint(0, 3), v = vals[i];
      return q(
        "How many " + topic.who + " " + topic.v + " " + cats[i].s + "?",
        G,
        numChoices(v, [v / per, v + per, v - per, v + 1], 1, 30),
        key,
        intro + "How many " + topic.who + " " + topic.v + " " + cats[i].s + "?"
      );
    }
    if (t === 2) {
      const worst = cats[vals.indexOf(Math.min.apply(null, vals))].l;
      return q(
        "Which one got the FEWEST stars?",
        G,
        choicesFrom(worst, cats.map((c) => c.l).filter((x) => x !== worst)),
        "Fewest means the smallest number of them. Look for the shortest row of stars.",
        intro + "Which one got the fewest stars?"
      );
    }
    if (t === 3) {
      const ord = [0, 1, 2, 3].sort((a2, b2) => vals[b2] - vals[a2]);
      const a = ord[0], b = ord[3], d = vals[a] - vals[b];
      return q(
        "How many more " + topic.who + " " + topic.v + " " + cats[a].s + " than " + cats[b].s + "?",
        G,
        numChoices(d, [d / per, vals[a] + vals[b], vals[a], d + 1], 1, 40),
        per === 1 ? "Work out both rows first, then take the smaller number away from the bigger one." : "Two traps sit in this one. Turn each row into children before you compare, and then subtract instead of adding. Counting the extra stars alone gives you half.",
        intro + "How many more " + topic.who + " " + topic.v + " " + cats[a].s + " than " + cats[b].s + "?"
      );
    }
    if (t === 4) {
      const i = rint(0, 3), v = vals[i], n = v / per;
      return q(
        "If " + v + " more " + topic.who + " " + topic.v + " " + cats[i].s + ", how many NEW stars would you draw?",
        G,
        numChoices(n, [v, n + 1, n - 1, n + per], 1, 20),
        "Going the other way now. Each star is worth two children, so every two children need one star. Split the number into twos and count how many twos you get.",
        intro + "If " + v + " more " + topic.who + " " + topic.v + " " + cats[i].s + ", how many new stars would you draw?"
      );
    }
    const sum = vals.reduce((x, y) => x + y, 0);
    return q(
      "How many " + topic.who + " are on the whole graph?",
      G,
      numChoices(sum, [sum / per, sum - vals[0], sum + per, sum - per], 1, 90),
      "Every row has to become children before you add. Turn each row into children by counting its stars twice over, then add the four numbers together.",
      intro + "How many " + topic.who + " are on the whole graph?"
    );
  }
  function genGraph(L) {
    L = L || 1;
    const set = L <= 1 ? [1, 1, 5, 6, 2, 4] : L === 2 ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [2, 3, 4, 7, 8, 9, 10, 11, 11];
    const t = pick(set);
    const topic = pick(MG_TOPICS);
    const step = L <= 1 ? 1 : pick([1, 2, 2]);
    const k = t === 8 ? 3 : 4;
    const cats = topic.c.slice(0, k);
    const vals = step === 1 ? MG_graphVals(k, 1, 1, 9) : MG_graphVals(k, 2, 2, 14);
    const rows = cats.map((c, i) => ({ label: c.l, value: vals[i] }));
    const G = () => barGraphSVG(topic.t, rows, { step, axis: "number of " + topic.who });
    const misread = (v) => step === 2 ? v / 2 : v + 2;
    if (t === 1) {
      const i = rint(0, k - 1), v = vals[i];
      return q(
        "How many " + topic.who + " " + topic.v + " " + cats[i].s + "?",
        G(),
        numChoices(v, [misread(v), v + 1, v - 1, v + 2], 1, 20),
        "Put your finger on the top of that bar and slide straight across to the numbers. Read the number the bar reaches, not how many lines you crossed.",
        MG_barSpoken(topic) + "How many " + topic.who + " " + topic.v + " " + cats[i].s + "?"
      );
    }
    if (t === 2) {
      const idx2 = [0, 1, 2, 3].slice(0, k).sort((a, b) => vals[b] - vals[a]);
      const hi2 = idx2[0], lo = idx2[k - 1];
      const d = vals[hi2] - vals[lo];
      return q(
        "How many more " + topic.who + " " + topic.v + " " + cats[hi2].s + " than " + cats[lo].s + "?",
        G(),
        numChoices(d, [vals[hi2] + vals[lo], vals[hi2], d + 1, d - 1], 1, 30),
        "How many MORE means compare the two bars. Read both numbers, then subtract the smaller from the bigger. Do not add them.",
        MG_barSpoken(topic) + "How many more " + topic.who + " " + topic.v + " " + cats[hi2].s + " than " + cats[lo].s + "?"
      );
    }
    if (t === 3) {
      const idx2 = [0, 1, 2, 3].slice(0, k).sort((a, b) => vals[b] - vals[a]);
      const hi2 = idx2[0], lo = idx2[k - 1];
      const d = vals[hi2] - vals[lo];
      return q(
        "How many fewer " + topic.who + " " + topic.v + " " + cats[lo].s + " than " + cats[hi2].s + "?",
        G(),
        numChoices(d, [vals[lo], vals[hi2] + vals[lo], d + 1, d - 1], 1, 30),
        "Fewer is a compare word, just like more. Find both bars, then take the smaller number away from the bigger one.",
        MG_barSpoken(topic) + "How many fewer " + topic.who + " " + topic.v + " " + cats[lo].s + " than " + cats[hi2].s + "?"
      );
    }
    if (t === 4) {
      const two = MG_take([0, 1, 2, 3].slice(0, k), 2);
      const sum = vals[two[0]] + vals[two[1]];
      return q(
        "How many " + topic.who + " " + topic.v + " " + cats[two[0]].s + " or " + cats[two[1]].s + "?",
        G(),
        numChoices(sum, [Math.abs(vals[two[0]] - vals[two[1]]), sum + 1, sum - 1, sum + 2], 1, 40),
        "The word OR here means put the two groups together. Read both bars and add the two numbers.",
        MG_barSpoken(topic) + "How many " + topic.who + " " + topic.v + " " + cats[two[0]].s + " or " + cats[two[1]].s + "? Put those two groups together."
      );
    }
    if (t === 5) {
      let hi2 = 0;
      for (let i = 1; i < k; i++) if (vals[i] > vals[hi2]) hi2 = i;
      return q(
        "Which one did the MOST " + topic.who + " pick?",
        G(),
        choicesFrom(cats[hi2].l, cats.filter((_, i) => i !== hi2).map((c) => c.l), { n: 4 }),
        "The most means the TALLEST bar. Look across the tops of the bars and find the one that reaches highest.",
        MG_barSpoken(topic) + "Which one did the most " + topic.who + " pick?"
      );
    }
    if (t === 6) {
      let lo = 0;
      for (let i = 1; i < k; i++) if (vals[i] < vals[lo]) lo = i;
      return q(
        "Which one did the FEWEST " + topic.who + " pick?",
        G(),
        choicesFrom(cats[lo].l, cats.filter((_, i) => i !== lo).map((c) => c.l), { n: 4 }),
        "The fewest means the SHORTEST bar. The shortest bar always stops closest to the zero line.",
        MG_barSpoken(topic) + "Which one did the fewest " + topic.who + " pick?"
      );
    }
    if (t === 7) {
      const sum = vals.reduce((a, b) => a + b, 0);
      return q(
        "How many " + topic.who + " are in the whole graph?",
        G(),
        numChoices(sum, [sum - vals[0], Math.max.apply(null, vals), sum + 1, sum - 1], 1, 70),
        "Read every bar and write its number down first. Then add all of the numbers, two at a time, so nothing gets skipped.",
        MG_barSpoken(topic) + "How many " + topic.who + " are counted in the whole graph? Add every bar."
      );
    }
    if (t === 8) {
      const order = [0, 1, 2].sort((a, b) => vals[b] - vals[a]).map((i) => cats[i].l);
      const key = order.join(", ");
      const perms = [[0, 2, 1], [1, 0, 2], [2, 1, 0], [1, 2, 0], [2, 0, 1]];
      const wrongs = [];
      for (const p of perms) {
        const s = p.map((i) => order[i]).join(", ");
        if (s !== key && wrongs.indexOf(s) < 0) wrongs.push(s);
        if (wrongs.length >= 3) break;
      }
      return q(
        "Which list puts them in order from the MOST to the fewest?",
        G(),
        choicesFrom(key, wrongs, { n: 4 }),
        "Read each bar and jot the three numbers down. Then start your list with the biggest number and work down.",
        MG_barSpoken(topic) + "Which answer puts them in order from the most to the fewest?"
      );
    }
    if (t === 9 || t === 10) {
      const thing = pick([
        { n: "pencils", u: "inches", lo: 3 },
        { n: "ribbons", u: "inches", lo: 4 },
        { n: "worms", u: "centimeters", lo: 5 },
        { n: "leaves", u: "centimeters", lo: 6 },
        { n: "sticks", u: "inches", lo: 5 }
      ]);
      const lo = thing.lo, span = 4;
      const data = [];
      const counts = {};
      for (let v = lo; v < lo + span; v++) {
        const c = rint(v === lo || v === lo + span - 1 ? 1 : 1, 4);
        counts[v] = c;
        for (let i = 0; i < c; i++) data.push(v);
      }
      const title = "Length of our " + thing.n + " in " + thing.u;
      const vis = linePlotSVG(title, data);
      if (t === 9) {
        const target = rint(lo, lo + span - 1);
        const c = counts[target];
        return q(
          "How many " + thing.n + " are " + target + " " + thing.u + " long?",
          vis,
          numChoices(c, [target, c + 1, c - 1, c + 2], 0, 12),
          "Find that number on the line first, then count the X marks stacked straight above it. Each X stands for one object.",
          "Look at the line plot called " + title + ". Each X stands for one object. How many " + thing.n + " are " + target + " " + thing.u + " long?"
        );
      }
      if (rint(0, 1)) {
        const total = data.length;
        return q(
          "How many " + thing.n + " were measured in all?",
          vis,
          numChoices(total, [total - counts[lo], span, total + 1, total - 1], 1, 30),
          "Every X is one object. Count the X marks over each number, write those counts down, then add them all together.",
          "Look at the line plot called " + title + ". Each X stands for one object. How many " + thing.n + " were measured in all?"
        );
      }
      const cut = rint(lo, lo + span - 2);
      let longer = 0;
      for (let v = cut + 1; v < lo + span; v++) longer += counts[v];
      return q(
        "How many " + thing.n + " are LONGER than " + cut + " " + thing.u + "?",
        vis,
        numChoices(longer, [counts[cut], longer + counts[cut], longer + 1, longer - 1], 0, 30),
        "Longer than " + cut + " means every number to the RIGHT of " + cut + ", and not " + cut + " itself. Count all of those X marks together.",
        "Look at the line plot called " + title + ". Each X stands for one object. How many " + thing.n + " are longer than " + cut + " " + thing.u + "?"
      );
    }
    const idx = [0, 1, 2, 3].slice(0, k).sort((a, b) => vals[b] - vals[a]);
    const hi = idx[0], lo2 = idx[k - 1];
    if (rint(0, 1)) {
      const add = rint(2, 5);
      const ans = vals[lo2] + add;
      return q(
        add + " more " + topic.who + " " + topic.v + " " + cats[lo2].s + " the next day. How many " + topic.v + " " + cats[lo2].s + " then?",
        G(),
        numChoices(ans, [vals[lo2], add, ans + 1, ans - 1], 1, 30),
        "Read the bar first to find the starting number, then count on. The graph gives you the start, the story gives you the change.",
        MG_barSpoken(topic) + "Then " + add + " more " + topic.who + " " + topic.v + " " + cats[lo2].s + " the next day. How many " + topic.who + " " + topic.v + " " + cats[lo2].s + " then?"
      );
    }
    const need = vals[hi] - vals[lo2];
    return q(
      "How many more " + topic.who + " would have to pick " + cats[lo2].s + " so it TIES with " + cats[hi].s + "?",
      G(),
      numChoices(need, [vals[hi], vals[lo2], need + 1, vals[hi] + vals[lo2]], 1, 30),
      "To tie means to reach the same height. Find how far the short bar has to grow, which is the difference between the two numbers.",
      MG_barSpoken(topic) + "How many more " + topic.who + " would have to pick " + cats[lo2].s + " so that it ties with " + cats[hi].s + "?"
    );
  }
  function partitionSVG(shape, parts, equal, opts) {
    opts = opts || {};
    parts = Math.max(1, Math.min(4, Math.round(parts)));
    const letter = opts.letter || "";
    const shade = !!opts.shade;
    const v = typeof opts.v === "number" ? opts.v : 0;
    const CAP2 = letter ? 26 : 6;
    const FILL = "#FFF3D6", SH = "#F5B02E", LINE = MG_INK;
    let W, H, body = "";
    if (shape === "circle") {
      W = 132;
      H = 132 + CAP2;
      const cx = 66, cy = 66, r = 54;
      if (shade && parts > 1 && equal) {
        const a0 = -90, a1 = -90 + 360 / parts;
        const p0 = [MG_r(cx + r * Math.cos(a0 * Math.PI / 180)), MG_r(cy + r * Math.sin(a0 * Math.PI / 180))];
        const p1 = [MG_r(cx + r * Math.cos(a1 * Math.PI / 180)), MG_r(cy + r * Math.sin(a1 * Math.PI / 180))];
        const largeArc = 360 / parts > 180 ? 1 : 0;
        body += '<path d="M ' + cx + " " + cy + " L " + p0[0] + " " + p0[1] + " A " + r + " " + r + " 0 " + largeArc + " 1 " + p1[0] + " " + p1[1] + ' Z" fill="' + SH + '"/>';
      } else if (shade && parts === 1) {
        body += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + SH + '"/>';
      }
      body = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + FILL + '" stroke="' + LINE + '" stroke-width="4"/>' + body + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + LINE + '" stroke-width="4"/>';
      let angs = [];
      if (parts === 2) angs = equal ? [-90, 90] : [];
      if (parts === 3) angs = equal ? [-90, 30, 150] : [-90, 10, 60];
      if (parts === 4) angs = equal ? [-90, 0, 90, 180] : [-90, -20, 40, 160];
      if (parts === 2 && !equal) {
        const off = 22, half = MG_r(Math.sqrt(r * r - off * off));
        body += '<line x1="' + MG_r(cx - half) + '" y1="' + (cy - off) + '" x2="' + MG_r(cx + half) + '" y2="' + (cy - off) + '" stroke="' + LINE + '" stroke-width="4"/>';
      }
      angs.forEach((a) => {
        const x = MG_r(cx + r * Math.cos(a * Math.PI / 180)), y = MG_r(cy + r * Math.sin(a * Math.PI / 180));
        body += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x + '" y2="' + y + '" stroke="' + LINE + '" stroke-width="4"/>';
      });
    } else {
      const wide = shape === "rectangle";
      const BW = wide ? 160 : 116, BH = wide ? 96 : 116, P = 10;
      W = BW + P * 2;
      H = BH + P * 2 + CAP2;
      const cuts = [];
      if (parts > 1) {
        if (equal) {
          for (let i = 1; i < parts; i++) cuts.push(i / parts);
        } else {
          const un = { 2: [0.3], 3: [0.2, 0.46], 4: [0.14, 0.38, 0.55] };
          un[parts].forEach((c) => cuts.push(c));
        }
      }
      const vertical = wide ? true : v % 2 === 0 || shade || parts === 3;
      const quad = !wide && parts === 4 && equal && !shade && v % 3 === 2;
      if (shade) {
        const w0 = MG_r(BW * (cuts.length ? cuts[0] : 1));
        body += '<rect x="' + P + '" y="' + P + '" width="' + (vertical ? w0 : BW) + '" height="' + (vertical ? BH : MG_r(BH * (cuts.length ? cuts[0] : 1))) + '" fill="' + SH + '"/>';
      }
      body = '<rect x="' + P + '" y="' + P + '" width="' + BW + '" height="' + BH + '" rx="4" fill="' + FILL + '" stroke="' + LINE + '" stroke-width="4"/>' + body + '<rect x="' + P + '" y="' + P + '" width="' + BW + '" height="' + BH + '" rx="4" fill="none" stroke="' + LINE + '" stroke-width="4"/>';
      if (quad) {
        body += '<line x1="' + MG_r(P + BW / 2) + '" y1="' + P + '" x2="' + MG_r(P + BW / 2) + '" y2="' + (P + BH) + '" stroke="' + LINE + '" stroke-width="4"/>';
        body += '<line x1="' + P + '" y1="' + MG_r(P + BH / 2) + '" x2="' + (P + BW) + '" y2="' + MG_r(P + BH / 2) + '" stroke="' + LINE + '" stroke-width="4"/>';
      } else {
        cuts.forEach((c) => {
          if (vertical) {
            const x = MG_r(P + BW * c);
            body += '<line x1="' + x + '" y1="' + P + '" x2="' + x + '" y2="' + (P + BH) + '" stroke="' + LINE + '" stroke-width="4"/>';
          } else {
            const y = MG_r(P + BH * c);
            body += '<line x1="' + P + '" y1="' + y + '" x2="' + (P + BW) + '" y2="' + y + '" stroke="' + LINE + '" stroke-width="4"/>';
          }
        });
      }
    }
    if (letter) body += MG_txt(W / 2, H - 7, letter, 19, MG_INK, 800);
    const data = ' data-shape="' + shape + '" data-parts="' + parts + '" data-equal="' + (equal ? 1 : 0) + '"' + (letter ? ' data-letter="' + MG_esc(letter) + '"' : "");
    return MG_svg(W, H, body, W + 20, data);
  }
  function MG_row(items) {
    return '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px">' + items.map((s) => '<div style="flex:0 0 auto;width:120px">' + s + "</div>").join("") + "</div>";
  }
  const MG_LETTERS = ["A", "B", "C", "D"];
  const MG_PARTNAME = { 1: "one whole", 2: "one half", 3: "one third", 4: "one fourth" };
  const MG_PARTPL = { 1: "wholes", 2: "halves", 3: "thirds", 4: "fourths" };
  const MG_SHAPES3 = ["circle", "square", "rectangle"];
  const MG_SHAPEA = { circle: "circle", square: "square", rectangle: "rectangle" };
  function genPartition(L) {
    L = L || 1;
    const set = L <= 1 ? [1, 2, 3, 8, 8] : L === 2 ? [1, 2, 3, 4, 6, 8] : [2, 3, 4, 5, 6, 7];
    const t = pick(set);
    const shape = pick(MG_SHAPES3);
    const sName = MG_SHAPEA[shape];
    if (t === 1) {
      const target = rint(2, 4);
      const counts = shuffle([1, 2, 3, 4]);
      const items = counts.map((c, i) => partitionSVG(shape, c, true, { letter: MG_LETTERS[i], v: i }));
      const keyIdx = counts.indexOf(target);
      return q(
        "Which " + sName + " is cut into " + MG_PARTPL[target] + "?",
        MG_row(items),
        choicesFrom(MG_LETTERS[keyIdx], MG_LETTERS.filter((_, i) => i !== keyIdx), { n: 4 }),
        MG_PARTPL[target] + " means exactly " + target + " EQUAL parts. Count the parts, and check that every part is the same size.",
        "Look at the four shapes labelled A, B, C and D. Which one is cut into " + MG_PARTPL[target] + "? Remember, " + MG_PARTPL[target] + " means " + target + " equal parts."
      );
    }
    if (t === 2) {
      const askEqual = rint(0, 1) === 1;
      const counts = [rint(2, 4), rint(2, 4), rint(2, 4), rint(2, 4)];
      const keyIdx = rint(0, 3);
      const items = counts.map((c, i) => partitionSVG(shape, c, askEqual ? i === keyIdx : i !== keyIdx, { letter: MG_LETTERS[i], v: i }));
      return q(
        "Which " + sName + " is " + (askEqual ? "cut into EQUAL parts" : "NOT cut into equal parts") + "?",
        MG_row(items),
        choicesFrom(MG_LETTERS[keyIdx], MG_LETTERS.filter((_, i) => i !== keyIdx), { n: 4 }),
        "Equal parts are the same size as each other, so they would match if you cut them out and stacked them. Compare the parts inside each shape, not the number of parts.",
        "Look at the four shapes labelled A, B, C and D. Which one is " + (askEqual ? "cut into equal parts, where every part is the same size" : "NOT cut into equal parts, so its parts are different sizes") + "?"
      );
    }
    if (t === 3) {
      const n2 = rint(1, 4);
      const names = [MG_PARTNAME[1], MG_PARTNAME[2], MG_PARTNAME[3], MG_PARTNAME[4]];
      const key = MG_PARTNAME[n2];
      return q(
        n2 === 1 ? "This " + sName + " is not cut at all. What do we call all of it?" : "This " + sName + " is cut into " + n2 + " equal parts. What is ONE part called?",
        partitionSVG(shape, n2, true, { v: 0 }),
        choicesFrom(key, names.filter((x) => x !== key), { n: 4 }),
        "The NAME comes from how many equal parts there are in the whole shape. Two equal parts give halves, three give thirds, four give fourths.",
        n2 === 1 ? "Look at the " + sName + ". It is not cut into any parts. What do we call all of it?" : "Look at the " + sName + ". It is cut into " + n2 + " equal parts. What is one of those parts called?"
      );
    }
    if (t === 4) {
      const n2 = rint(2, 4);
      return q(
        "How many " + MG_PARTPL[n2] + " make one whole?",
        partitionSVG(shape, n2, true, { v: 1 }),
        numChoices(n2, [n2 + 1, n2 - 1, n2 + 2, 1], 1, 8),
        "The name tells you the number. " + cap(MG_PARTPL[n2]) + " come from cutting a whole into " + n2 + " equal parts, so it takes all " + n2 + " of them to build the whole back up.",
        "Look at the " + sName + ". How many " + MG_PARTPL[n2] + " make one whole?"
      );
    }
    if (t === 5) {
      const pair = pick([[1, 2], [1, 3], [1, 4], [2, 4]]);
      const ans = pair[1] / pair[0];
      const vis = MG_row([
        partitionSVG("square", pair[0], true, { letter: "A", v: 0 }),
        partitionSVG("square", pair[1], true, { letter: "B", v: 0 })
      ]);
      return q(
        "Square A and square B are the same size. How many of B’s parts cover ONE part of A?",
        vis,
        numChoices(ans, [pair[1], pair[0], ans + 1, ans - 1], 1, 8),
        "The whole never changes, only the number of cuts. Smaller parts are thinner, so it takes more of them to cover the same space.",
        "Look at the two squares. They are the same size. Square A is cut into " + pair[0] + (pair[0] === 1 ? " part" : " equal parts") + " and square B is cut into " + pair[1] + " equal parts. How many of square B parts does it take to cover one part of square A?"
      );
    }
    if (t === 6) {
      const askBig = rint(0, 1) === 1;
      const counts = shuffle([1, 2, 3, 4]);
      const sh = pick(["square", "circle"]);
      const items = counts.map((c, i) => partitionSVG(sh, c, true, { letter: MG_LETTERS[i], shade: true }));
      const want = askBig ? 1 : 4;
      const keyIdx = counts.indexOf(want);
      return q(
        "One part is shaded in each " + sh + ". Which shaded part is the " + (askBig ? "BIGGEST" : "SMALLEST") + "?",
        MG_row(items),
        choicesFrom(MG_LETTERS[keyIdx], MG_LETTERS.filter((_, i) => i !== keyIdx), { n: 4 }),
        askBig ? "All four shapes are the same size, so the one cut into the FEWEST parts has the biggest pieces. Fewer cuts always means bigger pieces." : "All four shapes are the same size, so the one cut into the MOST parts has the smallest pieces. More cuts always means smaller pieces.",
        "Look at the four " + sh + "s labelled A, B, C and D. They are all the same size, and one part is shaded in each one. Which shaded part is the " + (askBig ? "biggest" : "smallest") + "?"
      );
    }
    if (t === 7) {
      const food = pick([
        ["cracker", "Sam"],
        ["pizza", "Mia"],
        ["orange", "Sam"],
        ["sandwich", "Ben"],
        ["waffle", "Ana"]
      ]);
      const n2 = rint(2, 4);
      const all = rint(0, 1) === 1;
      const key = all ? MG_PARTNAME[1] : MG_PARTNAME[n2];
      const names = [MG_PARTNAME[1], MG_PARTNAME[2], MG_PARTNAME[3], MG_PARTNAME[4]];
      const stem = food[1] + " cut the " + food[0] + " into " + n2 + " equal parts. " + (all ? "Then all " + n2 + " parts were eaten. How much of the " + food[0] + " was eaten?" : "Then " + food[1] + " ate 1 of those parts. How much of the " + food[0] + " did " + food[1] + " eat?");
      return q(
        stem,
        partitionSVG("circle", n2, true, { v: 0 }),
        choicesFrom(key, names.filter((x) => x !== key), { n: 4 }),
        "Name the parts first from how many equal pieces the whole was cut into. All of the parts together always rebuild one whole.",
        "Listen to the story. " + stem
      );
    }
    const n = rint(2, 4);
    return q(
      "How many equal parts is this " + sName + " cut into?",
      partitionSVG(shape, n, true, { v: rint(0, 2) }),
      numChoices(n, [n + 1, n - 1, n + 2, 1], 1, 8),
      "Count the SPACES inside the shape, not the cut lines. One cut line makes two parts, so there is always one more part than there are lines.",
      "Look at the " + sName + ". How many equal parts is it cut into?"
    );
  }
  const MG_ACTS = [
    { a: "eat breakfast", p: "morning", t: "7:00" },
    { a: "ride the bus to school", p: "morning", t: "7:30" },
    { a: "eat lunch", p: "afternoon", t: "12:30" },
    { a: "play outside after school", p: "afternoon", t: "3:30" },
    { a: "eat dinner", p: "evening", t: "6:00" },
    { a: "take a bath", p: "evening", t: "7:00" },
    { a: "go to sleep", p: "night", t: "8:30" },
    { a: "see the moon and the stars", p: "night", t: "9:00" }
  ];
  const MG_PERIODS = ["morning", "afternoon", "evening", "night"];
  function MG_fmt(h, m) {
    return h + ":" + (m < 10 ? "0" + m : String(m));
  }
  function MG_add(h, m, dm2) {
    let tot = ((h % 12 * 60 + m + dm2) % 720 + 720) % 720;
    let hh = Math.floor(tot / 60);
    if (hh === 0) hh = 12;
    return [hh, tot % 60];
  }
  function MG_clockCard(h, m, letter) {
    return '<div style="flex:0 0 auto;text-align:center">' + clockSVG(h, m) + '<div style="font-family:' + MG_FF + ';font-size:19px;font-weight:800">' + letter + "</div></div>";
  }
  function MG_clockRow(cards) {
    return '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px">' + cards.join("") + "</div>";
  }
  function MG_speakTime(h, m) {
    if (m === 0) return h + " o clock";
    if (m < 10) return h + " oh " + m;
    return h + " " + m;
  }
  function genTime(L) {
    L = L || 1;
    const set = L <= 1 ? [1, 2, 6, 7, 2] : L === 2 ? [1, 1, 3, 4, 5, 6, 7] : [1, 3, 4, 5, 8, 8, 3];
    const t = pick(set);
    if (t === 1) {
      const h2 = rint(1, 12);
      const m2 = L <= 1 ? pick([0, 30]) : pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
      const key2 = MG_fmt(h2, m2);
      const handNum = m2 / 5;
      const wrongs2 = [];
      if (m2 !== 0) wrongs2.push(MG_fmt(h2, handNum));
      wrongs2.push(MG_fmt(h2, (m2 + 5) % 60));
      wrongs2.push(MG_fmt(h2 === 12 ? 1 : h2 + 1, m2));
      wrongs2.push(MG_fmt(h2, (m2 + 55) % 60));
      const uniq2 = [];
      for (const w of wrongs2) if (w !== key2 && uniq2.indexOf(w) < 0) uniq2.push(w);
      return q(
        "What time does the clock show?",
        clockSVG(h2, m2),
        choicesFrom(key2, uniq2, { n: 4 }),
        "The SHORT hand gives the hour, and it counts the hour it has already passed. For the minutes, count by 5s around the clock from the 12 to the long hand.",
        "Look at the clock. The short hand is the hour hand and the long hand is the minute hand. What time does the clock show?"
      );
    }
    if (t === 2) {
      const act = pick(MG_ACTS);
      return q(
        "Sam is going to " + act.a + " at " + act.t + ". Is that in the morning, the afternoon, the evening, or at night?",
        "",
        choicesFrom(act.p, MG_PERIODS.filter((p) => p !== act.p), { n: 4 }),
        "Think about where the sun is. Morning is before lunch, afternoon is after lunch while it is still light, evening is when the sun goes down, and night is dark.",
        "Sam is going to " + act.a + " at " + act.t + ". Is that in the morning, the afternoon, the evening, or at night?"
      );
    }
    if (t === 3) {
      const h2 = rint(1, 12), m2 = pick([0, 0, 30]);
      const k = rint(1, 3);
      const fwd = rint(0, 1) === 1;
      const ans2 = MG_add(h2, m2, fwd ? k * 60 : -k * 60);
      const key2 = MG_fmt(ans2[0], ans2[1]);
      const w12 = MG_add(h2, m2, fwd ? -k * 60 : k * 60);
      const w22 = MG_add(h2, m2, (fwd ? 1 : -1) * (k + 1) * 60);
      const w32 = MG_add(ans2[0], ans2[1], 30);
      const wrongs2 = [MG_fmt(w12[0], w12[1]), MG_fmt(w22[0], w22[1]), MG_fmt(w32[0], w32[1]), MG_fmt(h2, m2)];
      const uniq2 = [];
      for (const w of wrongs2) if (w !== key2 && uniq2.indexOf(w) < 0) uniq2.push(w);
      return q(
        "It is " + MG_fmt(h2, m2) + " now. What time " + (fwd ? "will it be " : "was it ") + k + " hour" + (k > 1 ? "s" : "") + (fwd ? " later" : " earlier") + "?",
        clockSVG(h2, m2),
        choicesFrom(key2, uniq2, { n: 4 }),
        "Whole hours never change the minutes. Keep the minutes exactly the same and count the hours " + (fwd ? "forward" : "back") + " on the clock face.",
        "Look at the clock. It shows " + MG_speakTime(h2, m2) + " right now. What time " + (fwd ? "will it be " : "was it ") + k + " hour" + (k > 1 ? "s" : "") + (fwd ? " later" : " earlier") + "?"
      );
    }
    if (t === 4) {
      const h2 = rint(1, 12), m2 = pick([0, 30]);
      const steps = rint(1, 3);
      const ans2 = MG_add(h2, m2, steps * 30);
      const key2 = MG_fmt(ans2[0], ans2[1]);
      const w12 = MG_add(h2, m2, -steps * 30);
      const w22 = MG_add(h2, m2, steps * 30 + 30);
      const w32 = MG_add(h2, m2, steps * 60);
      const wrongs2 = [MG_fmt(w12[0], w12[1]), MG_fmt(w22[0], w22[1]), MG_fmt(w32[0], w32[1]), MG_fmt(h2, m2)];
      const uniq2 = [];
      for (const w of wrongs2) if (w !== key2 && uniq2.indexOf(w) < 0) uniq2.push(w);
      return q(
        "It is " + MG_fmt(h2, m2) + ". What time will it be in " + steps * 30 + " minutes?",
        clockSVG(h2, m2),
        choicesFrom(key2, uniq2, { n: 4 }),
        "Jump one half hour at a time. Every 30 minutes the long hand goes halfway around, and two of those jumps make one whole hour.",
        "Look at the clock. It shows " + MG_speakTime(h2, m2) + ". What time will it be in " + steps * 30 + " minutes?"
      );
    }
    if (t === 5) {
      const h2 = rint(1, 12);
      const m2 = L <= 2 ? pick([0, 15, 30, 45]) : pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
      const opts = [[h2, m2], [h2, (m2 + 30) % 60], [h2 % 12 + 1, m2], [h2, (m2 + 15) % 60]];
      const seen = ["" + h2 + ":" + m2];
      const clocks = [opts[0]];
      for (let i = 1; i < opts.length && clocks.length < 4; i++) {
        const kstr = "" + opts[i][0] + ":" + opts[i][1];
        if (seen.indexOf(kstr) < 0) {
          seen.push(kstr);
          clocks.push(opts[i]);
        }
      }
      let guard = 0;
      while (clocks.length < 4 && guard++ < 60) {
        const c = [rint(1, 12), pick([0, 5, 15, 20, 30, 40, 45, 50])];
        const kstr = "" + c[0] + ":" + c[1];
        if (seen.indexOf(kstr) < 0) {
          seen.push(kstr);
          clocks.push(c);
        }
      }
      const order = shuffle([0, 1, 2, 3]);
      const cards = order.map((oi, i) => MG_clockCard(clocks[oi][0], clocks[oi][1], MG_LETTERS[i]));
      const keyIdx = order.indexOf(0);
      return q(
        "Which clock shows " + MG_fmt(h2, m2) + "?",
        MG_clockRow(cards),
        choicesFrom(MG_LETTERS[keyIdx], MG_LETTERS.filter((_, i) => i !== keyIdx), { n: 4 }),
        "Check the SHORT hand first to lock in the hour, then check the long hand for the minutes. Two clocks can share an hour and still show different times.",
        "Look at the four clocks labeled A, B, C and D. Which clock shows " + MG_speakTime(h2, m2) + "?"
      );
    }
    if (t === 6) {
      const act = pick(MG_ACTS);
      const wrongs2 = MG_PERIODS.filter((p) => p !== act.p).map((p) => pick(MG_ACTS.filter((a) => a.p === p)).a);
      return q(
        "Which one would you do at " + act.t + " in the " + (act.p === "night" ? "night time" : act.p) + "?",
        "",
        choicesFrom(cap(act.a), wrongs2.map(cap), { n: 4 }),
        "Match the clock time to your own day. Sort the choices by when they happen first, then pick the one that fits that part of the day.",
        "Which one of these would you do at " + act.t + " in the " + (act.p === "night" ? "night time" : act.p) + "?"
      );
    }
    if (t === 7) {
      const which = pick(["hour", "half hour"]);
      const ans2 = which === "hour" ? 60 : 30;
      return q(
        "How many minutes are in one " + which + "?",
        clockSVG(rint(1, 12), which === "hour" ? 0 : 30),
        numChoices(ans2, [ans2 === 60 ? 30 : 60, ans2 + 10, ans2 - 10, 12], 5, 90),
        "Count by 5s all the way around the clock: 5, 10, 15 and on to 60. Halfway around is half of that.",
        "How many minutes are in one " + which + "?"
      );
    }
    const ev = pick([
      ["recess", 30],
      ["music class", 30],
      ["reading time", 60],
      ["a movie", 60],
      ["soccer practice", 60],
      ["snack time", 30]
    ]);
    const h = rint(1, 11), m = pick([0, 15, 30]);
    const ans = MG_add(h, m, ev[1]);
    const key = MG_fmt(ans[0], ans[1]);
    const w1 = MG_add(h, m, -ev[1]);
    const w2 = MG_add(h, m, ev[1] + 30);
    const w3 = MG_add(h, m, ev[1] === 60 ? 30 : 60);
    const wrongs = [MG_fmt(w1[0], w1[1]), MG_fmt(w2[0], w2[1]), MG_fmt(w3[0], w3[1]), MG_fmt(h, m)];
    const uniq = [];
    for (const w of wrongs) if (w !== key && uniq.indexOf(w) < 0) uniq.push(w);
    return q(
      ev[0] + " starts at " + MG_fmt(h, m) + " and lasts " + ev[1] + " minutes. What time does it end?",
      clockSVG(h, m),
      choicesFrom(key, uniq, { n: 4 }),
      "Start at the beginning time and count FORWARD by the length. Sixty minutes moves the hour hand to the next number and leaves the minutes alone.",
      "Look at the clock. " + cap(ev[0]) + " starts at " + MG_speakTime(h, m) + " and lasts " + ev[1] + " minutes. What time does it end?"
    );
  }
  const MG_COIN = {
    penny: { r: 34, v: 1, face: "#C9793E", rim: "#8A4E22", ridge: false, label: "penny" },
    nickel: { r: 39, v: 5, face: "#C6CBD4", rim: "#7C8492", ridge: false, label: "nickel" },
    dime: { r: 30, v: 10, face: "#C6CBD4", rim: "#7C8492", ridge: true, label: "dime" },
    quarter: { r: 45, v: 25, face: "#C6CBD4", rim: "#7C8492", ridge: true, label: "quarter" },
    dollar: { r: 0, v: 100, face: "#BFE0C4", rim: "#2E6B45", ridge: false, label: "one dollar" }
  };
  const MG_COIN_ORDER = ["penny", "nickel", "dime", "quarter"];
  function MG_coinBody(kind, cx, cy) {
    const c = MG_COIN[kind];
    if (kind === "dollar") {
      const w = 132, h = 58, x = MG_r(cx - w / 2), y = MG_r(cy - h / 2);
      let s2 = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="' + c.face + '" stroke="' + c.rim + '" stroke-width="3"/>';
      s2 += '<rect x="' + (x + 7) + '" y="' + (y + 7) + '" width="' + (w - 14) + '" height="' + (h - 14) + '" rx="4" fill="none" stroke="' + c.rim + '" stroke-width="2"/>';
      s2 += MG_txt(cx, cy + 6, "one dollar", 16, "#1E4A31", 800);
      return s2;
    }
    let s = "";
    if (c.ridge) {
      for (let a = 0; a < 360; a += 12) {
        const rad = a * Math.PI / 180;
        s += '<line x1="' + MG_r(cx + (c.r - 3) * Math.cos(rad)) + '" y1="' + MG_r(cy + (c.r - 3) * Math.sin(rad)) + '" x2="' + MG_r(cx + (c.r + 2) * Math.cos(rad)) + '" y2="' + MG_r(cy + (c.r + 2) * Math.sin(rad)) + '" stroke="' + c.rim + '" stroke-width="2.5"/>';
      }
    }
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + c.r + '" fill="' + c.face + '" stroke="' + c.rim + '" stroke-width="3.5"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (c.r - 7) + '" fill="none" stroke="' + c.rim + '" stroke-width="1.5"/>';
    s += MG_txt(cx, cy + 5, c.label, Math.max(11, Math.min(15, c.r * 0.36)), "#2A2F38", 800);
    return s;
  }
  function coinSVG(kind) {
    const c = MG_COIN[kind];
    const W = kind === "dollar" ? 150 : (c.r + 8) * 2, H = kind === "dollar" ? 76 : (c.r + 8) * 2;
    const body = MG_coinBody(kind, W / 2, H / 2);
    return MG_svg(
      W,
      H,
      body,
      kind === "dollar" ? 190 : Math.round(c.r * 2.6),
      ' data-coin="' + kind + '" data-value="' + c.v + '"'
    );
  }
  function MG_coinsSVG(kinds, letter) {
    const per = 6;
    const rows = [];
    for (let i = 0; i < kinds.length; i += per) rows.push(kinds.slice(i, i + per));
    const cellW = 104, cellH = 100;
    const W = Math.max(cellW * Math.max.apply(null, rows.map((r) => r.length)), 150);
    const CAP2 = letter ? 26 : 8;
    const H = rows.length * cellH + 10 + CAP2;
    let body = "";
    rows.forEach((row, ri) => {
      const startX = (W - row.length * cellW) / 2;
      row.forEach((k, ci) => {
        body += MG_coinBody(k, MG_r(startX + cellW * (ci + 0.5)), MG_r(10 + cellH * ri + cellH / 2));
      });
    });
    if (letter) body += MG_txt(W / 2, H - 7, letter, 19, MG_INK, 800);
    const val = kinds.reduce((a, k) => a + MG_COIN[k].v, 0);
    return MG_svg(
      W,
      H,
      body,
      Math.min(W, 520),
      ' data-coins="' + kinds.join(",") + '" data-total="' + val + '"' + (letter ? ' data-letter="' + letter + '"' : "")
    );
  }
  function MG_total(kinds) {
    return kinds.reduce((a, k) => a + MG_COIN[k].v, 0);
  }
  function MG_c(n) {
    return n + "¢";
  }
  function MG_makeAmount(n, maxCoins) {
    maxCoins = maxCoins || 6;
    for (let tries = 0; tries < 60; tries++) {
      let rem2 = n;
      const out2 = [];
      while (rem2 > 0 && out2.length < maxCoins) {
        const room = maxCoins - out2.length;
        const ok = MG_COIN_ORDER.filter((k2) => MG_COIN[k2].v <= rem2 && rem2 - MG_COIN[k2].v <= (room - 1) * 25);
        if (!ok.length) break;
        const k = pick(ok.slice(Math.max(0, ok.length - 3)));
        out2.push(k);
        rem2 -= MG_COIN[k].v;
      }
      if (rem2 === 0) return shuffle(out2);
    }
    const out = [];
    let rem = n;
    for (const k of ["quarter", "dime", "nickel", "penny"]) {
      while (rem >= MG_COIN[k].v && out.length < 12) {
        out.push(k);
        rem -= MG_COIN[k].v;
      }
    }
    return out;
  }
  function MG_speakCoins(kinds) {
    const counts = {};
    kinds.forEach((k) => {
      counts[k] = (counts[k] || 0) + 1;
    });
    const parts = [];
    MG_COIN_ORDER.slice().reverse().forEach((k) => {
      if (counts[k]) parts.push(counts[k] + " " + (counts[k] === 1 ? k : k === "penny" ? "pennies" : k + "s"));
    });
    return parts.join(", ");
  }
  function genMoney(L) {
    L = L || 1;
    const set = L <= 1 ? [1, 1, 2, 2, 9, 10] : L === 2 ? [1, 2, 3, 4, 7, 9, 10] : [3, 4, 5, 6, 7, 8, 8, 3];
    const t = pick(set);
    if (t === 1) {
      const k2 = pick(MG_COIN_ORDER);
      const v2 = MG_COIN[k2].v;
      const others = MG_COIN_ORDER.filter((x) => x !== k2).map((x) => MG_c(MG_COIN[x].v));
      return q(
        "How much is this coin worth?",
        coinSVG(k2),
        choicesFrom(MG_c(v2), others, { n: 4 }),
        "Coin values are things you just have to know by heart: a penny is 1, a nickel is 5, a dime is 10, a quarter is 25. The dime is small but it beats the bigger nickel.",
        "Look at the coin. The word on it tells you its name. How much is a " + k2 + " worth?"
      );
    }
    if (t === 2) {
      const k2 = pick(MG_COIN_ORDER);
      const v2 = MG_COIN[k2].v;
      return q(
        "Which coin is worth " + MG_c(v2) + "?",
        "",
        choicesFrom(cap(k2), MG_COIN_ORDER.filter((x) => x !== k2).map(cap), { n: 4 }),
        "Say the four coins in order of value in your head: penny 1, nickel 5, dime 10, quarter 25. Then find the one that matches.",
        "Which coin is worth " + v2 + " cents? Penny, nickel, dime, or quarter?"
      );
    }
    if (t === 3) {
      const coins = [];
      const nq = L >= 3 ? rint(0, 2) : rint(0, 1);
      for (let i = 0; i < nq; i++) coins.push("quarter");
      for (let i = 0; i < rint(1, 3); i++) coins.push("dime");
      for (let i = 0; i < rint(0, 2); i++) coins.push("nickel");
      for (let i = 0; i < rint(1, 3); i++) coins.push("penny");
      const total = MG_total(coins);
      const wrongs = [MG_c(coins.length), MG_c(total + 5), MG_c(total - 5), MG_c(total + 10), MG_c(total + 1)];
      const uniq = [];
      for (const w of wrongs) {
        if (w !== MG_c(total) && w !== "0¢" && uniq.indexOf(w) < 0 && parseInt(w, 10) > 0) uniq.push(w);
      }
      return q(
        "How much money is this in all?",
        MG_coinsSVG(shuffle(coins)),
        choicesFrom(MG_c(total), uniq, { n: 4 }),
        "Do not count the coins, count their VALUE. Start with the biggest coins, then add the smaller ones on, and save the pennies for last.",
        "Look at the coins. There " + (coins.length === 1 ? "is " : "are ") + MG_speakCoins(coins) + ". How much money is that in all?"
      );
    }
    if (t === 4) {
      const amounts = shuffle([rint(3, 8) * 5, rint(9, 12) * 5, rint(13, 16) * 5, rint(17, 19) * 5]);
      const sets = amounts.map((a, i) => MG_makeAmount(a, 4));
      const items = sets.map((s, i) => MG_coinsSVG(s, MG_LETTERS[i]));
      let hi = 0;
      for (let i = 1; i < 4; i++) if (amounts[i] > amounts[hi]) hi = i;
      return q(
        "Which set of coins is worth the MOST?",
        '<div style="display:flex;flex-direction:column;gap:6px">' + items.join("") + "</div>",
        choicesFrom(MG_LETTERS[hi], MG_LETTERS.filter((_, i) => i !== hi), { n: 4 }),
        "The set with the most coins is not always worth the most. Add up the value of each set first, then compare the totals.",
        "Look at the four sets of coins labelled A, B, C and D. Which set is worth the most money?"
      );
    }
    if (t === 5) {
      const amt = pick([25, 30, 35, 40, 45, 50]);
      const ref = MG_makeAmount(amt, 3);
      let key = MG_makeAmount(amt, 5);
      let guard = 0;
      while (key.join() === ref.join() && guard++ < 40) key = MG_makeAmount(amt, 5);
      const others = shuffle([amt - 5, amt + 5, amt - 10, amt + 10].filter((a) => a > 0)).slice(0, 3);
      const sets = [key].concat(others.map((a) => MG_makeAmount(a, 5)));
      const order = shuffle([0, 1, 2, 3]);
      const items = order.map((oi, i) => MG_coinsSVG(sets[oi], MG_LETTERS[i]));
      const keyIdx = order.indexOf(0);
      return q(
        "Sam has " + MG_speakCoins(ref) + ". Which set is worth the SAME as what Sam has?",
        '<div style="display:flex;flex-direction:column;gap:6px">' + items.join("") + "</div>",
        choicesFrom(MG_LETTERS[keyIdx], MG_LETTERS.filter((_, i) => i !== keyIdx), { n: 4 }),
        "Work out one total first and hold on to it. The same amount of money can be made with very different coins, so match the TOTAL, not the picture.",
        "Sam has " + MG_speakCoins(ref) + ", which is " + amt + " cents. Look at the four sets of coins labelled A, B, C and D. Which set is worth the same as what Sam has?"
      );
    }
    if (t === 6) {
      const cost = rint(6, 18) * 5, have = rint(2, 5) * 5;
      const need = cost - have;
      const item = pick(["a sticker", "a pencil", "an eraser", "a bouncy ball", "a bookmark"]);
      const wrongs = [MG_c(cost + have), MG_c(need + 5), MG_c(need - 5), MG_c(have), MG_c(need + 10)];
      const uniq = [];
      for (const w of wrongs) {
        if (w !== MG_c(need) && parseInt(w, 10) > 0 && uniq.indexOf(w) < 0) uniq.push(w);
      }
      return q(
        item.charAt(0).toUpperCase() + item.slice(1) + " costs " + MG_c(cost) + ". Sam has " + MG_c(have) + ". How much MORE does Sam need?",
        MG_coinsSVG(MG_makeAmount(have, 5)),
        choicesFrom(MG_c(need), uniq, { n: 4 }),
        "How much more is a compare question. Start at the money you have and count up by fives to the price. The jump you make is the answer.",
        cap(item) + " costs " + cost + " cents. Sam has " + have + " cents, shown in the picture. How much more money does Sam need?"
      );
    }
    if (t === 7) {
      if (rint(0, 1)) {
        const n = rint(2, 19) * 5;
        const t10 = Math.floor(n / 10);
        const wrongs2 = ["$" + n, MG_c(t10), "$" + t10, MG_c(n + 10)];
        const uniq2 = [];
        for (const w of wrongs2) if (w !== MG_c(n) && uniq2.indexOf(w) < 0) uniq2.push(w);
        return q(
          "Which one is the right way to write " + n + " cents?",
          "",
          choicesFrom(MG_c(n), uniq2, { n: 4 }),
          "The cents sign goes AFTER the number, and the dollar sign goes BEFORE it. Cents are small amounts, so use the cents sign here.",
          "Which one is the right way to write " + n + " cents?"
        );
      }
      const d = rint(2, 9);
      const wrongs = [MG_c(d), "$" + d * 10, MG_c(d * 10), "$" + (d + 1)];
      const uniq = [];
      for (const w of wrongs) if (w !== "$" + d && uniq.indexOf(w) < 0) uniq.push(w);
      return q(
        "Which one is the right way to write " + d + " dollars?",
        coinSVG("dollar"),
        choicesFrom("$" + d, uniq, { n: 4 }),
        "The dollar sign goes BEFORE the number and the cents sign goes after. Dollars are the big amounts.",
        "Which one is the right way to write " + d + " dollars?"
      );
    }
    if (t === 8) {
      const who = pick(["Sam", "Mia", "Ben", "Ana"]);
      if (rint(0, 1)) {
        const had = rint(8, 19) * 5, spent = rint(2, 6) * 5;
        const left = had - spent;
        const wrongs2 = [MG_c(had + spent), MG_c(left + 5), MG_c(left - 5), MG_c(spent)];
        const uniq2 = [];
        for (const w of wrongs2) {
          if (w !== MG_c(left) && parseInt(w, 10) > 0 && uniq2.indexOf(w) < 0) uniq2.push(w);
        }
        return q(
          who + " had " + MG_c(had) + " and spent " + MG_c(spent) + ". How much is left?",
          "",
          choicesFrom(MG_c(left), uniq2, { n: 4 }),
          "Spending money makes the amount go DOWN, so take away. Count back by tens first, then by fives.",
          who + " had " + had + " cents and spent " + spent + " cents. How much money is left?"
        );
      }
      const a = rint(3, 9) * 5, b = rint(3, 9) * 5;
      const sum = a + b;
      const wrongs = [MG_c(Math.abs(a - b)), MG_c(sum + 5), MG_c(sum - 5), MG_c(sum + 10)];
      const uniq = [];
      for (const w of wrongs) {
        if (w !== MG_c(sum) && parseInt(w, 10) > 0 && uniq.indexOf(w) < 0) uniq.push(w);
      }
      return q(
        who + " found " + MG_c(a) + " and then found " + MG_c(b) + " more. How much in all?",
        "",
        choicesFrom(MG_c(sum), uniq, { n: 4 }),
        "In all means put the two amounts together, so add. Adding fives and tens is easier if you jump the tens first.",
        who + " found " + a + " cents and then found " + b + " cents more. How much money is that in all?"
      );
    }
    if (t === 9) {
      const k2 = pick(["nickel", "dime", "quarter"]);
      const n = k2 === "quarter" ? rint(2, 3) : rint(3, 6);
      const v2 = MG_COIN[k2].v, tot = v2 * n;
      const wrongs = [MG_c(n), MG_c(tot + v2), MG_c(tot - v2), MG_c(tot + 1)];
      const uniq = [];
      for (const w of wrongs) {
        if (w !== MG_c(tot) && parseInt(w, 10) > 0 && uniq.indexOf(w) < 0) uniq.push(w);
      }
      const coins = [];
      for (let i = 0; i < n; i++) coins.push(k2);
      return q(
        "How much are " + n + " " + (k2 === "penny" ? "pennies" : k2 + "s") + " worth?",
        MG_coinsSVG(coins),
        choicesFrom(MG_c(tot), uniq, { n: 4 }),
        "Skip count by the value of the coin, not by one. For " + k2 + "s you count by " + v2 + "s: " + v2 + ", " + v2 * 2 + ", " + v2 * 3 + " and on.",
        "Look at the coins. There are " + n + " " + (k2 === "penny" ? "pennies" : k2 + "s") + ". How much are they worth in all?"
      );
    }
    const k = pick(["nickel", "dime", "quarter"]);
    const v = MG_COIN[k].v;
    return q(
      "How many pennies are worth the same as one " + k + "?",
      coinSVG(k),
      numChoices(v, [v + 5, v - 5, v + 1, 1], 1, 40),
      "A penny is worth 1, so the number of pennies is just the value of the coin. Trade the big coin for its value in ones.",
      "Look at the coin. It is a " + k + ". How many pennies are worth the same as one " + k + "?"
    );
  }
  const MG_SHAPES = {
    circle: { kind: "circle", sides: 0, vtx: 0, n: "circle", rots: [0] },
    square: {
      kind: "poly",
      pts: "20,20 100,20 100,100 20,100",
      sides: 4,
      vtx: 4,
      n: "square",
      rots: [0, 20, 45, 30, 60]
    },
    rectangle: {
      kind: "poly",
      pts: "12,34 108,34 108,86 12,86",
      sides: 4,
      vtx: 4,
      n: "rectangle",
      rots: [0, 25, 45, 70, 90]
    },
    triangle: {
      kind: "poly",
      pts: "60,14 106,102 14,102",
      sides: 3,
      vtx: 3,
      n: "triangle",
      rots: [0, 40, 90, 145, 180, 235]
    },
    hexagon: { kind: "poly", pts: "HEX", sides: 6, vtx: 6, n: "hexagon", rots: [0, 15, 30, 45] },
    pentagon: { kind: "poly", pts: "PENT", sides: 5, vtx: 5, n: "pentagon", rots: [0, 30, 72, 144, 200] },
    trapezoid: {
      kind: "poly",
      pts: "32,28 88,28 108,96 12,96",
      sides: 4,
      vtx: 4,
      n: "trapezoid",
      rots: [0, 30, 90, 180, 270]
    },
    rhombus: {
      kind: "poly",
      pts: "60,22 114,60 60,98 6,60",
      sides: 4,
      vtx: 4,
      n: "rhombus",
      rots: [0, 25, 50, 90]
    },
    halfcircle: { kind: "half", sides: 1, vtx: 2, n: "half circle", rots: [0, 90, 180, 270] }
  };
  function MG_regular(k, r, start) {
    const p = [];
    for (let i = 0; i < k; i++) {
      const a = (start + i * 360 / k) * Math.PI / 180;
      p.push(MG_r(60 + r * Math.cos(a)) + "," + MG_r(60 + r * Math.sin(a)));
    }
    return p.join(" ");
  }
  const MG_SHAPE_KEYS = Object.keys(MG_SHAPES);
  const MG_SHAPE_CLASH = { square: ["rectangle", "rhombus"], circle: [], halfcircle: [] };
  function MG_shape2D(name, opts) {
    opts = opts || {};
    const d = MG_SHAPES[name];
    const rot = opts.rot || 0;
    const fill = opts.fill || "#FFE1A8";
    const CAP2 = opts.letter ? 26 : 8;
    const W = 120, H = 120 + CAP2;
    let el;
    if (d.kind === "circle") {
      el = '<circle cx="60" cy="60" r="46" fill="' + fill + '" stroke="' + MG_INK + '" stroke-width="4"/>';
    } else if (d.kind === "half") {
      el = '<path d="M 14 78 A 46 46 0 0 1 106 78 Z" fill="' + fill + '" stroke="' + MG_INK + '" stroke-width="4" stroke-linejoin="round"/>';
    } else {
      let pts = d.pts;
      if (pts === "HEX") pts = MG_regular(6, 50, -90);
      if (pts === "PENT") pts = MG_regular(5, 50, -90);
      el = '<polygon points="' + pts + '" fill="' + fill + '" stroke="' + MG_INK + '" stroke-width="4" stroke-linejoin="round"/>';
    }
    let body = '<g transform="rotate(' + rot + ' 60 60)">' + el + "</g>";
    if (opts.letter) body += MG_txt(W / 2, H - 7, opts.letter, 19, MG_INK, 800);
    return MG_svg(W, H, body, 150, ' data-shape="' + name + '" data-rot="' + rot + '"');
  }
  const MG_SOLIDS = {
    cube: { n: "cube", faces: 6, flat: 6, roll: false, stack: true, face2d: "square" },
    prism: { n: "rectangular prism", faces: 6, flat: 6, roll: false, stack: true, face2d: "rectangle" },
    sphere: { n: "sphere", faces: 0, flat: 0, roll: true, stack: false, face2d: "" },
    cone: { n: "cone", faces: 2, flat: 1, roll: true, stack: false, face2d: "circle" },
    cylinder: { n: "cylinder", faces: 3, flat: 2, roll: true, stack: true, face2d: "circle" },
    pyramid: { n: "pyramid", faces: 5, flat: 5, roll: false, stack: false, face2d: "square" }
  };
  const MG_SOLID_KEYS = Object.keys(MG_SOLIDS);
  function MG_solid3D(name, opts) {
    opts = opts || {};
    const CAP2 = opts.letter ? 26 : 8;
    const W = 140, H = 130 + CAP2;
    const F = "#CFE0FF", F2 = "#A9C6FA", F3 = "#8FB2F0", S2 = MG_INK;
    let b = "";
    const P = (pts, fill) => '<polygon points="' + pts + '" fill="' + fill + '" stroke="' + S2 + '" stroke-width="3" stroke-linejoin="round"/>';
    if (name === "cube" || name === "prism") {
      const w = name === "cube" ? 66 : 90, h = 66, dx = 26, dy = 22;
      const x = MG_r((W - w - dx) / 2), y = 34;
      b += P(x + "," + (y + dy) + " " + (x + w) + "," + (y + dy) + " " + (x + w) + "," + (y + dy + h) + " " + x + "," + (y + dy + h), F);
      b += P(x + "," + (y + dy) + " " + (x + dx) + "," + y + " " + (x + dx + w) + "," + y + " " + (x + w) + "," + (y + dy), F2);
      b += P(x + w + "," + (y + dy) + " " + (x + dx + w) + "," + y + " " + (x + dx + w) + "," + (y + h) + " " + (x + w) + "," + (y + dy + h), F3);
    } else if (name === "sphere") {
      b += '<circle cx="70" cy="70" r="48" fill="' + F + '" stroke="' + S2 + '" stroke-width="3"/>';
      b += '<ellipse cx="70" cy="70" rx="48" ry="17" fill="none" stroke="' + S2 + '" stroke-width="2.5" stroke-dasharray="7 5"/>';
      b += '<circle cx="54" cy="52" r="11" fill="#FFFFFF" opacity="0.75"/>';
    } else if (name === "cone") {
      b += P("70,20 118,104 22,104", F);
      b += '<ellipse cx="70" cy="104" rx="48" ry="16" fill="' + F2 + '" stroke="' + S2 + '" stroke-width="3"/>';
      b += '<path d="M 22 104 L 70 20 L 118 104" fill="none" stroke="' + S2 + '" stroke-width="3" stroke-linejoin="round"/>';
    } else if (name === "cylinder") {
      b += '<rect x="26" y="34" width="88" height="72" fill="' + F + '" stroke="none"/>';
      b += '<line x1="26" y1="34" x2="26" y2="106" stroke="' + S2 + '" stroke-width="3"/>';
      b += '<line x1="114" y1="34" x2="114" y2="106" stroke="' + S2 + '" stroke-width="3"/>';
      b += '<ellipse cx="70" cy="106" rx="44" ry="16" fill="' + F2 + '" stroke="' + S2 + '" stroke-width="3"/>';
      b += '<ellipse cx="70" cy="34" rx="44" ry="16" fill="' + F2 + '" stroke="' + S2 + '" stroke-width="3"/>';
    } else {
      b += P("70,18 120,104 20,104", F);
      b += '<ellipse cx="70" cy="104" rx="50" ry="0.1" fill="none" stroke="none"/>';
      b += P("20,104 70,124 120,104 70,84", F2);
      b += '<line x1="70" y1="18" x2="70" y2="84" stroke="' + S2 + '" stroke-width="2.5" stroke-dasharray="6 5"/>';
      b += '<path d="M 20 104 L 70 18 L 120 104" fill="none" stroke="' + S2 + '" stroke-width="3" stroke-linejoin="round"/>';
    }
    if (opts.letter) b += MG_txt(W / 2, H - 7, opts.letter, 19, MG_INK, 800);
    return MG_svg(W, H, b, 170, ' data-solid="' + name + '"');
  }
  const MG_COMPOSE = [
    { id: "sq2tri", ans: "2 triangles", big: "square", lines: [[20, 20, 100, 100]] },
    { id: "sq4sq", ans: "4 squares", big: "square", lines: [[60, 20, 60, 100], [20, 60, 100, 60]] },
    { id: "rect2sq", ans: "2 squares", big: "rectangle", lines: [[60, 34, 60, 86]] },
    { id: "rect4tri", ans: "4 triangles", big: "rectangle", lines: [[12, 34, 108, 86], [108, 34, 12, 86]] },
    { id: "circ2half", ans: "2 half circles", big: "circle", lines: [[14, 60, 106, 60]] },
    { id: "hex6tri", ans: "6 triangles", big: "hexagon", lines: "HEXRAD" },
    { id: "hex2trap", ans: "2 trapezoids", big: "hexagon", lines: [[10, 60, 110, 60]] }
  ];
  function MG_composeSVG(c) {
    const base = MG_shape2D(c.big, {});
    let lines = "";
    if (c.lines === "HEXRAD") {
      for (let i = 0; i < 6; i++) {
        const a = (-90 + i * 60) * Math.PI / 180;
        lines += '<line x1="60" y1="60" x2="' + MG_r(60 + 50 * Math.cos(a)) + '" y2="' + MG_r(60 + 50 * Math.sin(a)) + '" stroke="' + MG_INK + '" stroke-width="3"/>';
      }
    } else {
      c.lines.forEach((l) => {
        lines += '<line x1="' + l[0] + '" y1="' + l[1] + '" x2="' + l[2] + '" y2="' + l[3] + '" stroke="' + MG_INK + '" stroke-width="3"/>';
      });
    }
    return base.replace("</svg>", lines + "</svg>");
  }
  const MG_RIDDLE_FLAT = [
    { k: "triangle", c: "I have 3 straight sides and 3 corners." },
    { k: "pentagon", c: "I have 5 straight sides and 5 corners." },
    { k: "hexagon", c: "I have 6 straight sides and 6 corners." },
    { k: "circle", c: "I am round all the way around and I have no corners at all." },
    { k: "halfcircle", c: "I have one straight side and one curved side." },
    { k: "square", c: "I have 4 straight sides that are all the same length, and 4 square corners." },
    {
      k: "rectangle",
      c: "I have 4 square corners, and my two long sides are longer than my two short sides.",
      x: ["square", "rhombus"]
    }
  ];
  const MG_RIDDLE_SOLID = [
    { k: "cube", c: "I have 6 flat faces and every one of them is a square." },
    { k: "sphere", c: "I have no flat faces at all, so I roll in every direction." },
    { k: "cylinder", c: "I have 2 flat faces that are circles, one on the top and one on the bottom." },
    { k: "cone", c: "I have 1 flat face that is a circle, and I come to a point at the top." },
    { k: "pyramid", c: "All of my faces are flat, my bottom is a square, and my sides meet at a point." },
    { k: "prism", c: "I have 6 flat faces and they are rectangles, like a box of cereal." }
  ];
  const MG_RULES = [
    { t: "have 4 sides", ok: ["square", "rectangle", "trapezoid", "rhombus"], no: ["triangle", "pentagon", "hexagon", "circle"] },
    { t: "have 3 sides", ok: ["triangle"], no: ["square", "pentagon", "hexagon", "circle", "rhombus"] },
    { t: "have more than 4 sides", ok: ["pentagon", "hexagon"], no: ["square", "triangle", "rectangle", "circle"] },
    { t: "have straight sides only", ok: ["square", "triangle", "pentagon", "hexagon", "rhombus", "trapezoid"], no: ["circle", "halfcircle"] },
    { t: "have a curved side", ok: ["circle", "halfcircle"], no: ["square", "triangle", "pentagon", "hexagon"] }
  ];
  function MG_a(n) {
    return (/^[aeiou]/i.test(n) ? "an " : "a ") + n;
  }
  function MG_line(items) {
    return '<div style="display:flex;flex-wrap:nowrap;justify-content:center;align-items:flex-end;gap:6px;width:100%">' + items.map((s) => '<div style="flex:1 1 0;min-width:0">' + s + "</div>").join("") + "</div>";
  }
  const MG_PLURAL = { rhombus: "rhombuses" };
  function MG_pl(n) {
    return MG_PLURAL[n] || n + "s";
  }
  function genShapeMore(L) {
    L = L || 1;
    const set = L <= 1 ? [1, 2, 3] : L === 2 ? [1, 2, 3, 4] : [2, 3, 4, 4];
    const t = pick(set);
    if (t === 1) {
      const keys = MG_take(MG_SHAPE_KEYS, 4);
      const names = keys.map((k) => MG_SHAPES[k].n);
      const row = MG_line(keys.map((k, i) => MG_shape2D(k, {
        rot: 0,
        fill: MG_FILLS[i % MG_FILLS.length],
        letter: MG_LETTERS[i]
      })));
      const said = names.map((n, i) => MG_LETTERS[i] + " is " + MG_a(n)).join(", ");
      const mid = rint(1, 2);
      const frames = [
        { ask: "Which letter is on the shape that is first in the row?", i: 0 },
        { ask: "Which letter is on the shape that is last in the row?", i: 3 },
        { ask: "Which letter is on the shape between the " + names[mid - 1] + " and the " + names[mid + 1] + "?", i: mid },
        { ask: "Which letter is on the shape that comes right after the " + names[mid - 1] + "?", i: mid },
        { ask: "Which letter is on the shape that comes just before the " + names[mid + 1] + "?", i: mid }
      ];
      const f = pick(frames);
      const ans2 = MG_LETTERS[f.i];
      return q(
        f.ask,
        row,
        choicesFrom(ans2, MG_LETTERS.filter((x) => x !== ans2), { n: 4 }),
        "Start at the left end of the row and move one shape at a time, saying the letters out loud as you go. Position words tell you where to stop.",
        "Here is a row of four shapes with a letter under each one. " + said + ". " + f.ask
      );
    }
    if (t === 2) {
      const keys = MG_take(MG_POLY_KEYS.concat(["circle"]), L >= 3 ? 3 : 2);
      const counts = keys.map(() => rint(2, L >= 2 ? 5 : 4));
      const bag = [];
      keys.forEach((k, i) => {
        for (let j = 0; j < counts[i]; j++) bag.push(k);
      });
      const pics2 = shuffle(bag).map((k, i) => MG_shape2D(k, { rot: 0, fill: MG_FILLS[keys.indexOf(k) % MG_FILLS.length] }));
      const wi = rint(0, keys.length - 1);
      const want = MG_SHAPES[keys[wi]].n, n = counts[wi], pl = MG_pl(want);
      const other = counts.filter((c, i) => i !== wi);
      return q(
        "How many of these shapes are " + pl + "?",
        MG_row(pics2),
        numChoices(n, other.concat([bag.length, n + 1, n - 1]), 1, 14),
        "Touch each " + want + " one time and say the numbers as you go, then leave the others alone. Counting the whole group instead of one kind is the usual slip.",
        "Look at the group of shapes. How many of these shapes are " + pl + "? Count them and tap the number."
      );
    }
    if (t === 3) {
      const solid = L >= 2 && rint(0, 1) === 1;
      if (solid) {
        const it2 = pick(MG_RIDDLE_SOLID);
        const name2 = MG_SOLIDS[it2.k].n;
        const wrongs2 = MG_take(MG_SOLID_KEYS.filter((k) => k !== it2.k).map((k) => MG_SOLIDS[k].n), 3);
        return q(
          "A solid shape is talking. " + it2.c + " Which solid is it?",
          "",
          choicesFrom(name2, wrongs2, { n: 4 }),
          "Take the clue one piece at a time and check it against each solid you know. The number of flat faces is usually the piece that settles it.",
          "A solid shape is talking. " + it2.c + " Which solid is it? Tap its name."
        );
      }
      const it = pick(MG_RIDDLE_FLAT);
      const name = MG_SHAPES[it.k].n;
      const clash = (MG_SHAPE_CLASH[it.k] || []).concat(it.x || []).concat([name]);
      const wrongs = MG_take(MG_shapeNames(clash), 3);
      if (wrongs.length < 3) return genShapeMore(L);
      return q(
        "A flat shape is talking. " + it.c + " Which shape is it?",
        "",
        choicesFrom(name, wrongs, { n: 4 }),
        "Draw the clue in the air with your finger while you listen to it. Count the sides first, then the corners, and the name follows.",
        "A flat shape is talking. " + it.c + " Which shape is it? Tap its name."
      );
    }
    const r = pick(MG_RULES);
    const okKeys = r.ok.length >= 3 ? MG_take(r.ok, 3) : [pick(r.ok), pick(r.ok), pick(r.ok)];
    const odd = pick(r.no);
    const slots = shuffle([0, 1, 2, 3]);
    const oddAt = slots[0];
    const pics = [];
    let oi = 0;
    for (let i = 0; i < 4; i++) {
      const k = i === oddAt ? odd : okKeys[oi++];
      pics.push(MG_shape2D(k, { rot: pick(MG_SHAPES[k].rots), fill: MG_FILLS[i % MG_FILLS.length], letter: MG_LETTERS[i] }));
    }
    const ans = MG_LETTERS[oddAt];
    return q(
      "Three of these shapes " + r.t + ". Which one does not?",
      MG_line(pics),
      choicesFrom(ans, MG_LETTERS.filter((x) => x !== ans), { n: 4 }),
      "Test the rule on one shape at a time instead of looking for the odd one all at once. Color and the way a shape is turned are never part of the rule.",
      "Look at the four shapes. Each one has a letter under it. Three of these shapes " + r.t + ". Which one does not? Tap its letter."
    );
  }
  const MG_POLY_KEYS = ["square", "rectangle", "triangle", "hexagon", "pentagon", "trapezoid", "rhombus"];
  const MG_FILLS = ["#FFE1A8", "#C8E6C9", "#CFE0FF", "#F6CBD8", "#E3D6F7", "#FFD6C2"];
  const MG_DEFINING = { 3: "It has 3 sides", 4: "It has 4 sides", 5: "It has 5 sides", 6: "It has 6 sides" };
  const MG_NONDEF = ["It is painted purple", "It is turned sideways", "It is a very small one"];
  const MG_REAL_FLAT = [
    { o: "a clock face", s: "circle" },
    { o: "a door", s: "rectangle" },
    { o: "a cracker", s: "square" },
    { o: "a slice of pizza", s: "triangle" },
    { o: "a cell in a honeycomb", s: "hexagon" },
    { o: "home plate in baseball", s: "pentagon" },
    { o: "a cookie broken in two", s: "half circle" },
    { o: "a kite in the sky", s: "rhombus" }
  ];
  const MG_REAL_SOLID = [
    { o: "a soup can", s: "cylinder" },
    { o: "a party hat", s: "cone" },
    { o: "a basketball", s: "sphere" },
    { o: "a number cube", s: "cube" },
    { o: "a cereal box", s: "rectangular prism" },
    { o: "a drum", s: "cylinder" },
    { o: "a globe of the world", s: "sphere" },
    { o: "an ice cream cone", s: "cone" }
  ];
  function MG_shapeNames(exclude) {
    return MG_SHAPE_KEYS.map((k) => MG_SHAPES[k].n).filter((n) => exclude.indexOf(n) < 0);
  }
  function genShapeDeep(L) {
    L = L || 1;
    const set = L <= 1 ? [1, 3, 4, 6, 10, 1] : L === 2 ? [1, 2, 3, 4, 6, 9, 10] : [2, 5, 6, 7, 8, 9, 10, 1];
    const t = pick(set);
    if (t === 1) {
      const key = pick(MG_POLY_KEYS.concat(["halfcircle"]));
      const d = MG_SHAPES[key];
      const rot = pick(d.rots.filter((r2) => r2 !== 0).concat(d.rots));
      const clash = (MG_SHAPE_CLASH[key] || []).concat([d.n]);
      const wrongs2 = MG_take(MG_shapeNames(clash), 3);
      return q(
        "What is the name of this shape?",
        MG_shape2D(key, { rot, fill: pick(MG_FILLS) }),
        choicesFrom(d.n, wrongs2, { n: 4 }),
        "Turning a shape never changes what it is. Count the straight sides and the corners, and tip your head instead of tipping the shape.",
        "Look at the shape. It has been turned to a new position. What is the name of this shape?"
      );
    }
    if (t === 2) {
      const key = pick(MG_POLY_KEYS);
      const d = MG_SHAPES[key];
      const showRow = MG_row([
        MG_shape2D(key, { rot: 0, fill: MG_FILLS[0] }),
        MG_shape2D(key, { rot: pick(d.rots.filter((r2) => r2 !== 0)), fill: MG_FILLS[3] }),
        MG_shape2D(key, { rot: pick(d.rots), fill: MG_FILLS[2] })
      ]);
      const defining = [MG_DEFINING[d.sides], "It has " + d.vtx + " corners", "Its sides are straight"];
      if (rint(0, 1)) {
        return q(
          "All three of these are " + d.n + "s. Which one is TRUE for every " + d.n + "?",
          showRow,
          choicesFrom(MG_DEFINING[d.sides], MG_NONDEF, { n: 4 }),
          "What makes a shape a " + d.n + " is its sides and corners. Color, size and which way it is turned can change and it is still a " + d.n + ".",
          "Look at the three shapes. They are all " + d.n + "s, but they are different colors, different sizes and turned different ways. Which statement is true for every " + d.n + "?"
        );
      }
      const key2 = pick(MG_NONDEF);
      return q(
        "All three of these are " + d.n + "s. Which one does NOT matter for being a " + d.n + "?",
        showRow,
        choicesFrom(key2, defining, { n: 4 }),
        "Sides and corners are the rules for a " + d.n + ". Color, size and turning are just extras that can change from one " + d.n + " to the next.",
        "Look at the three shapes. They are all " + d.n + "s, but they are different colors, different sizes and turned different ways. Which one of these does NOT matter for a shape to be a " + d.n + "?"
      );
    }
    if (t === 3 || t === 4) {
      const key = pick(MG_POLY_KEYS.concat(["triangle", "hexagon"]));
      const d = MG_SHAPES[key];
      const n = t === 3 ? d.sides : d.vtx;
      const word = t === 3 ? "straight sides" : "corners";
      return q(
        "How many " + word + " does this shape have?",
        MG_shape2D(key, { rot: pick(d.rots), fill: pick(MG_FILLS) }),
        numChoices(n, [n + 1, n - 1, n + 2, n - 2], 1, 9),
        "Put a finger on one " + (t === 3 ? "side" : "corner") + " and go all the way around, counting as you go, until you get back to where you started. That way nothing gets counted twice.",
        "Look at the shape. How many " + word + " does it have?"
      );
    }
    if (t === 5) {
      const c = pick(MG_COMPOSE);
      const wrongs2 = MG_take(MG_COMPOSE.filter((x) => x.ans !== c.ans).map((x) => x.ans), 3);
      return q(
        "This big shape is built from smaller shapes. Which ones are they?",
        MG_composeSVG(c),
        choicesFrom(c.ans, wrongs2, { n: 4 }),
        "Trace the cut lines with your finger and count the pieces they make, then name one piece. The number and the name both have to match.",
        "Look at the big shape. Lines inside it show the smaller shapes it is built from. Which smaller shapes make this big shape?"
      );
    }
    if (t === 6) {
      const key = pick(MG_SOLID_KEYS);
      const s = MG_SOLIDS[key];
      const wrongs2 = MG_take(MG_SOLID_KEYS.filter((k) => k !== key).map((k) => MG_SOLIDS[k].n), 3);
      return q(
        "What is the name of this solid shape?",
        MG_solid3D(key),
        choicesFrom(s.n, wrongs2, { n: 4 }),
        "Solid shapes are fat, not flat. Look for the faces: a box shape has flat faces all around, while a ball and a can have curved parts.",
        "Look at the solid shape. What is it called?"
      );
    }
    if (t === 7) {
      const key = pick(MG_SOLID_KEYS);
      const s = MG_SOLIDS[key];
      return q(
        "How many FLAT faces does this solid have?",
        MG_solid3D(key),
        numChoices(s.flat, [s.flat + 1, s.flat - 1, s.flat + 2, 4], 0, 9),
        "A flat face is a part you could set down on a table without it wobbling. Curved parts do not count, and do not forget the faces you cannot see.",
        "Look at the solid shape. How many flat faces does it have? Remember the faces on the back that you cannot see."
      );
    }
    if (t === 8) {
      const mode = pick(["roll", "stack", "slide"]);
      let good, bad, stem, why;
      if (mode === "roll") {
        good = ["sphere", "cone", "cylinder"];
        bad = ["cube", "prism", "pyramid"];
        stem = "Which solid could you ROLL?";
        why = "Rolling needs a curved surface. Flat faces stop a solid from rolling.";
      } else if (mode === "stack") {
        good = ["cube", "prism", "cylinder"];
        bad = ["sphere", "cone", "pyramid"];
        stem = "Which solid could you STACK on top of another one?";
        why = "Stacking needs a flat face on the top AND on the bottom. A point or a curve makes the next one fall off.";
      } else {
        good = ["cube", "prism", "pyramid"];
        bad = ["sphere", "cone", "cylinder"];
        stem = "Which solid has NO curved surface at all, so it can only slide?";
        why = "Run your finger over each solid in your mind. If every part is flat, it can slide but it can never roll.";
      }
      const k = pick(good);
      return q(
        stem,
        "",
        choicesFrom(MG_SOLIDS[k].n, bad.map((b) => MG_SOLIDS[b].n), { n: 4 }),
        why,
        stem.replace("ROLL", "roll").replace("STACK", "stack").replace("NO", "no")
      );
    }
    if (t === 9) {
      const key = pick(["cube", "prism", "cylinder", "cone"]);
      const s = MG_SOLIDS[key];
      const clash = (MG_SHAPE_CLASH[s.face2d] || []).concat([s.face2d]);
      const wrongs2 = MG_take(MG_shapeNames(clash), 3);
      return q(
        "What flat shape is the face of this solid?",
        MG_solid3D(key),
        choicesFrom(s.face2d, wrongs2, { n: 4 }),
        "Imagine dipping the flat end in paint and stamping it on paper. The stamp it leaves behind is the flat shape you are looking for.",
        "Look at the solid shape. If you dipped its flat end in paint and stamped it on paper, what flat shape would the stamp make?"
      );
    }
    const flat = rint(0, 1) === 1;
    if (flat) {
      const r2 = pick(MG_REAL_FLAT);
      const nm = MG_SHAPES[r2.s] ? MG_SHAPES[r2.s].n : r2.s;
      const clash = (MG_SHAPE_CLASH[r2.s] || []).concat([nm]);
      const wrongs2 = MG_take(MG_shapeNames(clash), 3);
      return q(
        "What shape is " + r2.o + " most like?",
        "",
        choicesFrom(nm, wrongs2, { n: 4 }),
        "Picture the object and trace its outline in the air. Then match that outline to a shape you know by its sides and corners.",
        "Think about " + r2.o + ". Picture its outline. What flat shape is " + r2.o + " most like?"
      );
    }
    const r = pick(MG_REAL_SOLID);
    const kk = MG_SOLID_KEYS.filter((k) => MG_SOLIDS[k].n === r.s)[0];
    const wrongs = MG_take(MG_SOLID_KEYS.filter((k) => MG_SOLIDS[k].n !== r.s).map((k) => MG_SOLIDS[k].n), 3);
    return q(
      "What solid shape is " + r.o + " most like?",
      "",
      choicesFrom(r.s, wrongs, { n: 4 }),
      "Solid objects in real life copy the solid shapes we know. Look for flat faces, curved sides and points to decide which one it matches.",
      "Think about " + r.o + ". Picture it in your hands. What solid shape is " + r.o + " most like?"
    );
  }
  function vpPad(key, wrongs, pool, need) {
    const out = [];
    for (const w of wrongs) {
      if (w !== key && !out.includes(w)) out.push(w);
    }
    const cand = shuffle((pool || []).filter((w) => w !== key && !out.includes(w)));
    cand.sort((a, b) => (b.length >= key.length ? 1 : 0) - (a.length >= key.length ? 1 : 0));
    for (const w of cand) {
      if (out.length >= need) break;
      out.push(w);
    }
    return out.slice(0, need);
  }
  const VP_SHADES = [
    {
      w: ["warm", "hot", "boiling"],
      t: "that something is hot",
      s: "The soup was so hot that steam poured off the top. It was ___.",
      f: ["sparkling", "crumbly", "polite"]
    },
    {
      w: ["cool", "chilly", "cold", "freezing"],
      t: "that something is cold",
      s: "It was so cold that the pond turned to solid ice. The day was ___.",
      f: ["cheerful", "crowded", "sticky"]
    },
    {
      w: ["damp", "wet", "soaked", "drenched"],
      t: "that something has water on it",
      s: "Rain fell for hours and my coat was soaked all the way through. It was ___.",
      f: ["speckled", "crunchy", "golden"]
    },
    {
      w: ["big", "huge", "gigantic"],
      t: "that something is big",
      s: "The ship was so huge that it blocked the whole sky. It was ___.",
      f: ["striped", "wooden", "polite"]
    },
    {
      w: ["jog", "run", "sprint"],
      t: "to move fast on your feet",
      s: "She had to run the last part of the race, so she began to ___ to the line.",
      f: ["whisper", "collect", "borrow"]
    },
    {
      w: ["annoyed", "upset", "angry", "furious"],
      t: "that someone is angry",
      s: "He was so angry that his face turned red and he stomped away. He was ___.",
      f: ["sleepy", "curious", "careful"]
    },
    {
      w: ["nibble", "eat", "gobble"],
      t: "to put food in your mouth",
      s: "The puppy was too hungry to eat slowly. He began to ___ his whole dinner.",
      f: ["whistle", "borrow", "sparkle"]
    },
    {
      w: ["whisper", "talk", "shout"],
      t: "to use your voice",
      s: "The crowd was too loud for her to talk, so she had to ___.",
      f: ["giggle", "listen", "sneeze"]
    },
    {
      w: ["pretty", "beautiful", "stunning"],
      t: "that something looks nice",
      s: "The sunset was so beautiful that everyone stopped and stared. It was ___.",
      f: ["wonderful", "crowded", "sticky"]
    },
    {
      w: ["sip", "drink", "gulp"],
      t: "to take a drink",
      s: "She was too thirsty to drink slowly. She swallowed the milk in one big ___.",
      f: ["stretch", "whisper", "crumb"]
    },
    {
      w: ["breezy", "windy", "stormy"],
      t: "about the air outside",
      s: "It was so windy that trees bent over and rain slapped the windows. The night was ___.",
      f: ["crowded", "polite", "dusty"]
    },
    {
      w: ["poke", "hit", "smash"],
      t: "to strike something",
      s: "He hit the old pot so hard that it broke. He did not just tip it, he had to ___ it.",
      f: ["borrow", "whisper", "collect"]
    },
    {
      w: ["like", "love", "adore"],
      t: "that you enjoy something",
      s: "She did not just love that book. She read it six times because she ___ it.",
      f: ["borrow", "forget", "deliver"]
    },
    {
      w: ["sad", "miserable", "heartbroken"],
      t: "that someone feels sad",
      s: "He was so miserable that he cried all afternoon. He felt ___.",
      f: ["thoughtful", "wonderful", "crowded"]
    },
    {
      w: ["happy", "thrilled", "overjoyed"],
      t: "that someone feels happy",
      s: "She was so thrilled about the trip that she jumped up and down. She was ___.",
      f: ["confused", "wonderful", "sleepy"]
    },
    {
      w: ["tired", "weary", "exhausted"],
      t: "that someone needs rest",
      s: "After the long hike she was so weary that she fell asleep in the car. She was ___.",
      f: ["thoughtful", "delighted", "hungry"]
    },
    {
      w: ["bumpy", "rough", "jagged"],
      t: "that something is not smooth",
      s: "The rough rocks had sharp points that could cut you. They were ___.",
      f: ["polished", "crowded", "shiny"]
    },
    {
      w: ["quiet", "loud", "deafening"],
      nc: 1,
      t: "about how much noise there is",
      s: "The drums were so loud that we covered our ears. The sound was ___.",
      f: ["wonderful", "delicious", "sandy"]
    },
    {
      w: ["tasty", "delicious", "scrumptious"],
      t: "about food that tastes good",
      s: "The pie was so delicious that everyone asked for a second slice. It was ___.",
      f: ["expensive", "wooden", "sleepy"]
    },
    {
      w: ["nudge", "push", "shove"],
      t: "to move something away from you",
      s: "He gave the stuck door a push, and then he had to ___ it with his shoulder.",
      f: ["whisper", "collect", "borrow"]
    },
    {
      w: ["toss", "throw", "hurl"],
      t: "to send something through the air",
      s: "She could not just throw the ball that far. She had to ___ it across the field.",
      f: ["borrow", "whisper", "deliver"]
    },
    {
      w: ["take", "grab", "snatch"],
      t: "to get something with your hand",
      s: "The bird did not gently grab the bread. It swooped down to ___ it and flew off.",
      f: ["whisper", "deliver", "polish"]
    },
    {
      w: ["cry", "sob", "wail"],
      t: "to make sad sounds",
      s: "She began to sob, and then she started to ___ so loudly that we heard her outside.",
      f: ["whisper", "giggle", "listen"]
    },
    {
      w: ["mist", "drizzle", "rain", "downpour"],
      t: "about water falling from the sky",
      s: "It started to rain, and soon it was such a heavy ___ that the street flooded.",
      f: ["sandstorm", "sunshine", "shadow"]
    },
    {
      w: ["dim", "bright", "blinding"],
      nc: 1,
      t: "about how much light there is",
      s: "The bright sun bounced off the snow until it was almost ___.",
      f: ["crowded", "wonderful", "dusty"]
    },
    {
      w: ["okay", "good", "excellent"],
      t: "that something turned out well",
      s: "The meal was good, but the dessert was the best thing I ever tasted. It was ___.",
      f: ["surprising", "crowded", "wooden"]
    },
    {
      w: ["nervous", "scared", "terrified"],
      t: "that someone is afraid",
      s: "She was so scared during the storm that she hid under the bed and shook. She was ___.",
      f: ["delighted", "surprising", "sleepy"]
    },
    {
      w: ["tiptoe", "step", "stomp"],
      t: "to move your feet on the floor",
      s: "He tried to step quietly, but he was so mad that he began to ___ down the hall.",
      f: ["whisper", "collect", "wander"]
    },
    {
      w: ["smile", "giggle", "laugh"],
      t: "to show that something is funny",
      s: "She started to giggle, and then she began to ___ out loud.",
      f: ["whisper", "shiver", "listen"]
    },
    {
      w: ["crack", "break", "shatter"],
      t: "that something comes apart",
      s: "The glass did not just break. It hit the floor and began to ___ into a hundred pieces.",
      f: ["whisper", "sparkle", "collect"]
    },
    {
      w: ["old", "elderly", "ancient"],
      t: "that something has been here a long time",
      s: "The elderly tree was alive long before my grandparents were born. It is ___.",
      f: ["crowded", "cheerful", "sparkly"]
    },
    {
      w: ["surprised", "shocked", "stunned"],
      t: "that something was not expected",
      s: "She was so shocked by the news that she dropped her fork. She was ___.",
      f: ["crowded", "colorful", "sunny"]
    },
    {
      w: ["dusty", "dirty", "filthy"],
      t: "that something needs washing",
      s: "His boots were dirty at lunch, and by dinner they were so ___ that mud fell off in chunks.",
      f: ["crowded", "cheerful", "sunny"]
    },
    {
      w: ["tug", "pull", "yank"],
      t: "to move something toward you",
      s: "She tried to pull the rope, then had to ___ it as hard as she could.",
      f: ["whisper", "deliver", "sparkle"]
    },
    {
      w: ["glance", "look", "stare"],
      t: "to use your eyes on something",
      s: "He tried not to look, but he could not help it and began to ___ right at the funny hat.",
      f: ["whisper", "wander", "collect"]
    },
    {
      w: ["brave", "daring", "fearless"],
      t: "that someone is not afraid to try",
      s: "She was daring enough to go first, and by the end of the day she was totally ___.",
      f: ["thoughtful", "crowded", "sleepy"]
    },
    {
      w: ["pat", "rub", "scrub"],
      t: "to move your hand across something",
      s: "She had to rub the spot, and then ___ it with a stiff brush to get it clean.",
      f: ["whisper", "deliver", "borrow"]
    },
    {
      w: ["crumb", "snack", "meal", "feast"],
      nc: 1,
      t: "about food you eat",
      s: "It was not just a meal. Twelve dishes covered the table. It was a ___.",
      f: ["pillow", "ladder", "puddle"]
    },
    {
      w: ["puddle", "pond", "lake", "ocean"],
      nc: 1,
      t: "about water sitting on the earth",
      s: "It was much wider than a lake. Ships sailed on it for days. It was an ___.",
      f: ["sandbox", "ladder", "basket"]
    },
    {
      w: ["bump", "hill", "mountain"],
      nc: 1,
      t: "about high land",
      s: "It was far taller than a hill, and snow sat on the top all year. It was a ___.",
      f: ["sandwich", "elephant", "basket"]
    },
    {
      w: ["pebble", "rock", "boulder"],
      t: "about stones",
      s: "It was much bigger than a rock. Four grown ups could not lift the ___.",
      f: ["blanket", "sandwich", "feather"]
    },
    {
      w: ["spark", "flame", "blaze"],
      t: "about fire",
      s: "One small flame grew and grew until the campfire was a bright ___.",
      f: ["puddle", "ribbon", "basket"]
    },
    {
      w: ["stroll", "walk", "march"],
      t: "about the way you walk",
      s: "She began to walk faster and faster, until she started to ___ like a drummer in a parade.",
      f: ["whisper", "collect", "sparkle"]
    },
    {
      w: ["nap", "sleep", "hibernate"],
      t: "about resting your body",
      s: "A bear does more than sleep in winter. It stays asleep for months, and we say it can ___.",
      f: ["celebrate", "disappear", "wander"]
    },
    {
      w: ["tap", "knock", "pound"],
      t: "to hit a door with your hand",
      s: "He gave a small knock, and when nobody came he began to ___ with his fist.",
      f: ["whisper", "sparkle", "borrow"]
    }
  ];
  function genShades(L) {
    const it = pick(VP_SHADES), w = it.w, n = w.length;
    const top = w[n - 1], mid = w[n - 2];
    const lowPair = w.slice(0, n - 2).slice(0, 2);
    let ok = L === 1 ? [1, 2, 4, 6] : L === 2 ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 7];
    if (n < 4) ok = ok.filter((x) => x !== 2);
    if (it.nc) ok = ok.filter((x) => x !== 6);
    const t = pick(ok);
    if (t === 1) {
      const wrongs2 = vpPad(top, w.slice(0, 2), it.f, 3);
      return q(
        "All of these words ".concat(/^about /.test(it.t) ? "are" : "mean", " ").concat(it.t, ". Which word is the STRONGEST?"),
        "",
        choicesFrom(top, wrongs2),
        "Line the words up like steps, from a little to a lot. ".concat(cap(w[0]), " is only a little. The word on the top step is the one you want."),
        "All of these words ".concat(/^about /.test(it.t) ? "are" : "mean", " ").concat(it.t, ". Look at the four words and tap the strongest one.")
      );
    }
    if (t === 2) {
      const wrongs2 = [w[n - 1], w[n - 2], w[n - 3]];
      return q(
        "All of these words ".concat(/^about /.test(it.t) ? "are" : "mean", " ").concat(it.t, ". Which word is the WEAKEST?"),
        "",
        choicesFrom(w[0], wrongs2),
        "Line the words up like steps, from a little to a lot. The weakest word sits on the bottom step, so look for the smallest amount.",
        "All of these words ".concat(/^about /.test(it.t) ? "are" : "mean", " ").concat(it.t, ". Look at the four words and tap the weakest one.")
      );
    }
    if (t === 3) {
      const tri = [w[0], w[n - 2], w[n - 1]];
      const key = tri.join(", ");
      const disp = [tri[1], tri[2], tri[0]].join(", ");
      const wrongs2 = [[2, 1, 0], [1, 0, 2], [0, 2, 1]].map((p) => p.map((i) => tri[i]).join(", "));
      return q(
        'Put these three words in order from the WEAKEST word to the STRONGEST word:<br><span class="passage">'.concat(disp, "</span>"),
        "",
        choicesFrom(key, wrongs2),
        "Read each list out loud and ask if it grows. A good list starts small and gets bigger every step. If any step goes down, cross that list out.",
        "Put these three words in order from the weakest word to the strongest word. The words are ".concat(disp, ". Look at all four lists, then tap the one that is in the right order.")
      );
    }
    if (t === 4) {
      const wrongs2 = vpPad(top, lowPair, it.f, 3);
      return q(
        'Which word finishes the sentence with the STRONGEST meaning?<br><span class="passage">'.concat(it.s.replace("___", "_____"), "</span>"),
        "",
        choicesFrom(top, wrongs2),
        'The sentence already used the word "'.concat(mid, '." A blank that comes after a clue like that needs a word with even more power than ').concat(mid, "."),
        "Which word finishes this sentence with the strongest meaning? ".concat(it.s.replace("___", "blank"))
      );
    }
    if (t === 5) {
      const wrongs2 = vpPad(top, lowPair, it.f, 3);
      return q(
        'Which word is stronger than "'.concat(mid, '"?'),
        "",
        choicesFrom(top, wrongs2),
        "Picture a ladder of words. ".concat(cap(mid), " is already high up, so do not pick a word that is smaller. Climb one step up, not down."),
        "Which word is stronger than ".concat(mid, "?")
      );
    }
    if (t === 6) {
      return q(
        'Which word is closest in meaning to "'.concat(w[0], '"?'),
        "",
        choicesFrom(w[1], vpPad(w[1], [], it.f, 3)),
        "Try each word in a sentence with ".concat(w[0], ". Three of them are about something else completely. Only one ").concat(/^about /.test(it.t) ? "is" : "means", " ").concat(it.t, "."),
        "Which word is closest in meaning to ".concat(w[0], "?")
      );
    }
    const wrongs = vpPad(top, lowPair, it.f, 3);
    return q(
      'A writer used the word "'.concat(mid, '." She wants a word with even more power. Which word should she pick?'),
      "",
      choicesFrom(top, wrongs),
      "Good writers move UP the word ladder. Going up means more, going down means less, and ".concat(w[0], " is way down at the bottom."),
      "A writer used the word ".concat(mid, ". She wants a word with even more power. Which word should she pick?")
    );
  }
  const VP_CATLABEL = [
    {
      m: ["rose", "tulip", "daisy"],
      k: "flowers",
      d: ["trees", "grasses", "seeds"],
      n: "wagon",
      e: "A tree and a seed live in a garden too. Only one word tells what all three ARE."
    },
    {
      m: ["oak", "pine", "maple"],
      k: "trees",
      d: ["flowers", "bushes", "leaves"],
      n: "wagon",
      e: "Leaves grow ON these, so leaves is a part, not the group. Ask what the whole thing is."
    },
    {
      m: ["robin", "eagle", "owl"],
      k: "birds",
      d: ["insects", "bats", "fish"],
      n: "frog",
      e: "A bat flies but it is not a bird. Flying is not the group, feathers are."
    },
    {
      m: ["shark", "tuna", "trout"],
      k: "fish",
      d: ["frogs", "crabs", "whales"],
      n: "camel",
      e: "A crab and a whale live in water too. Living in water is not enough to be the same group."
    },
    {
      m: ["ant", "bee", "beetle"],
      k: "insects",
      d: ["spiders", "worms", "birds"],
      n: "turtle",
      e: "A spider is small and creepy but it has eight legs, not six. Count before you group."
    },
    {
      m: ["hammer", "saw", "wrench"],
      k: "tools",
      d: ["toys", "pots", "rocks"],
      n: "muffin",
      e: "Ask what a grown up uses all three FOR. The word that names the job is the group."
    },
    {
      m: ["car", "bus", "truck"],
      k: "vehicles",
      d: ["roads", "wheels", "garages"],
      n: "chair",
      e: "A wheel is a part of these and a garage is where one sleeps. Name the whole, not the part or the place."
    },
    {
      m: ["shirt", "pants", "coat"],
      k: "clothes",
      d: ["towels", "blankets", "curtains"],
      n: "spoon",
      e: "A towel is cloth but nobody wears it out the door. Ask what you put ON your body."
    },
    {
      m: ["apple", "pear", "peach"],
      k: "fruits",
      d: ["berries", "seeds", "beans"],
      n: "brick",
      e: "A seed is inside a fruit. Inside parts are not the group the whole thing belongs to."
    },
    {
      m: ["carrot", "pea", "onion"],
      k: "vegetables",
      d: ["fruits", "grains", "wildflowers"],
      n: "button",
      e: "These grow in a garden like flowers do, but only one word says what you eat for dinner."
    },
    {
      m: ["chair", "stool", "bench"],
      k: "seats",
      d: ["tables", "beds", "doors"],
      n: "onion",
      e: "A bed is furniture too. Ask the smaller question: what do you do on all three?"
    },
    {
      m: ["penny", "dime", "quarter"],
      k: "coins",
      d: ["bills", "cards", "stamps"],
      n: "crayon",
      e: "A dollar bill is money too, but it is not round metal. Match the shape and the stuff."
    },
    {
      m: ["circle", "square", "triangle"],
      k: "shapes",
      d: ["colors", "numbers", "letters"],
      n: "monkey",
      e: "These are things you draw, not things you count or read. Ask what kind of thing each one is."
    },
    {
      m: ["red", "green", "purple"],
      k: "colors",
      d: ["shapes", "sounds", "tastes"],
      n: "zebra",
      e: "You see these with your eyes and you cannot hear them or taste them. Match the sense."
    },
    {
      m: ["Monday", "Friday", "Sunday"],
      k: "days",
      d: ["months", "seasons", "hours"],
      n: "garden",
      e: "A month is much longer and an hour is much shorter. Line the time words up by size."
    },
    {
      m: ["June", "March", "October"],
      k: "months",
      d: ["days", "seasons", "weeks"],
      n: "sandal",
      e: "A season holds three of these. Pick the time word that is exactly the right size."
    },
    {
      m: ["spring", "summer", "winter"],
      k: "seasons",
      d: ["months", "holidays", "weeks"],
      n: "pillow",
      e: "These name a long stretch of weather, not one square on a calendar."
    },
    {
      m: ["elbow", "knee", "shoulder"],
      k: "body parts",
      d: ["pieces of clothing", "muscles", "bandages"],
      n: "kettle",
      e: "A bandage goes ON you and clothes go ON you. Only one word names what you already have."
    },
    {
      m: ["milk", "juice", "water"],
      k: "drinks",
      d: ["snacks", "fruits", "bowls"],
      n: "towel",
      e: "A bowl holds them and fruit makes juice, but neither one tells what these ARE."
    },
    {
      m: ["violin", "drum", "flute"],
      k: "instruments",
      d: ["songs", "singers", "loudspeakers"],
      n: "pillow",
      e: "A song is what comes OUT of these. Name the object, not the sound it makes."
    },
    {
      m: ["soccer", "tennis", "hockey"],
      k: "sports",
      d: ["teams", "balls", "coaches"],
      n: "muffin",
      e: "A team plays it and a ball is used in it. Neither one is the thing itself."
    },
    {
      m: ["doctor", "teacher", "farmer"],
      k: "jobs",
      d: ["schools", "tools", "hobbies"],
      n: "penguin",
      e: "A hobby is something you do for fun. These are things people get paid to do."
    },
    {
      m: ["hospital", "library", "museum"],
      k: "buildings",
      d: ["city streets", "parks", "cities"],
      n: "sailor",
      e: "A park is a place but it has no roof. Ask which word means a place with walls."
    },
    {
      m: ["cup", "plate", "bowl"],
      k: "dishes",
      d: ["pots", "napkins", "tables"],
      n: "glove",
      e: "A pot is for cooking and a napkin is cloth. Ask which things food is served IN or ON."
    },
    {
      m: ["spoon", "fork", "knife"],
      k: "utensils",
      d: ["dishes", "paper napkins", "glasses"],
      n: "scarf",
      e: "A plate holds the food and these move the food. The job tells you the group."
    },
    {
      m: ["rain", "snow", "fog"],
      k: "weather",
      d: ["seasons", "clouds", "rivers"],
      n: "drum",
      e: "A cloud makes rain but a cloud is not rain. Pick the word that covers all three at once."
    },
    {
      m: ["Mars", "Earth", "Jupiter"],
      k: "planets",
      d: ["stars", "small moons", "comets"],
      n: "blender",
      e: "A star burns and a moon circles a planet. These three all circle the sun."
    },
    {
      m: ["lion", "tiger", "leopard"],
      k: "big cats",
      d: ["bears", "wild wolves", "pets"],
      n: "walrus",
      e: "A bear is big and wild but it does not purr or have whiskers like these do."
    },
    {
      m: ["couch", "dresser", "table"],
      k: "furniture",
      d: ["dishes", "window curtains", "toys"],
      n: "yogurt",
      e: "A curtain is in a room too. Ask which things sit on the floor and hold you or your stuff."
    },
    {
      m: ["sandal", "boot", "sneaker"],
      k: "shoes",
      d: ["socks", "gloves", "hats"],
      n: "pumpkin",
      e: "A sock also goes on your foot, but it is soft cloth and it goes on first."
    },
    {
      m: ["anger", "joy", "fear"],
      k: "feelings",
      d: ["quick actions", "places", "colors"],
      n: "stone",
      e: "You cannot point at these or hold them. Ask what happens INSIDE a person."
    },
    {
      m: ["corn", "rice", "wheat"],
      k: "grains",
      d: ["fruits", "meats", "spices"],
      n: "cloud",
      e: "A spice adds flavor in a tiny bit. These fill a whole bowl and grow in a field."
    },
    {
      m: ["north", "south", "east"],
      k: "directions",
      d: ["maps", "roads", "places on a map"],
      n: "green",
      e: "A map shows these but is not one. These are the way you point, not the paper."
    },
    {
      m: ["seven", "twelve", "thirty"],
      k: "numbers",
      d: ["letters", "shapes", "words"],
      n: "donkey",
      e: "You use these to count. Letters build words and shapes are drawn, so cross those out."
    },
    {
      m: ["cotton", "wool", "silk"],
      k: "fabrics",
      d: ["metals", "papers", "plastics"],
      n: "peanut",
      e: "These are soft and can be sewn. Ask what a shirt is made of before you pick."
    },
    {
      m: ["gold", "silver", "copper"],
      k: "metals",
      d: ["rocks", "woods", "powders"],
      n: "tulip",
      e: "These are dug from the ground like rocks, but they are shiny and can be melted."
    },
    {
      m: ["canoe", "ferry", "sailboat"],
      k: "boats",
      d: ["trains", "wagons", "bridges"],
      n: "saucer",
      e: "A bridge crosses water and so do these, but only these float on top of it."
    },
    {
      m: ["jet", "glider", "helicopter"],
      k: "aircraft",
      d: ["boats", "freight trains", "wagons"],
      n: "sponge",
      e: "Ask where all three travel. The sky answer wins, the ground answers do not."
    },
    {
      m: ["Spanish", "English", "French"],
      k: "languages",
      d: ["countries", "cities", "people"],
      n: "radish",
      e: "A country is a place and these are ways to talk. Ask if you can hear it or walk on it."
    },
    {
      m: ["Georgia", "Texas", "Ohio"],
      k: "states",
      d: ["cities", "countries", "rivers"],
      n: "walnut",
      e: "A state is bigger than a city and smaller than a country. Match the size."
    },
    {
      m: ["cow", "pig", "sheep"],
      k: "farm animals",
      d: ["pets", "wild animals", "sea animals"],
      n: "table",
      e: "A pet lives in your house and a wild animal lives on its own. These live in a barn."
    },
    {
      m: ["whale", "octopus", "crab"],
      k: "sea animals",
      d: ["insects", "birds", "farm animals"],
      n: "pencil",
      e: "Ask where all three live. Do not stop at one animal, check every one."
    },
    {
      m: ["hut", "cabin", "castle"],
      k: "homes",
      d: ["stores", "schools", "barns"],
      n: "saddle",
      e: "A barn is a building too. Ask which buildings people sleep in every night."
    },
    {
      m: ["pie", "cookie", "cake"],
      k: "desserts",
      d: ["vegetables", "drinks", "meats"],
      n: "shovel",
      e: "These come at the END of dinner and taste sweet. Sort food by when you eat it."
    },
    {
      m: ["shovel", "rake", "hoe"],
      k: "garden tools",
      d: ["kitchen tools", "toys", "dishes"],
      n: "poodle",
      e: "All three have a long handle and dig or pull dirt. Match the handle to the job."
    },
    {
      m: ["crayon", "marker", "chalk"],
      k: "drawing tools",
      d: ["cutting tools", "cleaning tools", "toys"],
      n: "pillow",
      e: "Ask what mark each one leaves behind. Same mark, same group."
    },
    {
      m: ["bagel", "muffin", "biscuit"],
      k: "breads",
      d: ["fruits", "meats", "drinks"],
      n: "hammer",
      e: "All three start as dough and go in an oven. Follow how a food is made."
    }
  ];
  function genCategoryLabel(L) {
    const it = pick(VP_CATLABEL);
    const list = it.m.join(", ");
    const strat = "Find the word that covers ALL THREE, not just one of them. If even one word does not fit, cross that answer out. ";
    const t = L === 1 ? pick([1, 4]) : pick([1, 2, 3, 4]);
    if (t === 1) {
      return q(
        "".concat(cap(it.m[0]), ", ").concat(it.m[1], ", and ").concat(it.m[2], " are all ___."),
        "",
        choicesFrom(it.k, it.d),
        strat + it.e,
        "Listen. ".concat(cap(it.m[0]), ", ").concat(it.m[1], ", and ").concat(it.m[2], " are all what? Look at the four words and tap the group they belong to.")
      );
    }
    if (t === 2) {
      return q(
        "What is the name of the group that ".concat(list, " belong to?"),
        "",
        choicesFrom(it.k, it.d),
        strat + it.e,
        "What is the name of the group that ".concat(list, " all belong to?")
      );
    }
    if (t === 3) {
      return q(
        'Which group does the word "'.concat(it.m[1], '" belong to?'),
        "",
        choicesFrom(it.k, it.d),
        strat + it.e,
        "Which group does the word ".concat(it.m[1], " belong to?")
      );
    }
    return q(
      'Three of these belong in the group "'.concat(it.k, '." Which one does NOT?'),
      "",
      choicesFrom(it.n, it.m),
      /* it.e names the near-miss category words, and none of those are on the
         screen in this variant, so it stays out of this explanation. */
      "Take the group name and test the words against it one at a time. Ask yourself whether ".concat(it.m[0], " goes with the ").concat(it.k, ", then ask the same about the other three. Three will fit and one will stick out."),
      "Three of these words belong in the group called ".concat(it.k, ". Look at the four words and tap the one that does not belong.")
    );
  }
  const VP_PART = [
    { p: "wheel", w: "car", d: ["boat", "kite", "ladder"], pd: ["branch", "feather", "petal"] },
    { p: "petal", w: "flower", d: ["gray rock", "shoe", "cloud"], pd: ["wheel", "handle", "antler"] },
    { p: "page", w: "book", d: ["chair", "apple", "river"], pd: ["wing", "root", "tire"] },
    { p: "branch", w: "tree", d: ["table", "cup", "cloud"], pd: ["wheel", "zipper", "pillow"] },
    { p: "root", w: "plant", d: ["chair", "truck", "lamp"], pd: ["wheel", "button", "paw"] },
    { p: "wing", w: "bird", d: ["fish", "snake", "worm"], pd: ["hoof", "fin", "tusk"] },
    { p: "fin", w: "fish", d: ["horse", "rabbit", "turkey"], pd: ["wing", "hoof", "antler"] },
    { p: "paw", w: "cat", d: ["robin", "goldfish", "beetle"], pd: ["fin", "wing", "root"] },
    { p: "hoof", w: "horse", d: ["robin", "goldfish", "frog"], pd: ["fin", "wing", "petal"] },
    { p: "tusk", w: "walrus", d: ["robin", "goldfish", "mouse"], pd: ["fin", "wing", "petal"] },
    { p: "shell", w: "turtle", d: ["small puppy", "pony", "robin"], pd: ["bird wing", "hoof", "mane"] },
    { p: "mane", w: "lion", d: ["goldfish", "frog", "ant"], pd: ["fin", "shell", "petal"] },
    { p: "handle", w: "cup", d: ["cloud", "river", "sock"], pd: ["petal", "feather", "root"] },
    { p: "lace", w: "shoe", d: ["hat", "pot", "book"], pd: ["petal", "wheel", "antler"] },
    { p: "sleeve", w: "shirt", d: ["leather shoe", "hat", "sock"], pd: ["wagon wheel", "petal", "tail"] },
    { p: "zipper", w: "jacket", d: ["red apple", "rock", "cloud"], pd: ["rose petal", "root", "beak"] },
    { p: "pocket", w: "pants", d: ["cloud", "rock", "river"], pd: ["petal", "wheel", "feather"] },
    { p: "roof", w: "house", d: ["shoe", "spoon", "apple"], pd: ["fin", "petal", "tail"] },
    { p: "keyboard", w: "computer", d: ["bicycle", "sandwich", "pillow"], pd: ["rose petal", "hoof", "anchor"] },
    { p: "screen", w: "phone", d: ["apple", "rock", "sock"], pd: ["rose petal", "root", "hoof"] },
    { p: "pedal", w: "bicycle", d: ["thick book", "hat", "cloud"], pd: ["petal", "feather", "beak"] },
    { p: "sail", w: "sailboat", d: ["dump truck", "house", "tree"], pd: ["wheel", "root", "tail"] },
    { p: "propeller", w: "plane", d: ["bicycle", "table", "book"], pd: ["tree root", "petal", "hoof"] },
    { p: "engine", w: "train", d: ["book", "shoe", "cloud"], pd: ["rose petal", "root", "beak"] },
    { p: "crust", w: "pizza", d: ["juice", "rock", "shoe"], pd: ["petal", "wheel", "feather"] },
    { p: "peel", w: "banana", d: ["gray rock", "chair", "cloud"], pd: ["wheel", "root", "beak"] },
    { p: "seed", w: "watermelon", d: ["wooden chair", "shoe", "cloud"], pd: ["wheel", "petal", "hoof"] },
    { p: "lid", w: "jar", d: ["river", "cloud", "tree"], pd: ["petal", "hoof", "antler"] },
    { p: "spout", w: "teapot", d: ["thick book", "shoe", "rug"], pd: ["petal", "root", "feather"] },
    { p: "blade", w: "knife", d: ["pillow", "balloon", "cloud"], pd: ["petal", "root", "hoof"] },
    { p: "bristles", w: "toothbrush", d: ["paper cup", "thick book", "shoe"], pd: ["rose petal", "wheel", "root"] },
    { p: "eraser", w: "pencil", d: ["paper cup", "shoe", "rock"], pd: ["rose petal", "hoof", "sail"] },
    { p: "cover", w: "notebook", d: ["long carrot", "puddle", "stone"], pd: ["petal", "hoof", "fin"] },
    { p: "stinger", w: "bee", d: ["robin", "goldfish", "puppy"], pd: ["shark fin", "hoof", "petal"] },
    { p: "string", w: "guitar", d: ["drum", "whistle", "trumpet"], pd: ["rose petal", "hoof", "fin"] },
    { p: "brick", w: "wall", d: ["river", "cloud", "shirt"], pd: ["petal", "feather", "fin"] },
    { p: "step", w: "staircase", d: ["metal spoon", "cloud", "shoe"], pd: ["petal", "fin", "beak"] },
    { p: "battery", w: "flashlight", d: ["long carrot", "pillow", "stone"], pd: ["rose petal", "root", "fin"] },
    { p: "beak", w: "duck", d: ["cow", "pig", "goldfish"], pd: ["fin", "hoof", "antler"] },
    { p: "antler", w: "deer", d: ["goldfish", "puppy", "frog"], pd: ["shark fin", "shell", "petal"] },
    { p: "whisker", w: "mouse", d: ["robin", "frog", "goldfish"], pd: ["shark fin", "petal", "root"] },
    { p: "leaf", w: "bush", d: ["rock", "car", "shoe"], pd: ["wheel", "hoof", "anchor"] },
    { p: "stem", w: "tulip", d: ["rock", "truck", "cup"], pd: ["wheel", "fin", "hoof"] },
    { p: "window", w: "classroom", d: ["long carrot", "sandal", "puddle"], pd: ["rose petal", "fin", "hoof"] },
    { p: "cushion", w: "couch", d: ["carrot", "stone", "cup"], pd: ["rose petal", "root", "fin"] },
    { p: "drawer", w: "dresser", d: ["long carrot", "cloud", "sandal"], pd: ["rose petal", "root", "fin"] },
    { p: "faucet", w: "sink", d: ["book", "pillow", "rug"], pd: ["rose petal", "hoof", "sail"] },
    { p: "mattress", w: "bed", d: ["cup", "shoe", "book"], pd: ["rose petal", "root", "beak"] },
    { p: "bulb", w: "lamp", d: ["carrot", "rug", "book"], pd: ["petal", "root", "hoof"] },
    { p: "peak", w: "mountain", d: ["mud puddle", "kettle", "ribbon"], pd: ["petal", "fin", "zipper"] },
    { p: "sand", w: "beach", d: ["kitchen", "library", "attic"], pd: ["wheel", "petal", "zipper"] },
    { p: "cloud", w: "sky", d: ["basement", "tunnel", "cave"], pd: ["wheel", "petal", "hoof"] },
    { p: "twig", w: "pine tree", d: ["red wagon", "kettle", "saddle"], pd: ["wheel", "fin", "zipper"] },
    { p: "thorn", w: "rosebush", d: ["soft pillow", "balloon", "puddle"], pd: ["wheel", "fin", "zipper"] }
  ];
  const VP_FUNC = [
    { o: "whisk", v: "mixing eggs and batter", d: ["cutting a loaf of bread", "sweeping up the dust", "holding a cold drink"], od: ["ladder", "pillow", "crayon"] },
    { o: "broom", v: "sweeping the floor", d: ["pouring out the juice", "measuring the table", "washing your hair"], od: ["spoon", "mitten", "crayon"] },
    { o: "ladder", v: "reaching a high place", d: ["keeping the food cold", "drying your wet hands", "cutting the thick paper"], od: ["spoon", "mitten", "sponge"] },
    { o: "hammer", v: "pounding in a nail", d: ["stirring the hot soup", "wiping a dirty window", "tying up a shoelace"], od: ["pillow", "mitten", "sponge"] },
    { o: "scissors", v: "cutting paper and cloth", d: ["warming up a bowl of cold soup", "holding the rain off", "digging a deep hole"], od: ["feather pillow", "mitten", "balloon"] },
    { o: "thermometer", v: "telling how hot it is", d: ["telling how heavy it is", "telling how long it is", "telling how far it is"], od: ["feather pillow", "wagon", "crayon"] },
    { o: "umbrella", v: "keeping the rain off you", d: ["keeping your food warm", "keeping your shoes clean", "keeping the door shut"], od: ["wooden spoon", "crayon", "sponge"] },
    { o: "telescope", v: "seeing things far away", d: ["seeing things under water", "hearing very quiet sounds", "smelling very faint smells"], od: ["feather pillow", "wagon", "sponge"] },
    { o: "stapler", v: "holding papers together", d: ["cutting the papers apart", "coloring the papers in", "folding the papers up"], od: ["feather pillow", "sponge", "mitten"] },
    { o: "ruler", v: "measuring how long it is", d: ["measuring how hot it is", "measuring how loud it is", "measuring how heavy it is"], od: ["pillow", "sponge", "mitten"] },
    { o: "calendar", v: "showing the days of the month", d: ["showing the hours of the day", "showing the way to another town", "showing how tall you have grown"], od: ["kitchen sponge", "mitten", "wagon"] },
    { o: "key", v: "opening a locked door", d: ["sweeping a dusty floor", "stirring a pot of soup", "cutting a piece of rope"], od: ["pillow", "sponge", "crayon"] },
    { o: "comb", v: "making your hair neat", d: ["making your whole bed neat", "making the soup hot", "making the room dark"], od: ["wagon", "ladder", "sponge"] },
    { o: "mirror", v: "seeing what you look like", d: ["hearing what a bird sounds like", "feeling how cold the air is", "finding out what time it is"], od: ["spoon", "mitten", "crayon"] },
    { o: "kettle", v: "heating water for tea", d: ["cooling water for ice", "cutting bread for toast", "washing dishes after dinner"], od: ["pillow", "crayon", "mitten"] },
    { o: "sponge", v: "wiping up a spill", d: ["nailing up a shelf", "cutting up an apple", "lighting up a room"], od: ["ladder", "crayon", "wagon"] },
    { o: "flashlight", v: "lighting up a dark place", d: ["cooling down a hot room", "opening up a locked box", "writing down a phone number"], od: ["feather pillow", "mitten", "spoon"] },
    { o: "magnet", v: "sticking to metal things", d: ["sticking to glass things", "floating on top of water", "cutting through thick rope"], od: ["pillow", "crayon", "mitten"] },
    { o: "net", v: "catching fish in the water", d: ["keeping soup inside a bowl", "pounding nails into wood", "writing neat words on paper"], od: ["pillow", "crayon", "ladder"] },
    { o: "oar", v: "moving a boat through water", d: ["moving dirt out of a hole", "cutting a branch off a tree", "holding two papers together"], od: ["pillow", "crayon", "mitten"] },
    { o: "saddle", v: "sitting on a horse safely", d: ["sleeping in a bed softly", "cooking a whole meal quickly", "washing a muddy dog gently"], od: ["crayon", "sponge", "kettle"] },
    { o: "leash", v: "walking a dog safely", d: ["feeding a fish quickly", "brushing your teeth well", "locking the front door"], od: ["crayon", "sponge", "kettle"] },
    { o: "helmet", v: "keeping your head safe", d: ["keeping your feet dry", "keeping your hands warm", "keeping your lunch hot"], od: ["crayon", "sponge", "wagon"] },
    { o: "apron", v: "keeping your clothes clean", d: ["keeping your hair dry", "keeping your toys safe and dry", "keeping your room warm"], od: ["crayon", "wagon", "kettle"] },
    { o: "funnel", v: "pouring into a small hole", d: ["sweeping under a big table", "writing on a smooth board", "digging into the hard ground"], od: ["crayon", "pillow", "mitten"] },
    { o: "strainer", v: "draining water off noodles", d: ["pouring milk into a glass", "beating two eggs in a bowl", "baking a cake in the oven"], od: ["box of crayons", "pillow", "mitten"] },
    { o: "rake", v: "gathering up fallen leaves", d: ["pounding in wooden fence posts", "melting down frozen ice cubes", "measuring out long pieces of rope"], od: ["crayon", "pillow", "sponge"] },
    { o: "wrench", v: "turning a tight bolt", d: ["painting a wooden fence", "sweeping a dusty porch", "cutting a thick branch"], od: ["crayon", "pillow", "mitten"] },
    { o: "screwdriver", v: "turning a screw", d: ["boiling an egg", "sweeping a step", "folding a towel"], od: ["box of crayons", "pillow", "mitten"] },
    { o: "glue", v: "sticking two things together", d: ["pulling two things far apart", "keeping two things very cold", "washing two things until clean"], od: ["ladder", "pillow", "mitten"] },
    { o: "whistle", v: "making a loud signal", d: ["making a warm blanket", "making a sweet dessert", "making a tall tower"], od: ["feather pillow", "crayon", "sponge"] },
    { o: "clock", v: "telling you what time it is", d: ["telling you how heavy you are", "telling you how warm the air is", "telling you where the store is"], od: ["pillow", "crayon", "sponge"] },
    { o: "backpack", v: "carrying books to school", d: ["keeping milk cold all day", "cutting food into small bits", "locking a bike to a rack"], od: ["box of crayons", "sponge", "kettle"] },
    { o: "envelope", v: "holding a letter you mail", d: ["holding the soup you cook", "holding the nail you pound", "holding the water you drink"], od: ["wooden ladder", "kettle", "wagon"] },
    { o: "bandage", v: "covering a small cut", d: ["covering a hot frying pan", "opening a stuck jar", "digging a deep hole"], od: ["wooden ladder", "kettle", "wagon"] },
    { o: "anchor", v: "holding a boat in one place", d: ["pushing a boat through the waves", "pulling a wagon up a steep hill", "lifting a box onto a high shelf"], od: ["crayon", "mitten", "sponge"] },
    { o: "lantern", v: "giving light on a dark path", d: ["giving shade on a hot day", "giving water to a dry plant", "giving warmth to cold hands"], od: ["box of crayons", "mitten", "sponge"] },
    { o: "thermos", v: "keeping a drink hot for hours", d: ["keeping a shirt clean for days", "keeping a room bright at night", "keeping a door open in the wind"], od: ["box of crayons", "mitten", "ladder"] },
    { o: "pillow", v: "resting your head at night", d: ["drying your hands in the kitchen", "carrying your lunch to school", "washing your face in the morning"], od: ["crayon", "ladder", "kettle"] },
    { o: "blanket", v: "keeping you warm in bed", d: ["keeping you dry in the rain", "keeping you safe on a bike", "keeping you cool in the sun"], od: ["box of crayons", "ladder", "kettle"] },
    { o: "microscope", v: "seeing things that are too small", d: ["seeing things that are too far", "hearing sounds that are too quiet", "lifting loads that are too heavy"], od: ["box of crayons", "mitten", "wagon"] },
    { o: "watering can", v: "giving plants a drink", d: ["giving plants some shade", "giving plants a haircut", "giving plants a new pot"], od: ["box of crayons", "mitten", "ladder"] }
  ];
  const VP_GOES = [
    { a: "shoe", b: "sock", d: ["spoon", "cloud", "crayon"] },
    { a: "pencil", b: "paper", d: ["sandal", "cloud", "carrot"] },
    { a: "needle", b: "thread", d: ["wagon", "pillow", "carrot"] },
    { a: "lock", b: "key", d: ["soup", "cloud", "leaf"] },
    { a: "hammer", b: "nail", d: ["cloud", "sock", "grape"] },
    { a: "bread", b: "butter", d: ["wagon", "crayon", "cloud"] },
    { a: "cup", b: "saucer", d: ["hammer", "tree", "sandal"] },
    { a: "knife", b: "fork", d: ["cloud", "wagon", "leaf"] },
    { a: "toothbrush", b: "toothpaste", d: ["garden shovel", "curtain", "melon"] },
    { a: "pillow", b: "blanket", d: ["hammer", "long carrot", "crayon"] },
    { a: "broom", b: "dustpan", d: ["red apple", "cloud", "ribbon"] },
    { a: "raincoat", b: "umbrella", d: ["hammer", "crayon", "long carrot"] },
    { a: "snowball", b: "mittens", d: ["claw hammer", "crayon", "grape"] },
    { a: "bird", b: "nest", d: ["wagon", "spoon", "sandal"] },
    { a: "bee", b: "hive", d: ["wagon", "fork", "sandal"] },
    { a: "horse", b: "saddle", d: ["spoon", "cloud", "crayon"] },
    { a: "dog", b: "leash", d: ["spoon", "cloud", "melon"] },
    { a: "rowboat", b: "oar", d: ["carrot", "crayon", "button"] },
    { a: "letter", b: "stamp", d: ["carrot", "wagon", "pebble"] },
    { a: "lamp", b: "bulb", d: ["carrot", "wagon", "pebble"] },
    { a: "paint", b: "brush", d: ["wagon", "melon", "pebble"] },
    { a: "cow", b: "barn", d: ["wagon", "melon", "pebble"] },
    { a: "shovel", b: "bucket", d: ["melon", "ribbon", "pebble"] },
    { a: "ice cube", b: "freezer", d: ["silk ribbon", "pebble", "melon"] },
    { a: "baseball", b: "mitt", d: ["ribbon", "pebble", "carrot"] },
    { a: "kite", b: "string", d: ["pebble", "melon", "carrot"] }
  ];
  function genPartWhole(L) {
    const t = L === 1 ? pick([1, 2, 4, 6]) : pick([1, 2, 4, 5, 6]);
    if (t === 1) {
      const it2 = pick(VP_PART);
      return q(
        "".concat(cap(artA(it2.p)), " is part of ___."),
        "",
        choicesFrom(it2.w, it2.d),
        "Picture the whole thing in your head and look for the ".concat(it2.p, " on it. If you cannot find one, that answer is out."),
        "".concat(cap(artA(it2.p)), " is part of what? Look at the four words and tap the one that has ").concat(artA(it2.p), ".")
      );
    }
    if (t === 2) {
      const it2 = pick(VP_PART);
      return q(
        "Which one is part of ".concat(artA(it2.w), "?"),
        "",
        choicesFrom(it2.p, it2.pd),
        "Picture ".concat(artA(it2.w), " and point to each piece. Three of these belong to something else completely."),
        "Which one is part of ".concat(artA(it2.w), "? Look at the four words and tap the part.")
      );
    }
    if (t === 4) {
      const it2 = pick(VP_FUNC);
      return q(
        "What do you use ".concat(artA(it2.o), " for?"),
        "",
        choicesFrom(it2.v, it2.d),
        "Say the job out loud and picture your hands doing it. ".concat(cap(artA(it2.o)), " has one main job, so match the shape to the work."),
        "What do you use ".concat(artA(it2.o), " for? Look at the four choices and tap the job it does.")
      );
    }
    if (t === 5) {
      const it2 = pick(VP_FUNC);
      return q(
        "Which one would you use for ".concat(it2.v, "?"),
        "",
        choicesFrom(it2.o, it2.od),
        "Start with the job, then picture the tool. Ask which one is built the right way for that work.",
        "Which one would you use for ".concat(it2.v, "? Look at the four words and tap the right one.")
      );
    }
    const it = pick(VP_GOES);
    return q(
      "Which one goes with ".concat(artA(it.a), "?"),
      "",
      choicesFrom(it.b, it.d),
      "Two things go together when they are used at the same time. Picture yourself using ".concat(artA(it.a), " and see what your other hand is holding."),
      "Which one goes with ".concat(artA(it.a), "? Look at the four words and tap the one that belongs with it.")
    );
  }
  const VP_REALTHING = [
    {
      a: "cozy",
      k: "a blanket fort",
      d: ["a busy street", "a windy parking lot", "a crowded gym"],
      e: "Cozy means warm, small, and safe. Look for the spot you would curl up in, not the spot you would hurry through."
    },
    {
      a: "crunchy",
      k: "a raw carrot",
      d: ["a bowl of pudding", "a slice of soft bread", "a spoon of melted cheese"],
      e: "Crunchy is a sound word. Bite each one in your head and listen for the snap."
    },
    {
      a: "noisy",
      k: "a busy airport",
      d: ["an empty library", "a still pond at dawn", "a room where all are asleep"],
      e: "Noisy means full of sound. Count how many things are making sound in each place."
    },
    {
      a: "slippery",
      k: "an icy sidewalk",
      d: ["a sandy path", "a thick wool rug", "a rough brick wall"],
      e: "Slippery means your feet slide instead of grip. Ask which one you could not stand still on."
    },
    {
      a: "fragile",
      k: "a glass vase",
      d: ["a rubber ball", "a metal spoon", "a thick rope"],
      e: "Fragile means it breaks easily. Picture dropping each one and see which one shatters."
    },
    {
      a: "enormous",
      k: "a blue whale",
      d: ["a tiny ant", "a small marble", "a single raisin"],
      e: "Enormous is a size word way past big. Line the four up smallest to largest and take the last one."
    },
    {
      a: "sticky",
      k: "a puddle of syrup",
      d: ["a pile of dry sand", "a clean glass window", "a cold metal spoon"],
      e: "Sticky means it holds onto your fingers. Touch each one in your head and see what stays behind."
    },
    {
      a: "fluffy",
      k: "a baby chick",
      d: ["a smooth stone", "a metal spoon", "a glass window"],
      e: "Fluffy means soft and full of air. Squeeze each one in your head and feel which one puffs back."
    },
    {
      a: "prickly",
      k: "a cactus",
      d: ["a pillow", "a peach", "a puddle"],
      e: "Prickly means covered in sharp points. Ask which one you would not want to hug."
    },
    {
      a: "sour",
      k: "a lemon slice",
      d: ["a spoon of honey", "a piece of warm bread", "a cup of cold milk"],
      e: "Sour makes your mouth pucker. Taste each one in your head and watch your face."
    },
    {
      a: "salty",
      k: "ocean water",
      d: ["fresh rain", "maple syrup", "apple juice"],
      e: "Salty is the taste of the sea and of chips. Three of these taste sweet or plain instead."
    },
    {
      a: "gloomy",
      k: "a gray rainy day",
      d: ["a bright spring morning", "a warm sunny beach", "a room full of candles"],
      e: "Gloomy means dark and a little sad. Ask how much light and cheer each one has."
    },
    {
      a: "ancient",
      k: "a stone castle",
      d: ["a shiny new bicycle", "a fresh green apple", "a baby kitten"],
      e: "Ancient means very, very old. Ask how many years each one has been here."
    },
    {
      a: "steep",
      k: "a tall rocky hill",
      d: ["a flat wide field", "a calm still lake", "a smooth level road"],
      e: "Steep means it rises fast, so climbing it is hard. Picture riding a bike up each one."
    },
    {
      a: "filthy",
      k: "muddy boots",
      d: ["clean plates", "folded towels", "washed hands"],
      e: "Filthy is way past a little dirty. Ask which one would leave a mark on the rug."
    },
    {
      a: "spotless",
      k: "a scrubbed window",
      d: ["a dusty old shelf", "a muddy kitchen floor", "a greasy frying pan"],
      e: "Spotless means not one single spot is left. Look for the one nobody needs to clean."
    },
    {
      a: "hollow",
      k: "an empty log",
      d: ["a solid rock", "a full bucket", "a thick brick"],
      e: "Hollow means empty inside. Knock on each one in your head and listen for the echo."
    },
    {
      a: "chewy",
      k: "a fresh bagel",
      d: ["a thin cracker", "a crisp potato chip", "a hard peppermint"],
      e: "Chewy means your teeth work a long time and it never snaps. Three of these break right away."
    },
    {
      a: "speedy",
      k: "a cheetah",
      d: ["a slow turtle", "a snail", "a sloth"],
      e: "Speedy means fast. Race all four in your head and see who reaches the tree first."
    },
    {
      a: "sturdy",
      k: "a brick wall",
      d: ["a paper fan", "a soap bubble", "a thin twig"],
      e: "Sturdy means strong enough to lean on. Push on each one and see what stays put."
    },
    {
      a: "damp",
      k: "a towel after a bath",
      d: ["a rock in the desert", "a sock from the dryer", "a pan in a hot oven"],
      e: "Damp means a little bit wet, not soaked and not dry. Watch out for the fully dry answers."
    },
    {
      a: "shady",
      k: "under a big oak tree",
      d: ["out in an open field", "up on a hot metal roof", "beside a very bright lamp"],
      e: "Shady means the sun is blocked. Ask what is standing between you and the sun in each place."
    },
    {
      a: "stormy",
      k: "a night full of thunder",
      d: ["a calm blue morning", "a still and quiet pond", "a soft and gentle snowfall"],
      e: "Stormy means wild weather with wind and noise. Listen to each one before you choose."
    },
    {
      a: "juicy",
      k: "a ripe peach",
      d: ["a dry cracker", "a stale chip", "a hard pretzel"],
      e: "Juicy means liquid runs out when you bite. Three of these would only make crumbs."
    },
    {
      a: "fuzzy",
      k: "the skin of a peach",
      d: ["the top of a glass table", "the side of a metal key", "the face of a wet stone"],
      e: "Fuzzy means covered in tiny soft hairs. Rub each one on your cheek in your head."
    },
    {
      a: "blazing",
      k: "a campfire",
      d: ["an ice cube", "a cool breeze", "a fresh snowball"],
      e: "Blazing means burning hot and bright. Three of these would cool you down instead."
    },
    {
      a: "murky",
      k: "a muddy pond",
      d: ["a clean glass of water", "a clear blue sky", "a freshly washed window"],
      e: "Murky means cloudy so you cannot see through it. Try to look through each one."
    },
    {
      a: "cramped",
      k: "a tiny closet",
      d: ["a wide open gym", "a huge grassy field", "a big city park"],
      e: "Cramped means so small that your elbows bump. Stretch your arms in each place in your head."
    },
    {
      a: "gentle",
      k: "a soft pat on the back",
      d: ["a hard shove in the hall", "a loud slam of the door", "a fast tackle in a game"],
      e: "Gentle means light and careful, never rough. Ask which one nobody would get hurt by."
    },
    {
      a: "stale",
      k: "week old bread",
      d: ["warm fresh bread", "a ripe red berry", "a cold sweet drink"],
      e: "Stale means the food sat too long and went dry or soft. Check the age, not the taste."
    },
    {
      a: "rough",
      k: "a piece of sandpaper",
      d: ["a square of silk cloth", "a polished glass table", "a smooth river stone"],
      e: "Rough means bumpy under your fingers. Slide your hand across each one in your head."
    },
    {
      a: "valuable",
      k: "a gold ring",
      d: ["an old candy wrapper", "a torn paper bag", "a used paper napkin"],
      e: "Valuable means worth a lot of money. Ask which one you would be sad to lose."
    },
    {
      a: "dangerous",
      k: "a hot stove",
      d: ["a soft pillow", "a paper cup", "a clean wool sock"],
      e: "Dangerous means it could hurt you. Ask which one a grown up would warn you about."
    },
    {
      a: "frightening",
      k: "a dark cave full of strange sounds",
      d: ["a sunny picnic in the park with friends", "a warm bath before bedtime", "a quiet nap on the couch"],
      e: "Frightening means it makes your heart pound. Three of these would help you relax instead."
    },
    {
      a: "refreshing",
      k: "cold water on a hot day",
      d: ["a heavy coat in summer", "hot soup in the sunshine", "a wool hat at noon"],
      e: "Refreshing means it cools you and wakes you up. Match the thing to the weather."
    },
    {
      a: "clumsy",
      k: "someone who trips a lot",
      d: ["someone who runs very fast", "someone who sings very well", "someone who reads very quietly"],
      e: "Clumsy means bumping and dropping things. Look for the person whose feet get tangled."
    },
    {
      a: "patient",
      k: "someone who waits calmly",
      d: ["someone who cuts in line", "someone who yells to hurry", "someone who walks away mad"],
      e: "Patient means waiting without fussing. Watch what each person does while the line is slow."
    },
    {
      a: "generous",
      k: "someone who shares her snack",
      d: ["someone who hides her snack", "someone who takes two snacks", "someone who eats her snack alone"],
      e: "Generous means giving without being asked. Follow where the snack ends up."
    },
    {
      a: "stubborn",
      k: "someone who will not change her mind",
      d: ["someone who changes her mind every hour", "someone who agrees with everyone", "someone who forgets what she said"],
      e: "Stubborn means digging in and staying put. Ask whose mind stays exactly the same."
    },
    {
      a: "brave",
      k: "someone who tries even while scared",
      d: ["someone who runs from every noise", "someone who hides under the covers all day", "someone who never leaves the porch"],
      e: "Brave does not mean you feel no fear. It means you go ahead anyway, so look for who moves forward."
    }
  ];
  const VP_REALWHEN = [
    {
      a: "nervous",
      k: "right before you go on stage",
      d: ["right after you fall asleep", "while you eat a quiet snack", "when you are tying your shoes"],
      e: "Nervous is the jumpy feeling before something big. Look for the moment that comes just before a test of courage."
    },
    {
      a: "proud",
      k: "after you finish a hard puzzle alone",
      d: ["after you drop your whole lunch tray on the floor", "while you wait in a long line", "when you stare at a blank wall"],
      e: "Proud comes after you work hard and it goes well. Look for the moment that has hard work in it."
    },
    {
      a: "curious",
      k: "when you hear a strange noise upstairs",
      d: ["when you already know all of the answers", "when you finish the last of your milk", "when you close your eyes to sleep"],
      e: "Curious is the pull to find out. It needs a mystery, so cross out the moments that have no question in them."
    },
    {
      a: "grateful",
      k: "when a friend helps you carry a heavy box",
      d: ["when you lose your favorite hat in the wind", "when you stub your toe on the step", "when nothing at all happens to you"],
      e: "Grateful is the warm feeling after somebody helps. Look for the moment with a helper in it."
    },
    {
      a: "disappointed",
      k: "when the trip you waited for is called off",
      d: ["when you win the prize you wanted most of all", "when you get a surprise gift", "when you get to sleep in late"],
      e: "Disappointed means you hoped and it did not happen. Look for the moment where a hope falls through."
    },
    {
      a: "relieved",
      k: "when you finally find the lost puppy",
      d: ["when the puppy first runs away down the street", "when you drop your lunch tray", "when you cannot find your shoe"],
      e: "Relieved is the big breath out after the worry ends. Look for the moment the trouble is over."
    },
    {
      a: "embarrassed",
      k: "when you sing the wrong words in front of the class",
      d: ["when you sing alone in the shower with the door shut", "when you finish all of your homework", "when you find a shiny coin and nobody else sees it"],
      e: "Embarrassed needs other people watching. If nobody sees, that answer is out."
    },
    {
      a: "lonely",
      k: "when nobody is home and the house is silent",
      d: ["when your whole family is playing a game together", "when the class is out at recess", "when you are at a big party"],
      e: "Lonely means you want company and there is none. Count the people in each moment."
    },
    {
      a: "jealous",
      k: "when a friend gets the toy you wanted",
      d: ["when you get the toy you wanted", "when nobody in the whole class gets a toy", "when you give your toy away"],
      e: "Jealous means someone else has the thing you wanted. Ask who is holding the toy at the end."
    },
    {
      a: "exhausted",
      k: "after running around all day long",
      d: ["after a long afternoon nap", "after breakfast in a warm bed", "after sitting still for a minute or two"],
      e: "Exhausted is way past tired. Look for the moment with the most work in it."
    },
    {
      a: "confused",
      k: "when the directions do not make sense",
      d: ["when the answer is easy and you see it right away", "when you already know the steps", "when you finish before everyone"],
      e: "Confused means the picture in your head will not come together. Look for the moment nothing is clear."
    },
    {
      a: "eager",
      k: "the morning of a trip you waited weeks for",
      d: ["the middle of a boring chore", "the moment you fall asleep", "a long slow day with nothing at all planned for it"],
      e: "Eager means you can hardly wait. Look for the moment with something exciting coming."
    },
    {
      a: "furious",
      k: "when someone breaks your model on purpose",
      d: ["when someone hands you a gift", "when someone says hello to you", "when someone helps you build it back up again"],
      e: "Furious is way past a little annoyed. Look for the moment that is unfair on purpose."
    },
    {
      a: "calm",
      k: "when you sit still and breathe slowly",
      d: ["when you race down a steep hill", "when a loud alarm starts ringing", "when you jump up and down on a squeaky bed"],
      e: "Calm means your body is quiet and your heart is slow. Feel your heartbeat in each moment."
    },
    {
      a: "surprised",
      k: "when a friend jumps out and shouts hello",
      d: ["when you plan out every single step", "when you know exactly what comes next every time", "when you read the same page again"],
      e: "Surprised needs something you did not expect. If you saw it coming, it is not the answer."
    }
  ];
  function genRealLife(L) {
    const t = L === 1 ? pick([1, 3]) : pick([1, 2, 3, 4]);
    if (t === 1 || t === 2) {
      const it2 = pick(VP_REALTHING);
      if (t === 1) return q(
        "Which one is ".concat(it2.a.toUpperCase(), "?"),
        "",
        choicesFrom(it2.k, it2.d),
        it2.e,
        "Which one is ".concat(it2.a, "? Look at the four choices and tap the one that is really ").concat(it2.a, ".")
      );
      return q(
        "Which one would you call ".concat(it2.a.toUpperCase(), "?"),
        "",
        choicesFrom(it2.k, it2.d),
        it2.e,
        "Which one would you call ".concat(it2.a, "? Look at the four choices and tap your answer.")
      );
    }
    const it = pick(VP_REALWHEN);
    if (t === 3) return q(
      "When would you feel ".concat(it.a.toUpperCase(), "?"),
      "",
      choicesFrom(it.k, it.d),
      it.e,
      "When would you feel ".concat(it.a, "? Look at the four choices and tap the one that fits.")
    );
    return q(
      "Which one would make someone feel ".concat(it.a.toUpperCase(), "?"),
      "",
      choicesFrom(it.k, it.d),
      it.e,
      "Which one would make someone feel ".concat(it.a, "? Look at the four choices and tap your answer.")
    );
  }
  const VP_CTX = [
    {
      w: "drenched",
      s: "We forgot our umbrellas, and by the time we reached the porch our clothes were drenched and dripping.",
      k: "very wet",
      d: ["very warm", "very clean", "very heavy"],
      c: "dripping"
    },
    {
      w: "frantic",
      s: "When the puppy slipped out the gate, Mia made a frantic search up and down the street.",
      k: "in a wild hurry",
      d: ["slow and calm", "quiet and careful", "happy and easy"],
      c: "slipped out the gate"
    },
    {
      w: "weary",
      s: "After picking apples from sunrise until dark, Grandpa sank into his chair, too weary to lift his cup.",
      k: "very tired",
      d: ["very hungry", "very angry", "very proud"],
      c: "from sunrise until dark"
    },
    {
      w: "delighted",
      s: "When Omar opened the box and saw the puppy, he was so delighted that he laughed and hugged his mom.",
      k: "very happy",
      d: ["very worried", "very tired", "very bored"],
      c: "laughed and hugged his mom"
    },
    {
      w: "enormous",
      s: "The pumpkin was so enormous that four kids together could not lift it into the wagon.",
      k: "very big",
      d: ["very sweet", "very old", "very light"],
      c: "four kids together could not lift it"
    },
    {
      w: "cautious",
      s: "The ice made a cracking sound, so Nina took slow, cautious steps and tested each one before she moved.",
      k: "careful about danger",
      d: ["bold and in a big hurry", "loud and silly", "sad and slow"],
      c: "tested each one before she moved"
    },
    {
      w: "stroll",
      s: "There was no hurry at all, so we took a long stroll through the park and stopped to watch the ducks.",
      k: "a slow walk",
      d: ["a fast race", "a short nap", "a loud shout"],
      c: "no hurry at all"
    },
    {
      w: "drowsy",
      s: "The warm car and the quiet music made Leo feel drowsy, and his eyes kept closing.",
      k: "sleepy",
      d: ["excited", "hungry", "angry"],
      c: "his eyes kept closing"
    },
    {
      w: "sturdy",
      s: "The old bridge turned out to be sturdy, and the whole class walked across without one board bending.",
      k: "strong",
      d: ["pretty", "tall", "brand new"],
      c: "without one board bending"
    },
    {
      w: "clutter",
      s: "Papers, socks, and toys covered the floor until you could not see the rug under all the clutter.",
      k: "a big mess",
      d: ["a soft rug", "a neat pile", "an empty room"],
      c: "covered the floor"
    },
    {
      w: "peculiar",
      s: "The soup had a peculiar smell, not like anything we had ever cooked in that kitchen before.",
      k: "strange",
      d: ["sweet", "tasty and sweet", "warm"],
      c: "not like anything we had ever cooked"
    },
    {
      w: "drought",
      s: "No rain fell for months, and the drought turned the green field brown and cracked.",
      k: "a long time with no rain",
      d: ["a heavy storm", "a cold winter", "a windy afternoon in the fall"],
      c: "No rain fell for months"
    },
    {
      w: "shivered",
      s: "The wind cut right through her thin coat, and Ana shivered all the way home.",
      k: "shook from the cold",
      d: ["ran very fast", "sang out loud", "fell down hard on the ice"],
      c: "The wind cut right through her thin coat"
    },
    {
      w: "grumbled",
      s: "When Dad said it was time to turn off the game, Sam grumbled under his breath and shuffled away.",
      k: "complained quietly",
      d: ["cheered loudly", "laughed out happily", "sang sweetly"],
      c: "under his breath"
    },
    {
      w: "sprinted",
      s: "The bus was already pulling away, so Ravi sprinted down the block with his backpack bouncing.",
      k: "ran very fast",
      d: ["walked very slowly", "sat down quietly", "looked around calmly"],
      c: "The bus was already pulling away"
    },
    {
      w: "faint",
      s: "The song was so faint that we stopped talking and leaned toward the radio to hear it.",
      k: "hard to hear",
      d: ["much too loud", "very fast", "very sad"],
      c: "leaned toward the radio to hear it"
    },
    {
      w: "eager",
      s: "Mira had her shoes on a whole hour early, eager for the trip to the lake.",
      k: "excited and ready",
      d: ["scared and very slow", "tired and sad", "bored and still"],
      c: "shoes on a whole hour early"
    },
    {
      w: "scarce",
      s: "After the long winter, food was scarce, and the birds searched all day for a few seeds.",
      k: "hard to find",
      d: ["easy to find", "very tasty", "very heavy"],
      c: "searched all day for a few seeds"
    },
    {
      w: "ancient",
      s: "The stone steps were ancient, worn smooth by feet that walked there hundreds of years ago.",
      k: "very old",
      d: ["very new", "very tall", "very clean"],
      c: "hundreds of years ago"
    },
    {
      w: "bellowed",
      s: "The coach bellowed across the field so that every player heard him over the wind.",
      k: "shouted loudly",
      d: ["whispered softly", "walked quickly", "waited quietly"],
      c: "heard him over the wind"
    },
    {
      w: "fragile",
      s: "Grandma wrapped each cup in paper because the old dishes were fragile and cracked easily.",
      k: "easy to break",
      d: ["heavy to lift", "hard to clean", "simple to stack"],
      c: "cracked easily"
    },
    {
      w: "mend",
      s: "The kite had a long rip, so Papa got out a needle and thread to mend it.",
      k: "to fix",
      d: ["to fly", "to fold", "to buy"],
      c: "a needle and thread"
    },
    {
      w: "gather",
      s: "Ms. Reyes clapped twice, and the students left their seats to gather in one circle on the rug.",
      k: "to come together",
      d: ["to spread far apart", "to run outside", "to fall asleep"],
      c: "in one circle"
    },
    {
      w: "depart",
      s: "The train will depart at nine, so we must be on board before the doors close.",
      k: "to leave",
      d: ["to arrive", "to stop", "to wait"],
      c: "on board before the doors close"
    },
    {
      w: "observe",
      s: "The scientist sat very still to observe the ants and wrote down everything they did.",
      k: "to watch closely",
      d: ["to chase far away", "to feed a snack", "to build a home"],
      c: "wrote down everything they did"
    },
    {
      w: "construct",
      s: "The team used blocks and tape to construct a tower taller than the teacher.",
      k: "to build",
      d: ["to knock down", "to paint over", "to carry away"],
      c: "used blocks and tape"
    },
    {
      w: "rescue",
      s: "Firefighters climbed the tall ladder to rescue the cat that was stuck in the tree.",
      k: "to save from danger",
      d: ["to scare away for good", "to feed a treat", "to take a picture"],
      c: "stuck in the tree"
    },
    {
      w: "protect",
      s: "The mother goose spread her wings to protect her babies from the loud dog.",
      k: "to keep safe",
      d: ["to chase off", "to wake up", "to teach how"],
      c: "from the loud dog"
    },
    {
      w: "tremble",
      s: "The floor began to tremble as the heavy truck rumbled past our window.",
      k: "to shake a little",
      d: ["to shine brightly", "to smell sweetly", "to fall apart"],
      c: "the heavy truck rumbled past"
    },
    {
      w: "glisten",
      s: "After the rain stopped, the wet leaves began to glisten in the bright morning sun.",
      k: "to shine",
      d: ["to smell", "to fall", "to grow"],
      c: "in the bright morning sun"
    },
    {
      w: "murmur",
      s: "Our voices fell to a murmur so that the baby in the next room would not wake up.",
      k: "to talk very softly",
      d: ["to shout out very loud", "to run in circles", "to clap for fun"],
      c: "the baby in the next room would not wake up"
    },
    {
      w: "dash",
      s: "The rain started all at once, so we made a quick dash from the car to the front door.",
      k: "a fast run",
      d: ["a slow walk", "a long nap", "a big meal"],
      c: "The rain started all at once"
    },
    {
      w: "scorching",
      s: "The sidewalk was scorching, and we hopped from foot to foot until we reached the grass.",
      k: "burning hot",
      d: ["freezing cold", "soft and wet", "smooth and clean"],
      c: "hopped from foot to foot"
    },
    {
      w: "blizzard",
      s: "The blizzard piled snow against the door until we could not push it open.",
      k: "a heavy snowstorm",
      d: ["a warm rainstorm", "a dry dusty wind", "a bright sunny day"],
      c: "piled snow against the door"
    },
    {
      w: "harvest",
      s: "In the fall the farmer will harvest the corn and fill the whole barn with it.",
      k: "to gather crops",
      d: ["to plant seeds", "to water plants", "to paint a barn"],
      c: "fill the whole barn with it"
    },
    {
      w: "nibble",
      s: "The rabbit never gulps its lettuce. It takes one small nibble and then another.",
      k: "a tiny bite",
      d: ["a huge bite", "a long drink", "a quick nap"],
      c: "never gulps its lettuce"
    },
    {
      w: "stern",
      s: "The principal gave us a stern look, and every single person stopped talking at once.",
      k: "strict and serious",
      d: ["silly and very playful", "kind and gentle", "sleepy and slow"],
      c: "every single person stopped talking at once"
    },
    {
      w: "drift",
      s: "The little boat had no motor, so it began to drift wherever the river carried it.",
      k: "to float slowly along",
      d: ["to sink straight down", "to speed straight ahead", "to stop and stay still"],
      c: "The little boat had no motor"
    },
    {
      w: "blend",
      s: "Stir the flour and the butter until they blend into one smooth dough.",
      k: "to mix together",
      d: ["to break apart", "to freeze solid", "to burn black"],
      c: "into one smooth dough"
    },
    {
      w: "inspect",
      s: "The mechanic will inspect every tire, looking closely for cracks and holes.",
      k: "to look at closely",
      d: ["to throw away fast", "to paint a new color", "to sell for money"],
      c: "looking closely for cracks"
    },
    {
      w: "plenty",
      s: "We picked so many berries that there was plenty for pies, for jam, and for snacks.",
      k: "more than enough",
      d: ["not quite enough", "none at all", "only one"],
      c: "so many berries"
    },
    {
      w: "rarely",
      s: "It rarely snows in our town, so everyone runs outside when even a few flakes fall.",
      k: "almost never",
      d: ["almost always", "every single day", "twice each hour"],
      c: "everyone runs outside when even a few flakes fall"
    },
    {
      w: "constant",
      s: "The constant drip from the faucet kept me awake because it never once stopped.",
      k: "happening all the time",
      d: ["happening one time", "stopping right away", "starting again next week"],
      c: "it never once stopped"
    },
    {
      w: "brief",
      s: "The storm was brief, and the sun was back out before we finished our sandwiches.",
      k: "short",
      d: ["very long", "loud", "cold"],
      c: "before we finished our sandwiches"
    },
    {
      w: "ripe",
      s: "Wait until the peach turns soft and sweet, because a ripe one tastes best.",
      k: "ready to eat",
      d: ["not grown yet", "already rotten", "still frozen"],
      c: "soft and sweet"
    },
    {
      w: "shallow",
      s: "The water at this end of the pool is shallow, so it only comes up to your knees.",
      k: "not deep",
      d: ["very deep", "very cold", "very salty"],
      c: "only comes up to your knees"
    },
    {
      w: "vast",
      s: "From the plane the desert looked vast, stretching farther than we could see in any direction.",
      k: "huge and wide",
      d: ["tiny and narrow", "wet and green", "cold and dark"],
      c: "farther than we could see"
    },
    {
      w: "cling",
      s: "The baby monkey will cling to its mother and will not let go while she climbs.",
      k: "to hold on tight",
      d: ["to let go right away", "to run away", "to fall asleep"],
      c: "will not let go"
    },
    {
      w: "crumble",
      s: "The old cookie was so dry that it began to crumble into little pieces in my hand.",
      k: "to break into bits",
      d: ["to melt into liquid", "to grow much larger", "to freeze very hard"],
      c: "into little pieces"
    },
    {
      w: "tangle",
      s: "The kite strings began to tangle until we could not tell which string was ours.",
      k: "to twist together",
      d: ["to lay out straight", "to cut into pieces", "to fly far away"],
      c: "could not tell which string was ours"
    },
    {
      w: "soothe",
      s: "Dad rubbed her back to soothe her, and after a while the crying stopped.",
      k: "to calm someone",
      d: ["to wake someone", "to scare someone", "to race someone"],
      c: "the crying stopped"
    },
    {
      w: "vanish",
      s: "The magician waved his hat, and the coin seemed to vanish so that nobody could see it anywhere.",
      k: "to disappear",
      d: ["to grow bigger", "to make noise", "to fall over"],
      c: "nobody could see it anywhere"
    }
  ];
  const VP_MULTI = [
    {
      w: "ring",
      s1: "The phone began to ring while we were eating dinner.",
      m1: "to make a bell sound",
      c1: "phone",
      s2: "She wore a shiny gold ring on her finger.",
      m2: "a band you wear on a finger",
      c2: "finger",
      d: ["a warm soup you eat with a spoon", "a heavy rain"]
    },
    {
      w: "bat",
      s1: "He swung the bat and hit the baseball over the fence.",
      m1: "a stick for hitting a ball",
      c1: "baseball",
      s2: "A bat flew out of the dark cave at sunset.",
      m2: "a flying animal",
      c2: "cave",
      d: ["a small boat with two paddles", "a warm hat"]
    },
    {
      w: "bark",
      s1: "Our dog will bark whenever the mail carrier walks by.",
      m1: "the sound a dog makes",
      c1: "dog",
      s2: "The rough bark on the old oak scratched my hand.",
      m2: "the hard skin of a tree",
      c2: "oak",
      d: ["a shoe with laces you must tie", "a bowl of soup"]
    },
    {
      w: "light",
      s1: "The box was so light that I lifted it with one finger.",
      m1: "not heavy",
      c1: "lifted",
      s2: "She turned on the lamp so there was light to read by.",
      m2: "brightness you can see",
      c2: "lamp",
      d: ["a noise that hurts your ears", "a cold drink"]
    },
    {
      w: "park",
      s1: "We ran to the park to use the swings and the slide.",
      m1: "a green place to play",
      c1: "swings",
      s2: "Dad will park the car near the store and walk back.",
      m2: "to leave a car in a spot",
      c2: "car",
      d: ["to cook a meal on the stove", "to write a letter"]
    },
    {
      w: "wave",
      s1: "A big wave rolled up the beach and soaked our towels.",
      m1: "water that rolls onto shore",
      c1: "beach",
      s2: "She began to wave her hand as the bus pulled away.",
      m2: "to move your hand hello",
      c2: "hand",
      d: ["to dig a hole in the yard", "a bread you bake in the oven"]
    },
    {
      w: "trunk",
      s1: "The trunk of the old oak was too wide to hug.",
      m1: "the thick stem of a tree",
      c1: "oak",
      s2: "The elephant used its trunk to spray water on its back.",
      m2: "the long nose of an elephant",
      c2: "elephant",
      d: ["a soft pillow for resting on", "a loud song"]
    },
    {
      w: "spring",
      s1: "After the long winter, spring brings green leaves and warm rain.",
      m1: "the season after winter",
      c1: "winter",
      s2: "The spring inside the old chair bounced me back up.",
      m2: "a coiled metal that bounces",
      c2: "bounced",
      d: ["a small bird that sings at dawn", "a heavy rock"]
    },
    {
      w: "fair",
      s1: "We rode the rides and ate popcorn at the county fair.",
      m1: "a place with rides and games",
      c1: "rides",
      s2: "Cutting the last slice into two equal pieces is fair.",
      m2: "treating everyone the same",
      c2: "equal",
      d: ["a tool you keep in a toolbox", "a heavy coat"]
    },
    {
      w: "match",
      s1: "The two teams played a long soccer match on Saturday.",
      m1: "a game between two sides",
      c1: "teams",
      s2: "He struck a match to start the campfire.",
      m2: "a small stick that makes fire",
      c2: "campfire",
      d: ["a fruit that grows on a tree", "a soft blanket for a cold night"]
    },
    {
      w: "pitcher",
      s1: "She filled the pitcher with lemonade and poured us each a cup.",
      m1: "a jug you pour from",
      c1: "poured",
      s2: "The pitcher threw the ball straight to the catcher.",
      m2: "the player who throws",
      c2: "catcher",
      d: ["a tall tree that grows in a forest", "a warm hat"]
    },
    {
      w: "pound",
      s1: "He began to pound on the door with his fist.",
      m1: "to hit again and again",
      c1: "fist",
      s2: "This bag of apples weighs one pound on the scale.",
      m2: "a way to measure weight",
      c2: "scale",
      d: ["to sing a slow and quiet song", "a kind of bird"]
    },
    {
      w: "roll",
      s1: "We watched the ball roll all the way down the hill.",
      m1: "to turn over and over",
      c1: "hill",
      s2: "She spread butter on a warm dinner roll.",
      m2: "a small round bread",
      c2: "butter",
      d: ["a very loud shout down the hall", "a cold wind"]
    },
    {
      w: "seal",
      s1: "A seal swam past the boat and barked at us.",
      m1: "an ocean animal",
      c1: "swam",
      s2: "Use tape to seal the box so nothing falls out.",
      m2: "to close something tightly",
      c2: "tape",
      d: ["a tall tree that grows in a forest", "a bright color"]
    },
    {
      w: "star",
      s1: "One bright star came out first in the night sky.",
      m1: "a light in the night sky",
      c1: "night sky",
      s2: "She was the star of the show and had the most lines.",
      m2: "the main actor in a show",
      c2: "lines",
      d: ["a warm soup you eat with a spoon", "a heavy tool"]
    },
    {
      w: "watch",
      s1: "We sat down to watch the birds at the feeder.",
      m1: "to look at something",
      c1: "birds",
      s2: "He checked the watch on his wrist to see the time.",
      m2: "a small clock you wear",
      c2: "wrist",
      d: ["to bake a cake in a hot oven", "a kind of fish"]
    },
    {
      w: "well",
      s1: "They lowered a bucket into the well to bring up water.",
      m1: "a deep hole for water",
      c1: "bucket",
      s2: "She played the song so well that everyone clapped.",
      m2: "in a very good way",
      c2: "clapped",
      d: ["a hat with a wide floppy brim", "a small insect"]
    },
    {
      w: "band",
      s1: "The band played music while the whole town marched.",
      m1: "a group that plays music",
      c1: "music",
      s2: "She used a band to hold her hair back.",
      m2: "a thin strip that holds",
      c2: "hair",
      d: ["a warm soup you eat with a spoon", "a tall tree"]
    },
    {
      w: "bill",
      s1: "Mom had to pay the bill after our dinner.",
      m1: "a paper saying what you owe",
      c1: "pay",
      s2: "The duck used its flat bill to scoop up water.",
      m2: "the hard beak of a bird",
      c2: "duck",
      d: ["a chair with a very tall back", "a warm coat"]
    },
    {
      w: "block",
      s1: "He set one wooden block on top to finish the tower.",
      m1: "a small cube for building",
      c1: "tower",
      s2: "Please do not block the doorway so people can get past.",
      m2: "to get in the way",
      c2: "doorway",
      d: ["to sing as loudly as you can", "a kind of fruit"]
    },
    {
      w: "cast",
      s1: "The doctor put a cast on her broken arm.",
      m1: "a hard cover for a break",
      c1: "doctor",
      s2: "He stood on the dock and began to cast his fishing line.",
      m2: "to throw out a line",
      c2: "fishing line",
      d: ["a bread you bake in the oven", "a soft pillow"]
    },
    {
      w: "check",
      s1: "Please check your bag to be sure your book is inside.",
      m1: "to look and make sure",
      c1: "bag",
      s2: "She paid for the desk with a check instead of cash.",
      m2: "a paper used like money",
      c2: "cash",
      d: ["to run as fast as you can", "a kind of tree"]
    },
    {
      w: "date",
      s1: "Circle the date on the calendar so we remember the party.",
      m1: "a day of the month",
      c1: "calendar",
      s2: "She ate a chewy date and a small handful of nuts.",
      m2: "a sweet dried fruit",
      c2: "nuts",
      d: ["a noise that hurts your ears", "a kind of boat"]
    },
    {
      w: "draw",
      s1: "He used crayons to draw a picture of his dog.",
      m1: "to make a picture",
      c1: "crayons",
      s2: "They draw water from the well with a rope and bucket.",
      m2: "to pull something out",
      c2: "rope and bucket",
      d: ["to sing a song from start to end", "a kind of shoe"]
    },
    {
      w: "fly",
      s1: "Baby birds learn to fly once their wings grow strong.",
      m1: "to move through the air",
      c1: "wings",
      s2: "A fly buzzed around the picnic and landed on the bread.",
      m2: "a small buzzing insect",
      c2: "buzzed",
      d: ["a rock you find in a creek bed", "to wash the dishes"]
    },
    {
      w: "note",
      s1: "She wrote a note and left it on the kitchen table.",
      m1: "a short written message",
      c1: "wrote",
      s2: "He played one high note on the piano.",
      m2: "one sound in music",
      c2: "piano",
      d: ["a shoe with laces you must tie", "a large truck"]
    },
    {
      w: "pen",
      s1: "The pen ran out of ink in the middle of my sentence.",
      m1: "a tool for writing",
      c1: "ink",
      s2: "The pigs slept in the pen behind the barn.",
      m2: "a fenced yard for animals",
      c2: "pigs",
      d: ["a fruit that grows on a tree", "a loud drum"]
    },
    {
      w: "right",
      s1: "Every answer on her paper was right, so she got a perfect score.",
      m1: "not wrong",
      c1: "perfect score",
      s2: "Turn right at the corner, not left.",
      m2: "the side across from left",
      c2: "left",
      d: ["a warm soup you eat with a spoon", "very heavy"]
    },
    {
      w: "second",
      s1: "Wait one second while the clock finishes ticking.",
      m1: "a tiny piece of time",
      c1: "clock",
      s2: "She finished second, running right behind the winner.",
      m2: "coming after the first",
      c2: "behind the winner",
      d: ["a small bird that sings at dawn", "a warm coat"]
    },
    {
      w: "tie",
      s1: "He learned to tie his shoes with a double knot.",
      m1: "to fasten with a knot",
      c1: "knot",
      s2: "The game ended in a tie because both teams had six points.",
      m2: "a finish that is even",
      c2: "both teams had six",
      d: ["a fruit that grows on a tree", "a loud horn"]
    }
  ];
  function genContextDeep(L) {
    const t = L === 1 ? pick([2, 2, 3]) : pick([1, 1, 2, 3]);
    if (t === 1) {
      const it2 = pick(VP_CTX);
      return q(
        '<span class="passage">'.concat(it2.s, '</span>What does the word "').concat(it2.w, '" mean here?'),
        "",
        choicesFrom(it2.k, it2.d),
        'Do not guess from the sound of the word. Go back and find the clue: "'.concat(it2.c, '." That is the part of the sentence that gives the meaning away.'),
        "Listen to this sentence. ".concat(it2.s, " What does the word ").concat(it2.w, " mean in that sentence? Look at the four choices and tap one.")
      );
    }
    const it = pick(VP_MULTI);
    const one = rint(0, 1) === 0;
    const sent = one ? it.s1 : it.s2, key = one ? it.m1 : it.m2, other = one ? it.m2 : it.m1, clue = one ? it.c1 : it.c2;
    if (t === 2) {
      return q(
        '<span class="passage">'.concat(sent, '</span>What does the word "').concat(it.w, '" mean in this sentence?'),
        "",
        choicesFrom(key, [other].concat(it.d)),
        'The word "'.concat(it.w, '" has more than one meaning, so the sentence has to decide for you. The word "').concat(clue, '" tells you which meaning of "').concat(it.w, '" is used here.'),
        "Listen. ".concat(sent, " The word ").concat(it.w, " can mean more than one thing. What does it mean in that sentence? Look at the four choices and tap one.")
      );
    }
    return q(
      '<span class="passage">'.concat(sent, '</span>The word "').concat(it.w, '" has more than one meaning. Which meaning fits HERE?'),
      "",
      choicesFrom(key, [other].concat(it.d)),
      'Cover the word and read the rest of the sentence first. The word "'.concat(clue, '" is the clue that picks the meaning of "').concat(it.w, '" for you.'),
      "Listen. ".concat(sent, " The word ").concat(it.w, " has more than one meaning. Which meaning fits in that sentence? Look at the four choices and tap one.")
    );
  }
  const VP_ANALOGY = [
    { a: "hot", b: "cold", c: "up", k: "down", d: ["over", "tall", "ahead"], r: "they are opposites" },
    { a: "big", b: "small", c: "tall", k: "short", d: ["wide", "round", "heavy"], r: "they are opposites" },
    { a: "day", b: "night", c: "wet", k: "dry", d: ["damp", "cold", "warm"], r: "they are opposites" },
    { a: "open", b: "closed", c: "full", k: "empty", d: ["heavy", "round", "wide"], r: "they are opposites" },
    { a: "fast", b: "slow", c: "loud", k: "quiet", d: ["noisy", "tall", "bright"], r: "they are opposites" },
    { a: "happy", b: "sad", c: "brave", k: "scared", d: ["strong", "kind", "quick"], r: "they are opposites" },
    { a: "in", b: "out", c: "over", k: "under", d: ["above", "beside", "around"], r: "they are opposites" },
    { a: "push", b: "pull", c: "give", k: "take", d: ["hold", "drop", "send"], r: "they are opposites" },
    { a: "start", b: "finish", c: "first", k: "last", d: ["next", "best", "early"], r: "they are opposites" },
    { a: "clean", b: "dirty", c: "new", k: "old", d: ["shiny", "tidy", "fresh"], r: "they are opposites" },
    { a: "finger", b: "hand", c: "toe", k: "foot", d: ["leg", "arm", "head"], r: "the first one is a part of the second one" },
    { a: "petal", b: "flower", c: "leaf", k: "tree", d: ["root", "seed", "stone"], r: "the first one is a part of the second one" },
    { a: "wheel", b: "car", c: "sail", k: "sailboat", d: ["wagon", "ladder", "tent"], r: "the first one is a part of the second one" },
    { a: "page", b: "book", c: "brick", k: "wall", d: ["door", "roof", "window"], r: "the first one is a part of the second one" },
    { a: "fin", b: "fish", c: "wing", k: "bird", d: ["nest", "worm", "pond"], r: "the first one is a part of the second one" },
    { a: "crust", b: "pizza", c: "peel", k: "banana", d: ["apple", "juice", "bowl"], r: "the first one is a part of the second one" },
    { a: "branch", b: "tree", c: "drawer", k: "dresser", d: ["kitchen", "pillow", "carpet"], r: "the first one is a part of the second one" },
    { a: "hoof", b: "horse", c: "paw", k: "cat", d: ["barn", "fence", "bowl"], r: "the first one is a part of the second one" },
    { a: "puppy", b: "dog", c: "kitten", k: "cat", d: ["bird", "mouse", "cow"], r: "the first one is the baby of the second one" },
    { a: "calf", b: "cow", c: "lamb", k: "sheep", d: ["goat", "horse", "pig"], r: "the first one is the baby of the second one" },
    { a: "chick", b: "hen", c: "duckling", k: "duck", d: ["goose", "swan", "robin"], r: "the first one is the baby of the second one" },
    { a: "cub", b: "bear", c: "foal", k: "horse", d: ["deer", "wolf", "goat"], r: "the first one is the baby of the second one" },
    { a: "tadpole", b: "frog", c: "caterpillar", k: "butterfly", d: ["beetle", "spider", "earthworm"], r: "the first one grows up into the second one" },
    { a: "joey", b: "kangaroo", c: "cub", k: "lion", d: ["zebra", "camel", "rabbit"], r: "the first one is the baby of the second one" },
    { a: "fawn", b: "deer", c: "piglet", k: "pig", d: ["cow", "sheep", "goat"], r: "the first one is the baby of the second one" },
    { a: "egg", b: "bird", c: "seed", k: "plant", d: ["soil", "water", "leaf"], r: "the first one grows into the second one" },
    { a: "rose", b: "flower", c: "oak", k: "tree", d: ["bush", "leaf", "seed"], r: "the first one is one kind of the second one" },
    { a: "robin", b: "bird", c: "trout", k: "fish", d: ["frog", "crab", "snake"], r: "the first one is one kind of the second one" },
    { a: "red", b: "color", c: "circle", k: "shape", d: ["number", "letter", "sound"], r: "the first one is one kind of the second one" },
    { a: "carrot", b: "vegetable", c: "apple", k: "fruit", d: ["grain", "drink", "snack"], r: "the first one is one kind of the second one" },
    { a: "hammer", b: "tool", c: "violin", k: "instrument", d: ["toy", "song", "singer"], r: "the first one is one kind of the second one" },
    { a: "shirt", b: "clothes", c: "sandal", k: "shoe", d: ["sock", "glove", "hat"], r: "the first one is one kind of the second one" },
    { a: "Monday", b: "day", c: "June", k: "month", d: ["week", "season", "hour"], r: "the first one is one kind of the second one" },
    { a: "couch", b: "furniture", c: "spoon", k: "utensil", d: ["dish", "napkin", "glass"], r: "the first one is one kind of the second one" },
    { a: "pencil", b: "write", c: "scissors", k: "cut", d: ["fold", "paint", "glue"], r: "the second word is the job of the first one" },
    { a: "broom", b: "sweep", c: "shovel", k: "dig", d: ["pour", "sew", "bake"], r: "the second word is the job of the first one" },
    { a: "eyes", b: "see", c: "ears", k: "hear", d: ["smell", "taste", "touch"], r: "the second word is the job of the first one" },
    { a: "knife", b: "cut", c: "whisk", k: "mix", d: ["boil", "freeze", "wash"], r: "the second word is the job of the first one" },
    { a: "boat", b: "sail", c: "plane", k: "fly", d: ["dig", "swim", "climb"], r: "the second word is what the first one does" },
    { a: "bed", b: "sleep", c: "chair", k: "sit", d: ["run", "cook", "read"], r: "the second word is what you do on the first one" },
    { a: "soap", b: "wash", c: "towel", k: "dry", d: ["cut", "bake", "sweep"], r: "the second word is the job of the first one" },
    { a: "warm", b: "hot", c: "cool", k: "cold", d: ["wet", "damp", "windy"], r: "the second word is a stronger form of the first one" },
    { a: "big", b: "huge", c: "small", k: "tiny", d: ["wide", "round", "short"], r: "the second word is a stronger form of the first one" },
    { a: "look", b: "stare", c: "talk", k: "shout", d: ["listen", "walk", "sleep"], r: "the second word is a stronger form of the first one" },
    { a: "damp", b: "soaked", c: "chilly", k: "freezing", d: ["cloudy", "sunny", "windy"], r: "the second word is a stronger form of the first one" },
    { a: "like", b: "love", c: "dislike", k: "hate", d: ["want", "need", "share"], r: "the second word is a stronger form of the first one" },
    { a: "jog", b: "sprint", c: "sip", k: "gulp", d: ["chew", "taste", "pour"], r: "the second word is a stronger form of the first one" }
  ];
  function genAnalogy(L) {
    const it = pick(VP_ANALOGY);
    const strat = "First find the rule in the first pair: ".concat(it.a, " and ").concat(it.b, " go together because ").concat(it.r, ". Now use that same rule on ").concat(it.c, ".");
    if (L === 2 || rint(0, 1) === 0) {
      return q(
        "".concat(cap(it.a), " is to ").concat(it.b, " as ").concat(it.c, " is to ___."),
        "",
        choicesFrom(it.k, it.d),
        strat,
        "".concat(cap(it.a), " is to ").concat(it.b, " as ").concat(it.c, " is to what? Look at the four words and tap the one that finishes it.")
      );
    }
    return q(
      'Finish the pattern:<br><span class="passage">'.concat(it.a, " goes with ").concat(it.b, ", so ").concat(it.c, " goes with ___.</span>"),
      "",
      choicesFrom(it.k, it.d),
      strat,
      "Finish the pattern. ".concat(cap(it.a), " goes with ").concat(it.b, ", so ").concat(it.c, " goes with what? Look at the four words and tap one.")
    );
  }
  const VP_IDIOM = [
    {
      i: "under the weather",
      s: "Grandpa said he felt under the weather, so he stayed in bed all day and drank warm tea.",
      k: "a little sick",
      d: ["standing out in the rain", "ready to run a race", "angry at someone"],
      c: "stayed in bed all day"
    },
    {
      i: "a piece of cake",
      s: "Nina had practiced the song a hundred times, so the recital was a piece of cake.",
      k: "very easy",
      d: ["a sweet dessert", "very scary", "very slow"],
      c: "practiced the song a hundred times"
    },
    {
      i: "hit the books",
      s: "The test was on Friday, so Malik put away his game and hit the books all evening.",
      k: "studied hard",
      d: ["threw books on the floor", "went to sleep early", "played outside"],
      c: "put away his game"
    },
    {
      i: "break the ice",
      s: "Nobody was talking on the first day, so Ms. Vega told a silly joke to break the ice.",
      k: "help people start talking",
      d: ["crack the ice on a frozen pond", "make everyone leave", "turn the heat up"],
      c: "Nobody was talking on the first day"
    },
    {
      i: "raining cats and dogs",
      s: "We could not even see the street because it was raining cats and dogs all afternoon.",
      k: "raining very hard",
      d: ["pets falling from the sky", "barely sprinkling", "snowing lightly"],
      c: "could not even see the street"
    },
    {
      i: "cold feet",
      s: "Jonah wanted to try out for the play, but he got cold feet and never signed the list.",
      k: "too nervous to do it",
      d: ["feet without warm socks", "feet that hurt from running", "excited to begin right away"],
      c: "never signed the list"
    },
    {
      i: "in hot water",
      s: "Ellie broke the window with her ball and knew she was in hot water with her parents.",
      k: "in trouble",
      d: ["in a warm bath", "feeling very proud", "ready for a snack"],
      c: "broke the window"
    },
    {
      i: "spill the beans",
      s: "The party was a surprise, so Dev promised not to spill the beans before Saturday.",
      k: "tell the secret",
      d: ["knock over a bowl", "cook a big dinner", "arrive very late"],
      c: "The party was a surprise"
    },
    {
      i: "hold your horses",
      s: "Amara was already halfway out the door when Dad said to hold your horses and grab a coat.",
      k: "wait a minute",
      d: ["grab a rope in a barn", "run even faster", "shout much louder"],
      c: "already halfway out the door"
    },
    {
      i: "a green thumb",
      s: "Every plant on Aunt Rosa’s windowsill is huge, because she really has a green thumb.",
      k: "a talent for growing plants",
      d: ["a thumb covered in paint", "a sore hand from too much work", "a new garden tool"],
      c: "Every plant on Aunt Rosa’s windowsill is huge"
    },
    {
      i: "let the cat out of the bag",
      s: "Kai meant to keep the gift a secret, but he let the cat out of the bag at lunch.",
      k: "told something secret",
      d: ["opened a pet carrier", "lost a backpack on the bus", "found a lost pet"],
      c: "meant to keep the gift a secret"
    },
    {
      i: "butterflies in my stomach",
      s: "Before I stepped onto the stage I had butterflies in my stomach and my hands shook.",
      k: "a nervous fluttery feeling",
      d: ["bugs I ate by mistake", "a very full belly", "a stomach ache from running"],
      c: "my hands shook"
    },
    {
      i: "bite off more than you can chew",
      s: "Sam signed up for four clubs at once and quickly bit off more than he could chew.",
      k: "took on too much",
      d: [
        "took a huge bite of food",
        "picked something far too easy",
        "forgot to eat lunch"
      ],
      c: "signed up for four clubs at once"
    },
    {
      i: "once in a blue moon",
      s: "My cousin lives across the country, so we only see her once in a blue moon.",
      k: "almost never",
      d: ["every single week", "whenever the moon is full", "twice on the same day"],
      c: "lives across the country"
    },
    {
      i: "keep an eye on",
      s: "Mom asked me to keep an eye on the soup so it would not boil over while she answered the door.",
      k: "watch it carefully",
      d: ["put something on the stove", "close both eyes tight", "stir it very hard"],
      c: "so it would not boil over"
    },
    {
      i: "hit the hay",
      s: "After a whole day of hiking, we were so tired that we hit the hay before it was even dark.",
      k: "went to bed",
      d: ["fed the farm animals", "started a long game", "cleaned up the barn"],
      c: "so tired"
    },
    {
      i: "a hand",
      s: "The box was far too heavy for one person, so Theo asked his sister to give him a hand.",
      k: "some help",
      d: ["a clap at the end", "a warm glove", "a wave hello"],
      c: "far too heavy for one person"
    },
    {
      i: "on the same page",
      s: "The group argued until they wrote one plan down and finally got on the same page.",
      k: "agreeing about something",
      d: ["reading the very same book", "sitting close together", "looking at one picture"],
      c: "until they wrote one plan down"
    },
    {
      i: "the last straw",
      s: "Ruth had ignored the mess all week, but the spilled paint was the last straw and she called a meeting.",
      k: "the thing that ended her patience",
      d: ["a straw for a drink", "the funniest part of the whole day", "a very small favor"],
      c: "she called a meeting"
    },
    {
      i: "face the music",
      s: "Owen knew he had lost the library book, so he walked in to face the music.",
      k: "accept what happens next",
      d: ["listen to a loud concert", "run away quickly", "sing in front of people"],
      c: "he had lost the library book"
    },
    {
      i: "under my nose",
      s: "I searched the whole house for my glasses, and the entire time they were right under my nose on the table.",
      k: "right where I could see them",
      d: ["stuck on my face", "hidden far away", "buried out in the yard somewhere"],
      c: "I searched the whole house for my glasses"
    },
    {
      i: "a piece of my mind",
      s: "When the driver honked at the kids in the crosswalk, Grandma gave him a piece of her mind.",
      k: "told him off angrily",
      d: ["shared a good idea", "gave him a small gift", "asked a polite question"],
      c: "honked at the kids in the crosswalk"
    },
    {
      i: "burning the midnight oil",
      s: "The science fair was the next morning, so Priya was burning the midnight oil to finish her poster.",
      k: "staying up late working",
      d: ["lighting an old lamp", "starting a small campfire", "sleeping very deeply"],
      c: "The science fair was the next morning"
    },
    {
      i: "a bird tell me",
      s: "Nobody said a word about your birthday, but a little bird told me it is on Tuesday.",
      k: "someone told me quietly",
      d: ["a real bird spoke", "I read it in a library book", "nobody knows it"],
      c: "Nobody said a word about your birthday"
    },
    {
      i: "jump the gun",
      s: "Reza started running before the whistle blew, so the coach said he jumped the gun.",
      k: "started too soon",
      d: ["leaped over an object", "finished in last place", "waited far too long"],
      c: "started running before the whistle"
    },
    {
      i: "the ball is in your court",
      s: "I already sent my part of the project, so now the ball is in your court.",
      k: "it is your turn to act",
      d: ["a ball rolled outside the door", "the game is over", "I still owe you work"],
      c: "I already sent my part"
    },
    {
      i: "pull your leg",
      s: "Uncle Ben said the dog had learned to drive, then laughed and admitted he was pulling my leg.",
      k: "joking with me",
      d: ["tugging on my foot", "telling the plain truth", "teaching me to walk"],
      c: "Uncle Ben said the dog had learned to drive"
    },
    {
      i: "out of the blue",
      s: "We had not heard from our old neighbor in years, and then out of the blue a letter arrived.",
      k: "with no warning at all",
      d: ["from a bright blue envelope", "after a long plan", "from up in the sky"],
      c: "We had not heard from our old neighbor in years"
    },
    {
      i: "costs an arm and a leg",
      s: "We looked at the tickets and decided not to go, because that show costs an arm and a leg.",
      k: "is very expensive",
      d: ["is dangerous to see", "is nearly free", "takes a long time"],
      c: "decided not to go"
    },
    {
      i: "in the same boat",
      s: "Neither Zoe nor I had finished the reading, so we were in the same boat when the teacher asked.",
      k: "in the same tough spot",
      d: ["sitting in the very same canoe", "on opposite sides", "fully prepared"],
      c: "Neither Zoe nor I had finished the reading"
    },
    {
      i: "all ears",
      s: "When Dad said he had big news about summer, the whole table went quiet and we were all ears.",
      k: "listening closely",
      d: ["covered in ears", "talking all at once", "walking away"],
      c: "the whole table went quiet"
    },
    {
      i: "a rainy day",
      s: "Instead of spending the whole ten dollars, Lena put half of it away for a rainy day.",
      k: "a time she may need it later",
      d: ["a day with a big thunderstorm", "a trip to the pool", "a wet umbrella"],
      c: "put half of it away"
    }
  ];
  function genIdiom(L) {
    const it = pick(VP_IDIOM);
    const strat = 'Do not take the words one at a time. Read the rest of the sentence and ask what is really happening. Here the clue is "'.concat(it.c, '."');
    if (rint(0, 1) === 0) {
      return q(
        '<span class="passage">'.concat(it.s, '</span>What does "').concat(it.i, '" mean HERE?'),
        "",
        choicesFrom(it.k, it.d),
        strat,
        "Listen to this sentence. ".concat(it.s, " What does the phrase ").concat(it.i, " mean in that sentence? Look at the four choices and tap one.")
      );
    }
    return q(
      '<span class="passage">'.concat(it.s, '</span>The phrase "').concat(it.i, '" does not mean exactly what the words say. What does it mean in this sentence?'),
      "",
      choicesFrom(it.k, it.d),
      strat,
      "Listen. ".concat(it.s, " The phrase ").concat(it.i, " does not mean exactly what the words say. What does it mean here? Look at the four choices and tap one.")
    );
  }
  const OPPOSITES_X = [
    ["old", "new", ["tall", "loud", "sweet"]],
    ["long", "short", ["thin", "flat", "sharp"]],
    ["push", "pull", ["hold", "carry", "follow"]],
    ["give", "take", ["send", "share", "borrow"]],
    ["start", "stop", ["climb", "listen", "answer"]],
    ["inside", "outside", ["upstairs", "nearby", "downhill"]],
    ["above", "below", ["across", "around", "between"]],
    ["awake", "asleep", ["hungry", "thirsty", "curious"]],
    ["brave", "afraid", ["strong", "clever", "careful"]],
    ["float", "sink", ["spin", "bounce", "slide"]],
    ["remember", "forget", ["wonder", "decide", "explain"]],
    ["win", "lose", ["play", "cheer", "practice"]],
    ["buy", "sell", ["count", "wrap", "choose"]],
    ["laugh", "cry", ["sing", "whisper", "yawn"]],
    ["smooth", "rough", ["sticky", "frozen", "hollow"]],
    ["sharp", "dull", ["bent", "narrow", "hollow"]],
    ["tight", "loose", ["damp", "crooked", "plain"]],
    ["deep", "shallow", ["muddy", "salty", "icy"]],
    ["wide", "narrow", ["flat", "steep", "curved"]],
    ["thick", "thin", ["bumpy", "shiny", "crisp"]],
    ["early", "late", ["quickly", "again", "almost"]],
    ["always", "never", ["maybe", "instead", "already"]],
    ["everything", "nothing", ["anything", "someone", "anywhere"]],
    ["same", "different", ["extra", "missing", "possible"]],
    ["true", "false", ["funny", "secret", "simple"]],
    ["friend", "enemy", ["neighbor", "stranger", "cousin"]],
    ["question", "answer", ["story", "riddle", "letter"]],
    ["begin", "end", ["repeat", "pause", "continue"]],
    ["appear", "disappear", ["grow", "shine", "wobble"]],
    ["enter", "exit", ["wait", "knock", "stand"]],
    ["gather", "scatter", ["count", "stack", "wash"]],
    ["freeze", "melt", ["boil", "stir", "pour"]],
    ["tame", "wild", ["furry", "tiny", "striped"]],
    ["ancient", "modern", ["famous", "distant", "ordinary"]],
    ["difficult", "easy", ["boring", "noisy", "messy"]],
    ["generous", "selfish", ["quiet", "patient", "honest"]],
    ["polite", "rude", ["shy", "busy", "clever"]],
    ["messy", "neat", ["dusty", "damp", "crowded"]],
    ["rise", "fall", ["turn", "rest", "shake"]],
    ["whisper", "shout", ["listen", "wonder", "agree"]],
    ["increase", "decrease", ["repeat", "measure", "collect"]],
    ["expand", "shrink", ["float", "freeze", "bounce"]],
    ["arrive", "depart", ["travel", "pack", "rest"]],
    ["succeed", "fail", ["begin", "practice", "decide"]],
    ["sweet", "sour", ["salty", "crunchy", "warm"]],
    ["north", "south", ["east", "west", "nearby"]],
    ["left", "right", ["under", "around", "beside"]],
    ["over", "under", ["beside", "across", "along"]],
    ["add", "subtract", ["count", "measure", "repeat"]],
    ["more", "less", ["some", "equal", "plenty"]],
    ["before", "after", ["during", "until", "since"]],
    ["young", "old", ["tiny", "quiet", "gentle"]],
    ["summer", "winter", ["autumn", "morning", "evening"]],
    ["lost", "found", ["kept", "moved", "traded"]],
    ["sit", "stand", ["kneel", "lean", "rest"]],
    ["throw", "catch", ["drop", "kick", "roll"]],
    ["build", "destroy", ["paint", "measure", "carry"]],
    ["save", "spend", ["earn", "count", "borrow"]],
    ["cheap", "expensive", ["shiny", "useful", "heavy"]],
    ["quiet", "loud", ["calm", "still", "gentle"]],
    ["dark", "bright", ["gray", "cloudy", "dim"]],
    ["rich", "poor", ["busy", "clever", "quiet"]],
    ["healthy", "sick", ["tall", "sleepy", "hungry"]],
    ["accept", "refuse", ["wonder", "prepare", "deliver"]]
  ];
  const SYNONYMS_X = [
    ["sad", "unhappy", ["brave", "windy", "crunchy"]],
    ["slow", "sluggish", ["sharp", "sweet", "crumbly"]],
    ["scared", "frightened", ["proud", "hungry", "wooden"]],
    ["quiet", "silent", ["crunchy", "spotted", "wooden"]],
    ["mean", "cruel", ["sleepy", "soggy", "curly"]],
    ["sick", "ill", ["proud", "wooden", "striped"]],
    ["finish", "complete", ["borrow", "wander", "whistle"]],
    ["run", "dash", ["nap", "stir", "wave"]],
    ["shout", "yell", ["tiptoe", "sweep", "fold"]],
    ["talk", "speak", ["sneeze", "stack", "wander"]],
    ["find", "discover", ["drop", "ignore", "forget"]],
    ["make", "create", ["break", "borrow", "ignore"]],
    ["fix", "repair", ["crush", "sweep", "misplace"]],
    ["toss", "throw", ["catch", "hold", "carry"]],
    ["grab", "snatch", ["release", "ignore", "wonder"]],
    ["pick", "choose", ["refuse", "forget", "ignore"]],
    ["help", "assist", ["bother", "ignore", "delay"]],
    ["answer", "reply", ["wonder", "doubt", "argue"]],
    ["hide", "conceal", ["reveal", "carry", "measure"]],
    ["road", "street", ["river", "fence", "ceiling"]],
    ["house", "home", ["stable", "tunnel", "harbor"]],
    ["rug", "carpet", ["ladder", "faucet", "shutter"]],
    ["sofa", "couch", ["closet", "mailbox", "stairway"]],
    ["cap", "hat", ["scarf", "mitten", "sandal"]],
    ["sack", "bag", ["bucket", "shelf", "ribbon"]],
    ["stone", "rock", ["feather", "ribbon", "puddle"]],
    ["pail", "bucket", ["ladder", "pillow", "whistle"]],
    ["jar", "container", ["blanket", "doorbell", "stairway"]],
    ["ship", "boat", ["wagon", "sled", "tractor"]],
    ["forest", "woods", ["desert", "harbor", "meadow"]],
    ["ocean", "sea", ["pond", "creek", "lagoon"]],
    ["hill", "mound", ["valley", "canyon", "tunnel"]],
    ["trail", "path", ["bridge", "tower", "fountain"]],
    ["tale", "story", ["recipe", "ticket", "receipt"]],
    ["job", "task", ["prize", "excuse", "holiday"]],
    ["error", "mistake", ["answer", "reason", "picture"]],
    ["center", "middle", ["corner", "border", "ceiling"]],
    ["whole", "entire", ["broken", "missing", "crooked"]],
    ["many", "several", ["none", "single", "half"]],
    ["almost", "nearly", ["exactly", "never", "twice"]],
    ["often", "frequently", ["rarely", "sometimes", "yesterday"]],
    ["tiny", "miniature", ["enormous", "ordinary", "shallow"]],
    ["huge", "gigantic", ["narrow", "shallow", "ordinary"]],
    ["brave", "courageous", ["fearful", "careless", "forgetful"]],
    ["strange", "odd", ["ordinary", "regular", "familiar"]],
    ["famous", "well known", ["unknown", "forgotten", "ordinary"]],
    ["rich", "wealthy", ["simple", "crowded", "curious"]],
    ["calm", "peaceful", ["stormy", "frantic", "crowded"]],
    ["freezing", "icy", ["steaming", "boiling", "scorching"]],
    ["tasty", "delicious", ["bitter", "burnt", "crumbly"]],
    ["difficult", "tough", ["simple", "obvious", "ordinary"]],
    ["exhausted", "worn out", ["refreshed", "energetic", "wide awake"]],
    ["pile", "heap", ["crumb", "sliver", "speck"]],
    ["peek", "glance", ["shove", "munch", "scrub"]],
    ["giggle", "laugh", ["frown", "sigh", "cough"]],
    ["weep", "cry", ["shout", "hum", "clap"]],
    ["shove", "push", ["lift", "drop", "carry"]],
    ["tug", "pull", ["drop", "toss", "stack"]],
    ["hop", "jump", ["crawl", "kneel", "wander"]],
    ["chilly", "cool", ["boiling", "dusty", "crowded"]],
    ["glad", "cheerful", ["gloomy", "sleepy", "hungry"]],
    ["rapid", "speedy", ["gentle", "sticky", "hollow"]],
    ["shut", "close", ["lift", "spin", "stack"]],
    ["tidy", "neat", ["dusty", "sticky", "crowded"]],
    ["damp", "moist", ["dusty", "crispy", "crumbly"]],
    ["silly", "goofy", ["serious", "gentle", "careful"]],
    ["giant", "enormous", ["narrow", "crooked", "shallow"]]
  ];
  const COMPOUNDS_X = [
    ["snow", "flake", "snowflake", ["snowflaik", "flakesnow", "snowfluke"]],
    ["butter", "fly", "butterfly", ["butterfli", "flybutter", "butterfry"]],
    ["foot", "ball", "football", ["footbell", "ballfoot", "footbowl"]],
    ["bed", "room", "bedroom", ["bedroon", "roombed", "bedrume"]],
    ["note", "book", "notebook", ["notebok", "booknote", "noatbook"]],
    ["tooth", "brush", "toothbrush", ["toothbrash", "brushtooth", "toothbush"]],
    ["pop", "corn", "popcorn", ["popcarn", "cornpop", "popcone"]],
    ["play", "ground", "playground", ["playgrand", "groundplay", "playgroun"]],
    ["fire", "place", "fireplace", ["fireplase", "placefire", "firplace"]],
    ["sea", "shell", "seashell", ["seashull", "shellsea", "seashall"]],
    ["moon", "light", "moonlight", ["moonlite", "lightmoon", "moonlihgt"]],
    ["rail", "road", "railroad", ["railrode", "roadrail", "ralroad"]],
    ["mail", "box", "mailbox", ["mailbax", "boxmail", "malebox"]],
    ["door", "bell", "doorbell", ["doorbal", "belldoor", "dorebell"]],
    ["side", "walk", "sidewalk", ["sidewalck", "walkside", "sidewolk"]],
    ["tree", "house", "treehouse", ["treehowse", "housetree", "treehose"]],
    ["gold", "fish", "goldfish", ["goldfush", "fishgold", "golldfish"]],
    ["grand", "mother", "grandmother", ["grandmuther", "mothergrand", "granmother"]],
    ["after", "noon", "afternoon", ["afternune", "noonafter", "affternoon"]],
    ["birth", "day", "birthday", ["birthdai", "daybirth", "berthday"]],
    ["camp", "fire", "campfire", ["campfier", "firecamp", "camfire"]],
    ["under", "water", "underwater", ["underwatter", "waterunder", "undrewater"]],
    ["news", "paper", "newspaper", ["newspapper", "papernews", "newzpaper"]],
    ["drive", "way", "driveway", ["drivewai", "waydrive", "drivway"]],
    ["home", "work", "homework", ["homewerk", "workhome", "homwork"]],
    ["pin", "wheel", "pinwheel", ["pinwheal", "wheelpin", "pinwhele"]],
    ["scare", "crow", "scarecrow", ["scarecroe", "crowscare", "scarcrow"]],
    ["sun", "flower", "sunflower", ["sunflour", "flowersun", "sunfower"]],
    ["water", "melon", "watermelon", ["watermellon", "melonwater", "watremelon"]],
    ["book", "shelf", "bookshelf", ["bookshelph", "shelfbook", "bokshelf"]],
    ["rain", "coat", "raincoat", ["raincote", "coatrain", "raincaot"]],
    ["sail", "boat", "sailboat", ["sailbote", "boatsail", "salboat"]]
  ];
  const CONTRACTIONS_X = [
    ["does not", "doesn't", ["dose", "wouldn't", "don't"]],
    ["are not", "aren't", ["are", "weren't", "isn't"]],
    ["was not", "wasn't", ["was", "haven't", "isn't"]],
    ["were not", "weren't", ["were", "wouldn't", "aren't"]],
    ["will not", "won't", ["want", "will", "would"]],
    ["would not", "wouldn't", ["would", "wound", "couldn't"]],
    ["could not", "couldn't", ["could", "cold", "wouldn't"]],
    ["should not", "shouldn't", ["should", "should'nt", "couldn't"]],
    ["have not", "haven't", ["have", "wouldn't", "hasn't"]],
    ["has not", "hasn't", ["has", "hats", "haven't"]],
    ["had not", "hadn't", ["had", "hand", "hasn't"]],
    ["I will", "I'll", ["I'm", "I've", "I'd"]],
    ["I have", "I've", ["I'm", "I'll", "I'd"]],
    ["I would", "I'd", ["I'm", "I'll", "I've"]],
    ["you will", "you'll", ["you're", "you've", "your"]],
    ["you have", "you've", ["you're", "you'll", "yours"]],
    ["we are", "we're", ["we'll", "we've", "were"]],
    ["we have", "we've", ["we're", "we'll", "we'd"]],
    ["they are", "they're", ["their", "there", "they'll"]],
    ["they will", "they'll", ["they're", "they've", "their"]],
    ["they have", "they've", ["they're", "they'll", "them"]],
    ["he is", "he's", ["his", "he'll", "hes"]],
    ["she is", "she's", ["she'll", "shes", "hers"]],
    ["he will", "he'll", ["he's", "he'd", "she'll"]],
    ["she will", "she'll", ["she's", "she'd", "they'll"]],
    ["that is", "that's", ["thats", "that'll", "those"]],
    ["there is", "there's", ["theres", "their", "they're"]],
    ["let us", "let's", ["lets", "let", "we'll"]],
    ["who is", "who's", ["whose", "whos", "who'll"]],
    ["what is", "what's", ["whats", "what'll", "which"]]
  ];
  function byLevel(map) {
    return function(L) {
      const f = map[L] || map[3] || map[2] || map[1];
      return f(L);
    };
  }
  function at(gen, L) {
    return function() {
      return gen(L);
    };
  }
  const LIT_D = "Comprehension: Literature";
  const INF_D = "Comprehension: Informational Text";
  function dm(f, d) {
    return function() {
      const Q = f();
      if (Q && !Q.domain) Q.domain = d;
      return Q;
    };
  }
  function maxLvlFor(w) {
    return 3;
  }
  function fam(list) {
    const total = list.reduce((s, e) => s + e[0], 0);
    let lastF = null;
    return function(L) {
      for (let attempt = 0; attempt < 12; attempt++) {
        let r = Math.random() * total, f = list[0][1];
        for (const e of list) {
          r -= e[0];
          if (r <= 0) {
            f = e[1];
            break;
          }
        }
        if (list.length > 1 && f === lastF && attempt < 10) continue;
        try {
          const Q = f(L);
          if (Q && Q.choices && Q.choices.length) {
            lastF = f;
            return Q;
          }
        } catch (e) {
        }
      }
      return genOps(1);
    };
  }
  function kindTag(f, n) {
    return function() {
      const Q = f.apply(null, arguments);
      if (Q && !Q.kind) Q.kind = n;
      return Q;
    };
  }
  genNumber = kindTag(genNumber, "Counting and number order");
  genNum2 = kindTag(genNum2, "Counting and number order");
  genNum3 = kindTag(genNum3, "Counting and number order");
  genNumK = kindTag(genNumK, "Counting and number order");
  genOps = kindTag(genOps, "Adding and subtracting");
  genOps2 = kindTag(genOps2, "Adding and subtracting");
  genOps3 = kindTag(genOps3, "Adding and subtracting");
  genOpsK = kindTag(genOpsK, "Adding and subtracting");
  genRegroup = kindTag(genRegroup, "Adding and subtracting");
  genEqualSign = kindTag(genEqualSign, "Equal signs and balance");
  genEqualGroups = kindTag(genEqualGroups, "Equal groups");
  genPattern = kindTag(genPattern, "Patterns");
  genPat3 = kindTag(genPat3, "Patterns");
  genPatternFar = kindTag(genPatternFar, "Patterns");
  genPatternRule = kindTag(genPatternRule, "Patterns");
  genPatUp = /* @__PURE__ */ (function(f) {
    return function() {
      const Q = f.apply(null, arguments);
      if (Q && !Q.kind) {
        const x = String(Q.text);
        Q.kind = /goes in/.test(x) ? "Function machines" : /what is n\?/.test(x) ? "Solving for an unknown number" : /^What is .*\u00d7/.test(x) ? "Order of operations" : "Number patterns";
      }
      return Q;
    };
  })(genPatUp);
  genMachineTable = kindTag(genMachineTable, "Function machines");
  genShape = kindTag(genShape, "Naming shapes");
  genShp3 = kindTag(genShp3, "Naming shapes");
  genShapeMore = kindTag(genShapeMore, "Naming shapes");
  genShapeDeep = kindTag(genShapeDeep, "Naming shapes");
  genShpUp = kindTag(genShpUp, "Naming shapes");
  genPartition = kindTag(genPartition, "Equal parts");
  genMeasure = kindTag(genMeasure, "Measuring");
  genMea3 = kindTag(genMea3, "Measuring");
  genRuler = kindTag(genRuler, "Measuring");
  genMeaUp = kindTag(genMeaUp, "Measuring");
  genGraph = kindTag(genGraph, "Reading graphs");
  genTally = kindTag(genTally, "Reading graphs");
  genPicto = kindTag(genPicto, "Reading graphs");
  genTime = kindTag(genTime, "Telling time");
  genMoney = kindTag(genMoney, "Money");
  genWordProblem = kindTag(genWordProblem, "Word problems");
  genWordUp = kindTag(genWordUp, "Word problems");
  genNumberLine = kindTag(genNumberLine, "Number lines");
  genPlaceValue = kindTag(genPlaceValue, "Place value");
  genPVUp = kindTag(genPVUp, "Place value");
  genRoundUp = kindTag(genRoundUp, "Rounding");
  genCompareUp = kindTag(genCompareUp, "Comparing numbers");
  genFracNum = kindTag(genFracNum, "Fractions");
  genFracOps = kindTag(genFracOps, "Fractions");
  genDecNum = kindTag(genDecNum, "Decimals");
  genDecOps = kindTag(genDecOps, "Decimals");
  genFactors = kindTag(genFactors, "Factors and primes");
  genNegExp = kindTag(genNegExp, "Negative numbers and powers");
  genMulDiv = kindTag(genMulDiv, "Multiplying and dividing");
  genMultiOp = kindTag(genMultiOp, "Multi-step sums");
  genSounds = kindTag(genSounds, "Blending and changing sounds");
  genSegment = kindTag(genSegment, "Blending and changing sounds");
  genSnd3 = kindTag(genSnd3, "Blending and changing sounds");
  genSyllable = kindTag(genSyllable, "Counting syllables");
  genSylUp = kindTag(genSylUp, "Counting syllables");
  genPhonics = kindTag(genPhonics, "Letters and phonics");
  genLetters = kindTag(genLetters, "Letters and phonics");
  genFinalPatterns = kindTag(genFinalPatterns, "Letters and phonics");
  genPhn3 = kindTag(genPhn3, "Letters and phonics");
  genWordStudy = kindTag(genWordStudy, "Word parts");
  genMorphUp = kindTag(genMorphUp, "Word parts");
  genSight = kindTag(genSight, "Sight words");
  genSgt3 = kindTag(genSgt3, "Sight words");
  genSightFry = kindTag(genSightFry, "Sight words");
  genHFWContext = kindTag(genHFWContext, "Sight words");
  genHFW = kindTag(genHFW, "Sight words");
  genSpell = kindTag(genSpell, "Spelling");
  genHomophone = kindTag(genHomophone, "Words that sound alike");
  genTrickyUp = kindTag(genTrickyUp, "Spelling and plurals");
  genVocab = kindTag(genVocab, "Word meanings");
  genVoc3 = kindTag(genVoc3, "Word meanings");
  genContextDeep = kindTag(genContextDeep, "Word meanings");
  genRealLife = kindTag(genRealLife, "Word meanings");
  genShades = kindTag(genShades, "Word meanings");
  genVocUp = kindTag(genVocUp, "Word meanings");
  genCategoryLabel = kindTag(genCategoryLabel, "Sorting words into groups");
  genPartWhole = kindTag(genPartWhole, "Sorting words into groups");
  genAnalogy = kindTag(genAnalogy, "Word analogies");
  genIdiom = kindTag(genIdiom, "Sayings");
  genStory = kindTag(genStory, "Understanding stories");
  genSto3 = kindTag(genSto3, "Understanding stories");
  genLitSkill = kindTag(genLitSkill, "Understanding stories");
  genStoryUp = kindTag(genStoryUp, "Understanding stories");
  genInfo = kindTag(genInfo, "Reading for facts");
  genTextFeature = kindTag(genTextFeature, "Reading for facts");
  genPoem = kindTag(genPoem, "Poems");
  const WORLDS = [
    {
      id: "num",
      sub: "math",
      name: "Number City",
      skill: "Counting & place value",
      domain: "Number and Operations",
      gse: "Numerical Reasoning: K.NR.1-5, 1.NR.1, 2.NR.1, 2.NR.3",
      gen: byLevel({
        1: fam([[6, at(genNumber, 1)], [3, at(genNumberLine, 1)]]),
        2: fam([[6, at(genNumber, 2)], [3, at(genNumberLine, 2)], [3, at(genNum2, 2)]]),
        3: fam([[3, at(genNumber, 3)], [4, genPlaceValue], [2, at(genNumberLine, 3)], [4, genNum3]])
      })
    },
    {
      id: "ops",
      sub: "math",
      name: "Add & Subtract Arena",
      skill: "Adding & taking away",
      domain: "Number and Operations",
      gse: "Numerical Reasoning: K.NR.5, 1.NR.2, 1.NR.5, 2.NR.2",
      gen: byLevel({
        1: fam([[6, at(genOps, 1)], [3, at(genWordProblem, 1)]]),
        2: fam([[6, at(genOps, 2)], [3, at(genWordProblem, 2)], [3, at(genOps2, 2)]]),
        3: fam([[3, at(genOps, 3)], [4, genRegroup], [3, at(genWordProblem, 3)], [4, genOps3]])
      })
    },
    {
      id: "pat",
      sub: "math",
      name: "Pattern Planet",
      skill: "Patterns & missing numbers",
      domain: "Algebra and Algebraic Thinking",
      gse: "Patterning and Algebraic Reasoning: K.PAR.6, 1.PAR.3, 2.PAR.4",
      gen: byLevel({
        1: fam([[4, at(genPattern, 1)], [3, at(genPatternRule, 1)], [3, at(genPatternFar, 1)], [2, at(genMachineTable, 1)]]),
        2: fam([[3, at(genPattern, 2)], [3, at(genPatternRule, 2)], [3, genEqualSign], [3, at(genPatternFar, 2)], [3, at(genMachineTable, 2)]]),
        3: fam([[2, at(genPattern, 3)], [3, at(genPatternRule, 3)], [2, genEqualSign], [3, at(genEqualGroups, 3)], [4, genPat3], [3, at(genPatternFar, 3)], [4, at(genMachineTable, 3)]])
      })
    },
    {
      id: "shp",
      sub: "math",
      name: "Shape Galaxy",
      skill: "Flat & solid shapes",
      domain: "Geometry",
      gse: "Geometric and Spatial Reasoning: K.GSR.8, 1.GSR.4, 2.GSR.7",
      gen: byLevel({
        1: fam([[4, at(genShape, 1)], [4, at(genShapeDeep, 1)], [4, at(genShapeMore, 1)]]),
        2: fam([[3, at(genShape, 2)], [4, at(genShapeDeep, 2)], [3, at(genPartition, 2)], [4, at(genShapeMore, 2)]]),
        3: fam([[2, at(genShape, 3)], [4, at(genShapeDeep, 3)], [3, at(genPartition, 3)], [3, genShp3], [4, at(genShapeMore, 3)]])
      })
    },
    {
      id: "mea",
      sub: "math",
      name: "Measure Mountain",
      skill: "Time, length & charts",
      domain: "Measurement and Data",
      gse: "Measurement and Data Reasoning: K.MDR.7, 1.MDR.6, 2.MDR.5, 2.MDR.6",
      gen: byLevel({
        1: fam([[5, at(genMeasure, 1)], [3, at(genGraph, 1)], [3, at(genTally, 1)], [3, at(genPicto, 1)]]),
        2: fam([[3, at(genMeasure, 2)], [3, at(genTime, 2)], [3, at(genMoney, 2)], [3, at(genRuler, 2)], [3, at(genGraph, 2)], [3, at(genTally, 2)], [3, at(genPicto, 2)]]),
        3: fam([[2, at(genMeasure, 3)], [3, at(genTime, 3)], [3, at(genMoney, 3)], [3, at(genRuler, 3)], [3, at(genGraph, 3)], [4, genMea3], [2, at(genTally, 3)], [3, at(genPicto, 3)]])
      })
    },
    {
      id: "snd",
      sub: "read",
      name: "Sound Cave",
      skill: "Rhymes & listening",
      domain: "Phonological Awareness",
      gse: "Foundations: K.F.PA.1-3, K-1.F.PA.4-6",
      gen: byLevel({
        1: fam([[5, at(genSounds, 1)], [4, at(genSegment, 1)]]),
        2: fam([[5, at(genSounds, 2)], [4, at(genSegment, 2)]]),
        3: fam([[3, at(genSounds, 3)], [4, at(genSegment, 3)], [4, genSnd3]])
      })
    },
    {
      id: "phn",
      sub: "read",
      name: "Phonics Forest",
      skill: "Letters & sounding out",
      domain: "Phonics",
      gse: "Foundations: K-2.F.P.1, K-2.F.P.2, K-2.F.P.3; second grade stretch items reach into grade 3 morphology",
      gen: byLevel({
        1: fam([[4, at(genPhonics, 1)], [4, at(genLetters, 1)]]),
        2: fam([[4, at(genPhonics, 2)], [2, at(genLetters, 2)], [3, at(genFinalPatterns, 2)], [3, at(genSyllable, 2)]]),
        3: fam([[3, at(genPhonics, 3)], [3, at(genFinalPatterns, 3)], [3, at(genSyllable, 3)], [3, at(genWordStudy, 3)], [3, genPhn3]])
      })
    },
    {
      id: "sgt",
      sub: "read",
      name: "Sight Word Speedway",
      skill: "Words you just know",
      domain: "High-Frequency Words",
      gse: "Foundations: K-2.F.F.1a with K-2.F.P.2b",
      gen: byLevel({
        1: fam([[3, at(genSight, 1)], [4, at(genSightFry, 1)], [4, at(genHFW, 1)]]),
        2: fam([[3, at(genSight, 2)], [3, at(genSightFry, 2)], [3, at(genSpell, 2)], [3, at(genHFW, 2)], [5, at(genHFWContext, 2)]]),
        3: fam([[2, at(genSight, 3)], [3, at(genSightFry, 3)], [2, at(genSpell, 3)], [3, genSgt3], [3, at(genHFW, 3)], [5, at(genHomophone, 3)]])
      })
    },
    {
      id: "voc",
      sub: "read",
      name: "Word Power Lab",
      skill: "What words mean",
      domain: "Vocabulary",
      gse: "Language: K-2.L.V.1, K-2.L.V.2, K-2.L.V.3",
      gen: byLevel({
        1: fam([[4, at(genVocab, 1)], [3, at(genCategoryLabel, 1)], [3, at(genRealLife, 1)]]),
        2: fam([[3, at(genVocab, 2)], [3, at(genShades, 2)], [2, at(genCategoryLabel, 2)], [2, at(genPartWhole, 2)], [2, at(genRealLife, 2)], [3, at(genContextDeep, 2)]]),
        3: fam([[3, at(genVocab, 3)], [3, at(genShades, 3)], [2, at(genPartWhole, 3)], [3, at(genContextDeep, 3)], [2, at(genAnalogy, 3)], [2, at(genIdiom, 3)], [3, genVoc3]])
      })
    },
    {
      id: "sto",
      sub: "read",
      name: "Story Stadium",
      skill: "Listening & reading stories",
      domain: "Comprehension: Literature and Informational Text",
      gse: "Texts: K-2.T.T.1 for literature, K-2.T.T.2 for informational text",
      gen: byLevel({
        1: fam([[4, dm(at(genStory, 1), LIT_D)], [4, dm(at(genInfo, 1), INF_D)], [3, dm(at(genLitSkill, 1), LIT_D)]]),
        2: fam([[4, dm(at(genStory, 2), LIT_D)], [4, dm(at(genInfo, 2), INF_D)], [3, dm(at(genLitSkill, 2), LIT_D)], [2, dm(at(genPoem, 2), LIT_D)], [2, dm(at(genTextFeature, 2), INF_D)]]),
        3: fam([[3, dm(at(genStory, 3), LIT_D)], [4, dm(at(genInfo, 3), INF_D)], [3, dm(at(genLitSkill, 3), LIT_D)], [2, dm(at(genPoem, 3), LIT_D)], [2, dm(at(genTextFeature, 3), INF_D)], [3, genSto3]])
      })
    }
  ];
  const GRADE_GENS = {
    num: {
      0: byLevel({
        1: fam([[7, genNumK], [3, at(genNumber, 1)]]),
        2: fam([[4, genNumK], [4, at(genNumber, 1)], [3, at(genNumberLine, 1)]]),
        3: fam([[6, at(genNumber, 2)], [3, at(genNumberLine, 2)]])
      }),
      2: byLevel({
        1: fam([[6, at(genNumber, 2)], [3, at(genNumberLine, 2)], [3, at(genNum2, 2)]]),
        2: fam([[3, at(genNumber, 3)], [4, genPlaceValue], [2, at(genNumberLine, 3)], [4, genNum3]]),
        3: fam([[4, at(genPVUp, 3)], [3, at(genRoundUp, 3)], [3, at(genCompareUp, 3)], [3, at(genFracNum, 3)]])
      }),
      3: byLevel({
        1: fam([[4, at(genPVUp, 3)], [3, at(genRoundUp, 3)], [3, at(genCompareUp, 3)], [4, at(genFracNum, 3)]]),
        2: fam([[3, at(genPVUp, 3)], [3, at(genRoundUp, 3)], [4, at(genFracNum, 4)], [3, at(genCompareUp, 4)]]),
        3: fam([[3, at(genPVUp, 4)], [3, at(genRoundUp, 4)], [3, at(genFracNum, 4)], [3, at(genDecNum, 4)], [3, at(genFactors, 4)]])
      }),
      4: byLevel({
        1: fam([[3, at(genPVUp, 4)], [3, at(genRoundUp, 4)], [3, at(genFracNum, 4)], [3, at(genFactors, 4)]]),
        2: fam([[3, at(genPVUp, 4)], [3, at(genDecNum, 4)], [3, at(genFracNum, 4)], [3, at(genCompareUp, 4)]]),
        3: fam([[3, at(genPVUp, 5)], [3, at(genDecNum, 5)], [3, at(genFracNum, 5)], [3, at(genCompareUp, 5)], [2, at(genFactors, 5)]])
      }),
      5: byLevel({
        1: fam([[3, at(genPVUp, 5)], [3, at(genDecNum, 5)], [3, at(genFracNum, 5)], [3, at(genRoundUp, 5)]]),
        2: fam([[3, at(genPVUp, 5)], [3, at(genDecNum, 5)], [3, at(genCompareUp, 5)], [3, at(genFactors, 5)]]),
        3: fam([[4, at(genNegExp, 6)], [3, at(genDecNum, 6)], [3, at(genFactors, 6)], [2, at(genCompareUp, 5)]])
      })
    },
    ops: {
      0: byLevel({
        1: fam([[7, genOpsK], [3, at(genOps, 1)]]),
        2: fam([[4, genOpsK], [4, at(genOps, 1)], [3, at(genWordProblem, 1)]]),
        3: fam([[6, at(genOps, 2)], [3, at(genWordProblem, 2)]])
      }),
      2: byLevel({
        1: fam([[6, at(genOps, 2)], [3, at(genWordProblem, 2)], [3, at(genOps2, 2)]]),
        2: fam([[3, at(genOps, 3)], [4, genRegroup], [3, at(genWordProblem, 3)], [4, genOps3]]),
        3: fam([[5, at(genMulDiv, 3)], [3, at(genWordUp, 3)], [3, genRegroup]])
      }),
      3: byLevel({
        1: fam([[5, at(genMulDiv, 3)], [3, at(genWordUp, 3)], [3, genRegroup]]),
        2: fam([[4, at(genMulDiv, 3)], [3, at(genWordUp, 3)], [3, at(genMultiOp, 4)]]),
        3: fam([[3, at(genMulDiv, 4)], [3, at(genMultiOp, 4)], [3, at(genFracOps, 4)], [3, at(genWordUp, 4)]])
      }),
      4: byLevel({
        1: fam([[4, at(genMulDiv, 4)], [3, at(genMultiOp, 4)], [3, at(genFracOps, 4)], [2, at(genWordUp, 4)]]),
        2: fam([[3, at(genMultiOp, 4)], [3, at(genFracOps, 4)], [3, at(genDecOps, 4)], [3, at(genWordUp, 4)]]),
        3: fam([[3, at(genMultiOp, 5)], [3, at(genFracOps, 5)], [3, at(genDecOps, 5)], [3, at(genWordUp, 5)]])
      }),
      5: byLevel({
        1: fam([[3, at(genMultiOp, 5)], [3, at(genFracOps, 5)], [3, at(genDecOps, 5)], [3, at(genWordUp, 5)]]),
        2: fam([[3, at(genFracOps, 5)], [3, at(genDecOps, 5)], [3, at(genMultiOp, 5)], [3, at(genWordUp, 5)]]),
        3: fam([[4, at(genFracOps, 6)], [3, at(genDecOps, 6)], [3, at(genWordUp, 6)]])
      })
    },
    pat: {
      0: byLevel({
        1: fam([[6, at(genPattern, 1)], [3, at(genPatternFar, 1)]]),
        2: fam([[4, at(genPattern, 1)], [3, at(genPatternRule, 1)], [3, at(genPatternFar, 1)]]),
        3: fam([[4, at(genPattern, 2)], [3, at(genPatternRule, 2)], [3, at(genPatternFar, 2)], [2, at(genMachineTable, 1)]])
      }),
      2: byLevel({
        1: fam([[3, at(genPattern, 2)], [3, at(genPatternRule, 2)], [3, genEqualSign], [3, at(genPatternFar, 2)], [3, at(genMachineTable, 2)]]),
        2: fam([[2, at(genPattern, 3)], [3, at(genPatternRule, 3)], [2, genEqualSign], [3, at(genEqualGroups, 3)], [4, genPat3], [3, at(genPatternFar, 3)], [4, at(genMachineTable, 3)]]),
        3: fam([[4, at(genPatUp, 3)], [3, at(genMachineTable, 3)], [3, at(genEqualGroups, 3)]])
      }),
      3: byLevel({
        1: fam([[4, at(genPatUp, 3)], [3, at(genMachineTable, 3)], [3, at(genEqualGroups, 3)]]),
        2: fam([[5, at(genPatUp, 3)], [3, at(genPatUp, 4)], [2, at(genMachineTable, 3)]]),
        3: fam([[9, at(genPatUp, 4)]])
      }),
      4: byLevel({
        1: fam([[6, at(genPatUp, 4)], [3, at(genMachineTable, 3)]]),
        2: fam([[5, at(genPatUp, 4)], [4, at(genPatUp, 5)]]),
        3: fam([[6, at(genPatUp, 5)], [3, at(genPatUp, 4)]])
      }),
      5: byLevel({
        1: fam([[6, at(genPatUp, 5)], [3, at(genPatUp, 4)]]),
        2: fam([[7, at(genPatUp, 5)], [3, at(genPatUp, 6)]]),
        3: fam([[7, at(genPatUp, 6)], [3, at(genPatUp, 5)]])
      })
    },
    shp: {
      0: byLevel({
        1: fam([[6, at(genShape, 1)], [3, at(genShapeMore, 1)]]),
        2: fam([[4, at(genShape, 1)], [4, at(genShapeDeep, 1)], [3, at(genShapeMore, 1)]]),
        3: fam([[4, at(genShape, 2)], [4, at(genShapeDeep, 2)], [3, at(genShapeMore, 2)]])
      }),
      2: byLevel({
        1: fam([[3, at(genShape, 2)], [4, at(genShapeDeep, 2)], [3, at(genPartition, 2)], [4, at(genShapeMore, 2)]]),
        2: fam([[2, at(genShape, 3)], [4, at(genShapeDeep, 3)], [3, at(genPartition, 3)], [3, genShp3], [4, at(genShapeMore, 3)]]),
        3: fam([[5, at(genShpUp, 3)], [3, at(genPartition, 3)], [3, genShp3]])
      }),
      3: byLevel({
        1: fam([[5, at(genShpUp, 3)], [3, at(genPartition, 3)], [2, genShp3]]),
        2: fam([[6, at(genShpUp, 3)], [4, at(genShpUp, 4)]]),
        3: fam([[6, at(genShpUp, 4)], [3, at(genShpUp, 3)]])
      }),
      4: byLevel({
        1: fam([[6, at(genShpUp, 4)], [3, at(genShpUp, 3)]]),
        2: fam([[7, at(genShpUp, 4)], [3, at(genShpUp, 5)]]),
        3: fam([[6, at(genShpUp, 5)], [3, at(genShpUp, 4)]])
      }),
      5: byLevel({
        1: fam([[6, at(genShpUp, 5)], [3, at(genShpUp, 4)]]),
        2: fam([[7, at(genShpUp, 5)], [3, at(genShpUp, 4)]]),
        3: fam([[7, at(genShpUp, 6)], [3, at(genShpUp, 5)]])
      })
    },
    mea: {
      0: byLevel({
        1: fam([[7, at(genMeasure, 1)], [3, at(genGraph, 1)]]),
        2: fam([[5, at(genMeasure, 1)], [3, at(genGraph, 1)], [3, at(genTally, 1)], [2, at(genPicto, 1)]]),
        3: fam([[5, at(genMeasure, 2)], [3, at(genGraph, 1)], [3, at(genTally, 1)], [3, at(genPicto, 1)]])
      }),
      2: byLevel({
        1: fam([[3, at(genMeasure, 2)], [3, at(genTime, 2)], [3, at(genMoney, 2)], [3, at(genRuler, 2)], [3, at(genGraph, 2)], [3, at(genTally, 2)], [3, at(genPicto, 2)]]),
        2: fam([[2, at(genMeasure, 3)], [3, at(genTime, 3)], [3, at(genMoney, 3)], [3, at(genRuler, 3)], [3, at(genGraph, 3)], [4, genMea3], [2, at(genTally, 3)], [3, at(genPicto, 3)]]),
        3: fam([[4, at(genMeaUp, 3)], [3, at(genGraph, 3)], [3, genMea3]])
      }),
      3: byLevel({
        1: fam([[5, at(genMeaUp, 3)], [3, at(genGraph, 3)], [2, at(genTime, 3)]]),
        2: fam([[5, at(genMeaUp, 3)], [4, at(genMeaUp, 4)]]),
        3: fam([[6, at(genMeaUp, 4)], [3, at(genMeaUp, 3)]])
      }),
      4: byLevel({
        1: fam([[6, at(genMeaUp, 4)], [3, at(genMeaUp, 3)]]),
        2: fam([[6, at(genMeaUp, 4)], [3, at(genMeaUp, 5)]]),
        3: fam([[6, at(genMeaUp, 5)], [3, at(genMeaUp, 4)]])
      }),
      5: byLevel({
        1: fam([[6, at(genMeaUp, 5)], [3, at(genMeaUp, 4)]]),
        2: fam([[7, at(genMeaUp, 5)], [3, at(genMeaUp, 6)]]),
        3: fam([[7, at(genMeaUp, 6)], [3, at(genMeaUp, 5)]])
      })
    },
    snd: {
      0: byLevel({
        1: fam([[7, at(genSounds, 1)], [3, at(genSegment, 1)]]),
        2: fam([[5, at(genSounds, 1)], [4, at(genSegment, 1)], [2, at(genSounds, 2)]]),
        3: fam([[5, at(genSounds, 2)], [4, at(genSegment, 2)]])
      }),
      2: byLevel({
        1: fam([[5, at(genSounds, 2)], [4, at(genSegment, 2)]]),
        2: fam([[3, at(genSounds, 3)], [4, at(genSegment, 3)], [4, genSnd3]]),
        3: fam([[5, dm(at(genSylUp, 3), "Phonics")], [3, at(genSegment, 3)], [3, genSnd3]])
      }),
      3: byLevel({
        1: fam([[7, dm(at(genSylUp, 3), "Phonics")], [3, at(genSyllable, 3)]]),
        2: fam([[6, dm(at(genSylUp, 3), "Phonics")], [4, dm(at(genSylUp, 4), "Phonics")]]),
        3: fam([[9, dm(at(genSylUp, 4), "Phonics")]])
      }),
      4: byLevel({
        1: fam([[9, dm(at(genSylUp, 4), "Phonics")]]),
        2: fam([[7, dm(at(genSylUp, 4), "Phonics")], [3, dm(at(genSylUp, 5), "Phonics")]]),
        3: fam([[9, dm(at(genSylUp, 5), "Phonics")]])
      }),
      5: byLevel({
        1: fam([[9, dm(at(genSylUp, 5), "Phonics")]]),
        2: fam([[8, dm(at(genSylUp, 5), "Phonics")], [3, dm(at(genSylUp, 6), "Phonics")]]),
        3: fam([[9, dm(at(genSylUp, 6), "Phonics")]])
      })
    },
    phn: {
      0: byLevel({
        1: fam([[5, at(genLetters, 1)], [4, at(genPhonics, 1)]]),
        2: fam([[4, at(genPhonics, 1)], [3, at(genLetters, 1)], [3, at(genPhonics, 2)]]),
        3: fam([[4, at(genPhonics, 2)], [2, at(genLetters, 2)], [3, at(genFinalPatterns, 2)], [3, at(genSyllable, 2)]])
      }),
      2: byLevel({
        1: fam([[4, at(genPhonics, 2)], [2, at(genLetters, 2)], [3, at(genFinalPatterns, 2)], [3, at(genSyllable, 2)]]),
        2: fam([[3, at(genPhonics, 3)], [3, at(genFinalPatterns, 3)], [3, at(genSyllable, 3)], [3, at(genWordStudy, 3)], [3, genPhn3]]),
        3: fam([[5, dm(at(genMorphUp, 3), "Vocabulary")], [3, at(genWordStudy, 3)], [3, genPhn3]])
      }),
      3: byLevel({
        1: fam([[7, dm(at(genMorphUp, 3), "Vocabulary")], [3, at(genWordStudy, 3)]]),
        2: fam([[6, dm(at(genMorphUp, 3), "Vocabulary")], [4, dm(at(genMorphUp, 4), "Vocabulary")]]),
        3: fam([[9, dm(at(genMorphUp, 4), "Vocabulary")]])
      }),
      4: byLevel({
        1: fam([[9, dm(at(genMorphUp, 4), "Vocabulary")]]),
        2: fam([[7, dm(at(genMorphUp, 4), "Vocabulary")], [3, dm(at(genMorphUp, 5), "Vocabulary")]]),
        3: fam([[9, dm(at(genMorphUp, 5), "Vocabulary")]])
      }),
      5: byLevel({
        1: fam([[9, dm(at(genMorphUp, 5), "Vocabulary")]]),
        2: fam([[8, dm(at(genMorphUp, 5), "Vocabulary")], [3, dm(at(genMorphUp, 6), "Vocabulary")]]),
        3: fam([[9, dm(at(genMorphUp, 6), "Vocabulary")]])
      })
    },
    sgt: {
      0: byLevel({
        1: fam([[5, at(genSight, 1)], [4, at(genSightFry, 1)]]),
        2: fam([[3, at(genSight, 1)], [4, at(genSightFry, 1)], [3, at(genHFW, 1)]]),
        3: fam([[3, at(genSight, 2)], [3, at(genSightFry, 2)], [3, at(genSpell, 2)], [3, at(genHFW, 2)]])
      }),
      2: byLevel({
        1: fam([[3, at(genSight, 2)], [3, at(genSightFry, 2)], [3, at(genSpell, 2)], [3, at(genHFW, 2)], [5, at(genHFWContext, 2)]]),
        2: fam([[2, at(genSight, 3)], [3, at(genSightFry, 3)], [2, at(genSpell, 3)], [3, genSgt3], [3, at(genHFW, 3)], [5, at(genHomophone, 3)]]),
        3: fam([[5, at(genTrickyUp, 3)], [3, at(genHomophone, 3)], [3, genSgt3]])
      }),
      3: byLevel({
        1: fam([[6, at(genTrickyUp, 3)], [4, at(genHomophone, 3)]]),
        2: fam([[6, at(genTrickyUp, 3)], [4, at(genTrickyUp, 4)]]),
        3: fam([[9, at(genTrickyUp, 4)]])
      }),
      4: byLevel({
        1: fam([[9, at(genTrickyUp, 4)]]),
        2: fam([[7, at(genTrickyUp, 4)], [3, at(genTrickyUp, 5)]]),
        3: fam([[9, at(genTrickyUp, 5)]])
      }),
      5: byLevel({
        1: fam([[9, at(genTrickyUp, 5)]]),
        2: fam([[8, at(genTrickyUp, 5)], [3, at(genTrickyUp, 6)]]),
        3: fam([[9, at(genTrickyUp, 6)]])
      })
    },
    voc: {
      0: byLevel({
        1: fam([[5, at(genVocab, 1)], [3, at(genCategoryLabel, 1)], [3, at(genRealLife, 1)]]),
        2: fam([[4, at(genVocab, 1)], [3, at(genCategoryLabel, 1)], [3, at(genRealLife, 1)], [2, at(genVocab, 2)]]),
        3: fam([[3, at(genVocab, 2)], [3, at(genShades, 2)], [2, at(genCategoryLabel, 2)], [2, at(genPartWhole, 2)], [2, at(genRealLife, 2)]])
      }),
      2: byLevel({
        1: fam([[3, at(genVocab, 2)], [3, at(genShades, 2)], [2, at(genCategoryLabel, 2)], [2, at(genPartWhole, 2)], [2, at(genRealLife, 2)], [3, at(genContextDeep, 2)]]),
        2: fam([[3, at(genVocab, 3)], [3, at(genShades, 3)], [2, at(genPartWhole, 3)], [3, at(genContextDeep, 3)], [2, at(genAnalogy, 3)], [2, at(genIdiom, 3)], [3, genVoc3]]),
        3: fam([[5, at(genVocUp, 3)], [3, at(genContextDeep, 3)], [3, genVoc3]])
      }),
      3: byLevel({
        1: fam([[7, at(genVocUp, 3)], [3, at(genContextDeep, 3)]]),
        2: fam([[6, at(genVocUp, 3)], [4, at(genVocUp, 4)]]),
        3: fam([[9, at(genVocUp, 4)]])
      }),
      4: byLevel({
        1: fam([[9, at(genVocUp, 4)]]),
        2: fam([[7, at(genVocUp, 4)], [3, at(genVocUp, 5)]]),
        3: fam([[9, at(genVocUp, 5)]])
      }),
      5: byLevel({
        1: fam([[9, at(genVocUp, 5)]]),
        2: fam([[8, at(genVocUp, 5)], [3, at(genVocUp, 6)]]),
        3: fam([[9, at(genVocUp, 6)]])
      })
    },
    sto: {
      0: byLevel({
        1: fam([[5, dm(at(genStory, 1), LIT_D)], [4, dm(at(genInfo, 1), INF_D)]]),
        2: fam([[4, dm(at(genStory, 1), LIT_D)], [4, dm(at(genInfo, 1), INF_D)], [3, dm(at(genLitSkill, 1), LIT_D)]]),
        3: fam([[4, dm(at(genStory, 2), LIT_D)], [4, dm(at(genInfo, 2), INF_D)], [3, dm(at(genLitSkill, 2), LIT_D)]])
      }),
      2: byLevel({
        1: fam([[4, dm(at(genStory, 2), LIT_D)], [4, dm(at(genInfo, 2), INF_D)], [3, dm(at(genLitSkill, 2), LIT_D)], [2, dm(at(genPoem, 2), LIT_D)], [2, dm(at(genTextFeature, 2), INF_D)]]),
        2: fam([[3, dm(at(genStory, 3), LIT_D)], [4, dm(at(genInfo, 3), INF_D)], [3, dm(at(genLitSkill, 3), LIT_D)], [2, dm(at(genPoem, 3), LIT_D)], [2, dm(at(genTextFeature, 3), INF_D)], [3, genSto3]]),
        3: fam([[5, at(genStoryUp, 3)], [3, dm(at(genInfo, 3), INF_D)], [3, genSto3]])
      }),
      3: byLevel({
        1: fam([[7, at(genStoryUp, 3)], [3, dm(at(genLitSkill, 3), LIT_D)]]),
        2: fam([[6, at(genStoryUp, 3)], [4, at(genStoryUp, 4)]]),
        3: fam([[9, at(genStoryUp, 4)]])
      }),
      4: byLevel({
        1: fam([[9, at(genStoryUp, 4)]]),
        2: fam([[7, at(genStoryUp, 4)], [3, at(genStoryUp, 5)]]),
        3: fam([[9, at(genStoryUp, 5)]])
      }),
      5: byLevel({
        1: fam([[9, at(genStoryUp, 5)]]),
        2: fam([[8, at(genStoryUp, 5)], [3, at(genStoryUp, 6)]]),
        3: fam([[9, at(genStoryUp, 6)]])
      })
    }
  };
  WORLDS.forEach((w) => {
    const g1 = w.gen;
    w.gen = function(L) {
      const g = curGrade();
      if (g === 1) return g1(L);
      const gm = GRADE_GENS[w.id];
      if (gm && gm[g]) return gm[g](L);
      if (g >= 3 && gm && gm[2]) return gm[2](L);
      return g1(L);
    };
  });
  const W_META_UP = {
    num: {
      skill: "Place value, fractions & decimals",
      domain: "Number and Operations",
      gse: "Numerical Reasoning strand, grades 3-5 (3.NR, 4.NR, 5.NR)"
    },
    ops: {
      skill: "Multiply, divide & problem solving",
      domain: "Number and Operations",
      gse: "Numerical Reasoning strand, grades 3-5 (3.NR, 4.NR, 5.NR)"
    },
    pat: {
      skill: "Rules, expressions & first algebra",
      domain: "Algebra and Algebraic Thinking",
      gse: "Patterning and Algebraic Reasoning strand, grades 3-5 (3.PAR, 4.PAR, 5.PAR)"
    },
    shp: {
      skill: "Angles, polygons & the coordinate plane",
      domain: "Geometry",
      gse: "Geometric and Spatial Reasoning strand, grades 3-5 (3.GSR, 4.GSR, 5.GSR)"
    },
    mea: {
      skill: "Elapsed time, area, data & volume",
      domain: "Measurement and Data",
      gse: "Measurement and Data Reasoning strand, grades 3-5; area, perimeter and volume sit under 3-5.GSR in Georgia"
    },
    snd: {
      skill: "Syllables & how long words break apart",
      domain: "Phonics",
      gse: "Foundations strand, grades 3-5: word analysis and fluency"
    },
    phn: {
      skill: "Prefixes, suffixes & word roots",
      domain: "Vocabulary",
      gse: "Language & Vocabulary strand, grades 3-5: morphology"
    },
    sgt: {
      skill: "Tricky words & spelling that matters",
      domain: "Vocabulary",
      gse: "Language & Vocabulary strand, grades 3-5: conventions and spelling"
    },
    voc: {
      skill: "Context clues & figurative language",
      domain: "Vocabulary",
      gse: "Language & Vocabulary strand, grades 3-5"
    },
    sto: {
      skill: "Deep reading: fiction & nonfiction",
      domain: "Comprehension: Literature and Informational Text",
      gse: "Texts strand, grades 3-5: literature and informational text"
    }
  };
  function wSkill(w) {
    return curGrade() >= 3 && W_META_UP[w.id] ? W_META_UP[w.id].skill : w.skill;
  }
  function wDomain(w) {
    return curGrade() >= 3 && W_META_UP[w.id] ? W_META_UP[w.id].domain : w.domain;
  }
  function wGse(w) {
    return curGrade() >= 3 && W_META_UP[w.id] ? W_META_UP[w.id].gse : w.gse;
  }
  const QPM = 8;
  function worldById(id) {
    return WORLDS.find((w) => w.id === id);
  }
  function qKey(Q) {
    const stem = String(Q.text || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
    const key = (Q.choices || []).filter((c) => c.correct).map((c) => String(c.label).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().toLowerCase()).join("~");
    const full = stem + "||" + key;
    return full.length <= 120 ? full : "#" + fnv1a(full) + ":" + full.slice(0, 48);
  }
  function fnv1a(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }
  const LADDER_WIN = 8, LADDER_UP = 7, LADDER_DOWN = 2;
  function ladderRecord(worldId, correct) {
    if (!S.ladder) S.ladder = {};
    const h = (S.ladder[worldId] || []).concat(correct ? 1 : 0).slice(-LADDER_WIN);
    S.ladder[worldId] = h;
    if (h.length < LADDER_WIN) return null;
    const hits = h.reduce((n, x) => n + x, 0);
    if (hits >= LADDER_UP) {
      S.ladder[worldId] = [];
      return "up";
    }
    if (hits <= LADDER_DOWN) {
      S.ladder[worldId] = [];
      return "down";
    }
    return null;
  }
  function seenDay() {
    const t = todayStr();
    if (!S.seenDay || S.seenDay.date !== t) S.seenDay = { date: t, keys: [] };
    return S.seenDay;
  }
  function seenToday(k) {
    return seenDay().keys.indexOf(k) >= 0;
  }
  function markSeen(k) {
    const d = seenDay();
    if (d.keys.indexOf(k) < 0) d.keys.push(k);
    if (d.keys.length > 6e3) d.keys.splice(0, d.keys.length - 6e3);
  }
  function freshQ(gen, L, fallback) {
    let Q = null, first = null;
    for (let tries = 0; tries < 60; tries++) {
      let c = null;
      try {
        c = gen(L);
      } catch (e) {
        try {
          c = gen(2);
        } catch (e2) {
          c = fallback ? fallback() : null;
        }
      }
      if (!c) continue;
      if (!first) first = c;
      if (!seenToday(qKey(c))) {
        Q = c;
        break;
      }
    }
    if (!Q) {
      const neighbors = [L + 1, L - 1, L + 2].filter((x) => x >= 1 && x <= 3 && x !== L);
      outer:
        for (const NL of neighbors) {
          for (let tries = 0; tries < 40; tries++) {
            let c = null;
            try {
              c = gen(NL);
            } catch (e) {
              c = null;
            }
            if (c && !seenToday(qKey(c))) {
              Q = c;
              break outer;
            }
          }
        }
    }
    if (!Q && S.grade != null && S.grade > 0) {
      const keep = S.grade;
      S.grade = keep - 1;
      outer2:
        for (const NL of [L, Math.min(3, L + 1), Math.max(1, L - 1)]) {
          for (let tries = 0; tries < 40; tries++) {
            let c = null;
            try {
              c = gen(NL);
            } catch (e) {
              c = null;
            }
            if (c && !seenToday(qKey(c))) {
              Q = c;
              break outer2;
            }
          }
        }
      S.grade = keep;
    }
    if (!Q) Q = first || (fallback ? fallback() : genOps(1));
    markSeen(qKey(Q));
    return Q;
  }
  function mgStarPts(R) {
    let p = "";
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? R * 0.45 : R;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      p += (i ? "L" : "M") + (r * Math.cos(a)).toFixed(1) + " " + (r * Math.sin(a)).toFixed(1);
    }
    return p + "Z";
  }
  function mgFigSVG(f, px, pal) {
    px = px || 70;
    pal = pal || {};
    const fill = f.fill ? pal.on || "#2F6BFF" : pal.off || "#FFFFFF", st = pal.line || "#17233B";
    const n = Math.min(4, f.count || 1), base = 34 * (f.size || 1) * (n > 1 ? n >= 4 ? 0.42 : 0.55 : 1);
    let inner = "";
    for (let i = 0; i < n; i++) {
      const dx = (i - (n - 1) / 2) * (n > 1 ? n >= 4 ? 25 : 34 : 0);
      let shp = "";
      const h = base / 2;
      if (f.sh === "cir") shp = '<circle cx="0" cy="0" r="'.concat(h, '"/>');
      else if (f.sh === "sq") shp = '<rect x="'.concat(-h, '" y="').concat(-h, '" width="').concat(base, '" height="').concat(base, '"/>');
      else if (f.sh === "tri") shp = '<path d="M0 '.concat(-h, " L").concat(h, " ").concat(h, " L").concat(-h, " ").concat(h, ' Z"/>');
      else if (f.sh === "dia") shp = '<path d="M0 '.concat(-h, " L").concat(h, " 0 L0 ").concat(h, " L").concat(-h, ' 0 Z"/>');
      else shp = '<path d="'.concat(mgStarPts(h * 1.05), '"/>');
      inner += '<g transform="translate('.concat(dx, " 0) rotate(").concat(f.rot || 0, ')" fill="').concat(fill, '" stroke="').concat(st, '" stroke-width="3.4" stroke-linejoin="round">').concat(shp, "</g>");
    }
    return '<svg viewBox="-52 -52 104 104" width="'.concat(px, '" height="').concat(px, '" aria-hidden="true">').concat(inner, "</svg>");
  }
  const mgCellStyle = "background:#fff;border:2px solid var(--line);border-radius:12px;width:86px;height:86px;display:flex;align-items:center;justify-content:center";
  function mgMatrixVisual(A, B, C) {
    return '<div style="display:grid;grid-template-columns:repeat(2,86px);gap:8px;justify-content:center;margin:4px 0">' + '<div style="'.concat(mgCellStyle, '">').concat(mgFigSVG(A, 72), '</div><div style="').concat(mgCellStyle, '">').concat(mgFigSVG(B, 72), "</div>") + '<div style="'.concat(mgCellStyle, '">').concat(mgFigSVG(C, 72), '</div><div style="').concat(mgCellStyle, ';font:900 40px system-ui;color:var(--math)">?</div></div>');
  }
  function mgTransforms(g) {
    const t = [
      { k: "size", f: (x) => ({ ...x, size: x.size === 1 ? 0.65 : 1 }) },
      { k: "fill", f: (x) => ({ ...x, fill: x.fill ? 0 : 1 }) },
      { k: "count", f: (x) => ({ ...x, count: (x.count || 1) >= 3 ? 1 : (x.count || 1) + 1 }) }
    ];
    if (g >= 2) t.push({ k: "rot", f: (x) => ({ ...x, rot: ((x.rot || 0) + 90) % 360 }) });
    return t;
  }
  const GYMSH = ["cir", "sq", "tri", "dia", "star"];
  function mgOther(list, not) {
    const c = list.filter((x) => x !== not);
    return c[rint(0, c.length - 1)];
  }
  function mgMatrixQ(g) {
    const trs = mgTransforms(g);
    const t1 = trs[rint(0, trs.length - 1)];
    const two = g >= 4 && Math.random() < 0.6;
    let t2 = null;
    if (two) {
      const rest = trs.filter((x) => x.k !== t1.k);
      t2 = rest[rint(0, rest.length - 1)];
    }
    const rotOn = t1.k === "rot" || t2 && t2.k === "rot";
    const shapes = rotOn ? ["tri"] : GYMSH;
    const A = { sh: shapes[rint(0, shapes.length - 1)], fill: rint(0, 1), rot: 0, size: 1, count: 1 };
    const C = { ...A };
    if (rotOn) C.fill = A.fill ? 0 : 1;
    else C.sh = mgOther(shapes, A.sh);
    const T = (x) => t2 ? t2.f(t1.f(x)) : t1.f(x);
    const B = T(A), D = T(C);
    const opts = [D, { ...C }, T(D), (trs.filter((x) => x.k !== t1.k)[0] || t1).f({ ...C })];
    const seen = {}, clean = [];
    opts.forEach((o) => {
      const k = mgVisKey(o);
      if (!seen[k]) {
        seen[k] = 1;
        clean.push(o);
      }
    });
    let mguard = 0;
    while (clean.length < 4 && mguard++ < 80) {
      const alt = { ...D };
      const roll = rint(0, 2);
      if (roll === 0) alt.sh = mgOther(GYMSH, alt.sh);
      else if (roll === 1) alt.fill = alt.fill ? 0 : 1;
      else alt.count = rint(1, 3);
      const k = mgVisKey(alt);
      if (!seen[k]) {
        seen[k] = 1;
        clean.push(alt);
      }
    }
    const shuf = shuffle(clean.slice(0, 4));
    return {
      text: "The top two pictures follow a secret rule. Which picture finishes the bottom pair?",
      visual: mgMatrixVisual(A, B, C),
      choices: shuf.map((o) => ({ html: 1, label: mgFigSVG(o, 64) })),
      key: shuf.findIndex((o) => mgVisKey(o) === mgVisKey(D)),
      why: "The top pictures change the same way the bottom pictures must.",
      say: "The top two pictures follow a secret rule. Find how the first picture changes into the second. Now pick the picture that finishes the bottom pair the same way."
    };
  }
  function mgOddQ(g) {
    const attrs = g >= 2 ? ["sh", "fill", "size", "count"] : ["sh", "fill", "size"];
    const a = attrs[rint(0, attrs.length - 1)];
    const s1 = GYMSH[rint(0, 4)], s2 = mgOther(GYMSH, s1);
    const F = (sh, fill, size, count) => ({ sh, fill, rot: 0, size, count });
    let figs;
    if (a === "sh") figs = [F(s1, 1, 1, 1), F(s1, 1, 0.75, 1), F(s1, 0, 1, 1), F(s2, 0, 0.75, 1)];
    else if (a === "fill") figs = [F(s1, 1, 1, 1), F(s2, 1, 1, 1), F(s1, 1, 0.75, 1), F(s2, 0, 0.75, 1)];
    else if (a === "size") figs = [F(s1, 1, 1, 1), F(s2, 1, 1, 1), F(s1, 0, 1, 1), F(s2, 0, 0.6, 1)];
    else figs = [F(s1, 1, 1, 2), F(s2, 1, 1, 2), F(s1, 1, 0.75, 2), F(s2, 1, 0.75, 3)];
    const shuf = shuffle(figs.map((f, i) => ({ f, odd: i === 3 })));
    return {
      text: "Which one does not belong?",
      visual: "",
      choices: shuf.map((o) => ({ html: 1, label: mgFigSVG(o.f, 64) })),
      key: shuf.findIndex((o) => o.odd),
      why: "Three of them match one rule. One breaks it.",
      say: "Look at the four pictures. Three of them go together. Which one does not belong?"
    };
  }
  const GYMVB = {
    k1: [
      ["PUPPY", "DOG", "KITTEN", ["cat", "mouse", "milk", "tail"], 0],
      ["HAND", "GLOVE", "HEAD", ["hat", "sock", "arm", "door"], 0],
      ["BIRD", "NEST", "BEE", ["hive", "wing", "sky", "flower"], 0],
      ["DAY", "SUN", "NIGHT", ["moon", "cloud", "rain", "bed"], 0],
      ["BIG", "SMALL", "HOT", ["cold", "warm", "fire", "summer"], 0],
      ["COW", "CALF", "CAT", ["kitten", "puppy", "cub", "chick"], 0],
      ["CAR", "ROAD", "BOAT", ["water", "garage", "sky", "street"], 0],
      ["UP", "DOWN", "IN", ["out", "over", "around", "under"], 0],
      ["SOCK", "FOOT", "MITTEN", ["hand", "ear", "snow", "thumb"], 0],
      ["HAPPY", "SMILE", "SAD", ["cry", "laugh", "jump", "sing"], 0],
      ["FISH", "WATER", "BIRD", ["sky", "cave", "sea", "dirt"], 0]
    ],
    g23: [
      ["AUTHOR", "BOOK", "PAINTER", ["painting", "brush", "museum", "color"], 0],
      ["CAPTAIN", "SHIP", "PILOT", ["airplane", "train", "ocean", "wing"], 0],
      ["BRANCH", "TREE", "PETAL", ["flower", "leaf", "root", "garden"], 0],
      ["FREEZING", "COLD", "BOILING", ["hot", "wet", "soup", "icy"], 0],
      ["KITTEN", "CAT", "TADPOLE", ["frog", "fish", "pond", "turtle"], 0],
      ["FINGER", "HAND", "TOE", ["foot", "shoe", "leg", "nail"], 0],
      ["WHISPER", "QUIET", "SHOUT", ["loud", "angry", "mouth", "echo"], 0],
      ["TEACHER", "SCHOOL", "DOCTOR", ["hospital", "apple", "book", "recess"], 0],
      ["WHEEL", "BICYCLE", "SAIL", ["boat", "wind", "car", "lake"], 0],
      ["SECOND", "MINUTE", "MINUTE", ["hour", "clock", "day", "watch"], 0],
      ["BEE", "HONEY", "COW", ["milk", "grass", "barn", "horn"], 0]
    ],
    g45: [
      ["DROUGHT", "RAIN", "FAMINE", ["food", "desert", "money", "land"], 0],
      ["LETTER", "WORD", "WORD", ["sentence", "alphabet", "sound", "page"], 0],
      ["GLACIER", "ICE", "DUNE", ["sand", "snow", "rock", "wave"], 0],
      ["VISIBLE", "SEE", "AUDIBLE", ["hear", "taste", "touch", "smell"], 0],
      ["SCULPTOR", "STATUE", "POET", ["poem", "pen", "rhyme", "song"], 0],
      ["THERMOMETER", "TEMPERATURE", "SCALE", ["weight", "music", "fish", "number"], 0],
      ["OPTIMIST", "HOPEFUL", "PESSIMIST", ["gloomy", "happy", "careful", "brave"], 0],
      ["SCARCE", "PLENTIFUL", "ANCIENT", ["modern", "old", "ruined", "historic"], 0],
      ["CHAPTER", "NOVEL", "VERSE", ["poem", "sentence", "title", "author"], 0],
      ["REVEAL", "CONCEAL", "EXPAND", ["shrink", "grow", "explode", "stretch"], 0],
      ["FLOCK", "BIRDS", "SCHOOL", ["fish", "books", "desks", "bells"], 0],
      ["GENEROUS", "STINGY", "HUMBLE", ["boastful", "quiet", "poor", "kind"], 0]
    ]
  };
  function mgVerbalQ(g) {
    const band = g <= 1 ? "k1" : g <= 3 ? "g23" : "g45";
    const bank = GYMVB[band];
    const U = gymUsed();
    let pick2, tries = 0;
    do {
      pick2 = rint(0, bank.length - 1);
      tries++;
    } while (U[band + pick2] && tries < 30);
    U[band + pick2] = 1;
    const [a, b, c, opts, ki] = bank[pick2];
    const order = shuffle(opts.map((w, i) => ({ w, ok: i === ki })));
    return {
      text: "<b>".concat(a, "</b> goes with <b>").concat(b, "</b> the way <b>").concat(c, "</b> goes with&hellip;"),
      visual: "",
      oneCol: false,
      choices: order.map((o) => ({ label: o.w })),
      key: order.findIndex((o) => o.ok),
      why: "".concat(a, " and ").concat(b, " fit together the same way."),
      say: "".concat(a, " goes with ").concat(b, ", the way ").concat(c, " goes with... The choices are: ").concat(order.map((o) => o.w).join(", "), ".")
    };
  }
  function mgNumQ(g) {
    let seq = [], key, why = "The numbers change by the same rule each time.";
    const grow = (st, fn, n) => {
      let v = st;
      for (let i = 0; i < n; i++) {
        seq.push(v);
        v = fn(v, i);
      }
      key = v;
    };
    if (g <= 0) {
      const st = rint(1, 5);
      grow(st, (v) => v + 1, 4);
    } else if (g === 1) {
      const d = [2, 5, 10][rint(0, 2)];
      grow(d * rint(1, 3), (v) => v + d, 4);
    } else if (g === 2) {
      const d = [3, 4, -2][rint(0, 2)];
      grow(d > 0 ? rint(2, 9) : rint(12, 20), (v) => v + d, 4);
    } else if (g === 3) {
      const m = rint(0, 2);
      if (m === 0) grow(rint(2, 4), (v) => v * 2, 4);
      else if (m === 1) grow(rint(3, 9), (v) => v + 7, 4);
      else grow(rint(2, 6), (v, i) => v + (i % 2 ? 5 : 2), 5);
    } else if (g === 4) {
      const m = rint(0, 2);
      if (m === 0) grow(rint(2, 3), (v) => v * 3, 4);
      else if (m === 1) {
        for (let i = 1; i <= 4; i++) seq.push(i * i);
        key = 25;
        why = "They are the square numbers.";
      } else {
        const d = rint(6, 9);
        grow(rint(4, 9), (v) => v + d, 4);
      }
    } else {
      const m = rint(0, 2);
      if (m === 0) grow(rint(1, 3), (v) => v * 2 + 1, 4);
      else if (m === 1) {
        let t = 0;
        for (let i = 1; i <= 4; i++) {
          t += i;
          seq.push(t);
        }
        key = 15;
        why = "Each step adds one more than the last.";
      } else grow(rint(60, 90), (v) => v - 7, 4);
    }
    const opts = {};
    opts[key] = 1;
    const cands = [key + 1, key - 1, key + 2, seq[seq.length - 1], key + 5, key - 2];
    const list = [key];
    cands.forEach((c) => {
      if (list.length < 4 && !opts[c] && c >= 0) {
        opts[c] = 1;
        list.push(c);
      }
    });
    const order = shuffle(list);
    return {
      text: 'What number comes next?<br><b style="font-size:26px;letter-spacing:2px">'.concat(seq.join(", "), ", &hellip;</b>"),
      visual: "",
      oneCol: false,
      choices: order.map((n) => ({ label: String(n) })),
      key: order.indexOf(key),
      why,
      say: "What number comes next? ".concat(seq.join(", "), ", and then what?")
    };
  }
  function mgHoleKey(hs) {
    return hs.map((h) => h[0] + "," + h[1]).sort().join(" ");
  }
  function mgSheetSVG(holes, opts) {
    opts = opts || {};
    const px = opts.px || 76, W = 100;
    const x0 = opts.half === "v" ? 0 : 0, w = opts.half === "v" ? 50 : opts.half === "vh" ? 50 : 100;
    const h = opts.half === "h" ? 50 : opts.half === "vh" ? 50 : 100;
    let inner = '<rect x="0.5" y="0.5" width="'.concat(w - 1, '" height="').concat(h - 1, '" rx="5" fill="#fff" stroke="#17233B" stroke-width="2.6"/>');
    if (opts.foldLine === "v" || opts.foldLine === "vh") inner += '<line x1="50" y1="1" x2="50" y2="'.concat(h - 1, '" stroke="#2F6BFF" stroke-width="2.2" stroke-dasharray="5 4"/>');
    if (opts.foldLine === "h" || opts.foldLine === "vh") inner += '<line x1="1" y1="50" x2="'.concat(w - 1, '" y2="50" stroke="#2F6BFF" stroke-width="2.2" stroke-dasharray="5 4"/>');
    if (opts.arrow === "v") inner += '<path d="M80 50 L58 50" stroke="#2F6BFF" stroke-width="2.6" fill="none" marker-end="url(#mgArrow)"/>';
    if (opts.arrow === "h") inner += '<path d="M50 80 L50 58" stroke="#2F6BFF" stroke-width="2.6" fill="none" marker-end="url(#mgArrow)"/>';
    if (opts.arrow === "vh") inner += '<path d="M78 72 L58 52" stroke="#2F6BFF" stroke-width="2.6" fill="none" marker-end="url(#mgArrow)"/>';
    (holes || []).forEach((p) => {
      inner += '<circle cx="'.concat(12.5 + 25 * p[0], '" cy="').concat(12.5 + 25 * p[1], '" r="7" fill="#17233B"/>');
    });
    const vb = "0 0 ".concat(opts.half === "v" || opts.half === "vh" ? 100 : 100, " 100");
    return '<svg viewBox="'.concat(vb, '" width="').concat(px, '" height="').concat(px, '" aria-hidden="true">') + '<defs><marker id="mgArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">' + '<path d="M0 0 L6 3 L0 6 z" fill="#2F6BFF"/></marker></defs>'.concat(inner, "</svg>");
  }
  function mgFoldQ(g) {
    const two = g >= 4;
    const axis = two ? "vh" : Math.random() < 0.5 ? "v" : "h";
    const npunch = !two && g >= 2 && Math.random() < 0.5 ? 2 : 1;
    const spots = [];
    for (let c = 0; c < (axis === "h" ? 4 : 2); c++) for (let r = 0; r < (axis === "v" ? 4 : 2); r++) spots.push([c, r]);
    const punches = shuffle(spots).slice(0, npunch);
    const mirV = (p) => [3 - p[0], p[1]], mirH = (p) => [p[0], 3 - p[1]];
    let key = [];
    punches.forEach((p) => {
      if (axis === "v") key.push(p, mirV(p));
      else if (axis === "h") key.push(p, mirH(p));
      else key.push(p, mirV(p), mirH(p), mirV(mirH(p)));
    });
    const uniq = (a) => {
      const s2 = {}, o = [];
      a.forEach((p) => {
        const k = p[0] + "," + p[1];
        if (!s2[k]) {
          s2[k] = 1;
          o.push(p);
        }
      });
      return o;
    };
    key = uniq(key);
    const cands = [key];
    cands.push(uniq(punches.slice()));
    cands.push(uniq(punches.concat(punches.map(axis === "h" ? mirV : mirH))));
    const shifted = key.map((p, i) => i === 0 ? [Math.min(3, (p[0] + 1) % 4), p[1]] : p);
    cands.push(uniq(shifted));
    cands.push(uniq(key.concat([[rint(0, 3), rint(0, 3)]])));
    const seen = {}, opts = [];
    cands.forEach((c) => {
      const k = mgHoleKey(c);
      if (!seen[k] && c.length) {
        seen[k] = 1;
        opts.push(c);
      }
    });
    let guard = 0;
    while (opts.length < 4 && guard++ < 60) {
      const c = uniq(key.map((p) => Math.random() < 0.4 ? [rint(0, 3), rint(0, 3)] : p));
      const k = mgHoleKey(c);
      if (!seen[k]) {
        seen[k] = 1;
        opts.push(c);
      }
    }
    const shuf = shuffle(opts.slice(0, 4));
    const cellS = "background:#fff;border:2px solid var(--line);border-radius:12px;padding:5px;display:flex;align-items:center;justify-content:center";
    const arrowS = "display:flex;align-items:center;font:900 22px system-ui;color:var(--math)";
    const visual = '<div style="display:flex;gap:7px;align-items:center;justify-content:center;flex-wrap:wrap;margin:4px 0">' + '<div style="'.concat(cellS, '">').concat(mgSheetSVG([], { px: 66, foldLine: axis, arrow: axis }), "</div>") + '<div style="'.concat(arrowS, '">&#8594;</div>') + '<div style="'.concat(cellS, '">').concat(mgSheetSVG(punches, { px: 66, half: axis, foldLine: axis }), "</div>") + '<div style="'.concat(arrowS, '">&#8594;</div>') + '<div style="'.concat(cellS, ';width:76px;height:76px;font:900 32px system-ui;color:var(--math)">?</div></div>');
    return {
      text: "The paper is folded, then " + (npunch > 1 ? "holes are" : "a hole is") + " punched through. Which picture shows the paper opened back up?",
      visual,
      choices: shuf.map((o) => ({ html: 1, label: mgSheetSVG(o, { px: 66 }) })),
      key: shuf.findIndex((o) => mgHoleKey(o) === mgHoleKey(key)),
      why: "A punch goes through every layer, so each fold makes a matching hole on the other side.",
      say: "The paper is folded, and then punched. Remember, the hole goes through every layer. Which picture shows the paper opened back up?"
    };
  }
  function mgVisKey(f) {
    const sh = f.sh, rot = f.rot || 0;
    const r = sh === "cir" ? 0 : sh === "sq" || sh === "dia" ? rot % 90 : rot % 360;
    return [sh, f.fill ? 1 : 0, (f.size || 1).toFixed(2), Math.min(4, f.count || 1), r].join("|");
  }
  function mgSeriesRules(g) {
    const r = [
      { k: "count", sh: 1, f: (x, i) => ({ ...x, count: Math.min(4, 1 + i) }) },
      { k: "fill", sh: 1, f: (x, i) => ({ ...x, fill: i % 2 ? 0 : 1 }) },
      { k: "size", sh: 1, f: (x, i) => ({ ...x, size: [1, 0.8, 0.6, 0.4, 0.3][i] }) }
    ];
    if (g >= 2) {
      r.push({ k: "rot", tri: 1, f: (x, i) => ({ ...x, sh: "tri", rot: i * 90 % 360 }) });
      r.push({ k: "cyc", f: (x, i) => ({ ...x, sh: ["cir", "sq", "tri"][i % 3] }) });
    }
    if (g >= 4) {
      r.push({ k: "rotfill", tri: 1, f: (x, i) => ({ ...x, sh: "tri", rot: i * 90 % 360, fill: i % 2 ? 0 : 1 }) });
      r.push({ k: "countfill", f: (x, i) => ({ ...x, count: Math.min(4, 1 + i), fill: i % 2 ? 0 : 1 }) });
    }
    return r;
  }
  function mgSeriesQ(g) {
    const rules = mgSeriesRules(g);
    const R = rules[rint(0, rules.length - 1)];
    const base = { sh: R.tri ? "tri" : GYMSH[rint(0, 4)], fill: 1, rot: 0, size: 1, count: 1 };
    const step = (i) => R.f(base, i);
    const shown = [step(0), step(1), step(2)];
    const ans = step(3);
    const seen = {}, opts = [ans];
    seen[mgVisKey(ans)] = 1;
    const add = (c) => {
      const k = mgVisKey(c);
      if (opts.length < 4 && !seen[k]) {
        seen[k] = 1;
        opts.push(c);
      }
    };
    [step(4), step(2), step(1), { ...ans, fill: ans.fill ? 0 : 1 }, { ...ans, sh: mgOther(GYMSH, ans.sh) }].forEach(add);
    let sguard = 0;
    while (opts.length < 4 && sguard++ < 80) {
      const c = { ...ans }, roll = rint(0, 3);
      if (roll === 0) c.sh = mgOther(GYMSH, c.sh);
      else if (roll === 1) c.fill = c.fill ? 0 : 1;
      else if (roll === 2) c.count = rint(1, 4);
      else c.size = [1, 0.8, 0.6, 0.4][rint(0, 3)];
      add(c);
    }
    const shuf = shuffle(opts);
    const cellS = "background:#fff;border:2px solid var(--line);border-radius:12px;width:74px;height:74px;display:flex;align-items:center;justify-content:center";
    const visual = '<div style="display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin:4px 0">' + shown.map((f) => '<div style="'.concat(cellS, '">').concat(mgFigSVG(f, 62), "</div>")).join("") + '<div style="'.concat(cellS, ';font:900 32px system-ui;color:var(--math)">?</div></div>');
    return {
      text: "These pictures follow a pattern. Which one comes next?",
      visual,
      choices: shuf.map((o) => ({ html: 1, label: mgFigSVG(o, 62) })),
      key: shuf.findIndex((o) => mgVisKey(o) === mgVisKey(ans)),
      why: "Each picture changes the same way as the one before it.",
      say: "These pictures follow a pattern. Look at how each one changes into the next. Which picture comes next?"
    };
  }
  let GYM_USED_FREE = {}, GYM_USED_OVERRIDE = null;
  function gymUsed() {
    if (GYM_USED_OVERRIDE) return GYM_USED_OVERRIDE;
    if (typeof GYM !== "undefined" && GYM && GYM.used) return GYM.used;
    if (Object.keys(GYM_USED_FREE).length > 40) GYM_USED_FREE = {};
    return GYM_USED_FREE;
  }
  function mgMake(ty, g) {
    return ty === "mx" ? mgMatrixQ(g) : ty === "odd" ? mgOddQ(g) : ty === "vb" ? mgVerbalQ(g) : ty === "num" ? mgNumQ(g) : ty === "ser" ? mgSeriesQ(g) : mgFoldQ(g);
  }
  const TEST_MODES = {
    all: {
      name: "All formats",
      note: "A balanced mix of every puzzle type.",
      mix: ["mx", "vb", "num", "ser", "odd", "fold", "vb", "mx"]
    },
    cogat: {
      name: "CogAT® style",
      note: "Verbal, quantitative and nonverbal, the three batteries in even thirds.",
      mix: ["vb", "vb", "vb", "num", "num", "mx", "ser", "fold"]
    },
    olsat: {
      name: "OLSAT® style",
      note: "Verbal reasoning weighted, with figural and quantitative alongside.",
      mix: ["vb", "vb", "vb", "vb", "ser", "mx", "num", "odd"]
    },
    nnat: {
      name: "NNAT® style",
      note: "Entirely nonverbal: patterns, analogies, series and paper folding.",
      mix: ["mx", "mx", "odd", "odd", "ser", "ser", "fold", "fold"]
    }
  };
  const TEST_MODE_DISCLAIMER = "CogAT is a registered trademark of Riverside Insights. OLSAT and NNAT are registered trademarks of Pearson Education. The Gifted League is an independent study aid and is not affiliated with, sponsored by, or endorsed by these companies.";
  function testMode() {
    return TEST_MODES[S.tmode] ? S.tmode : "all";
  }
  function parentSetTestMode(m) {
    S.tmode = m;
    save();
    renderParent();
  }
  var WIDEAPI = {};
  (function() {
    let KT = "";
    const GIRL = ["Maya", "Amara", "Zuri", "Nia", "Ivy", "Lena", "Priya", "Sofia", "Hana", "Ada", "Ruth", "Imani"];
    const BOY = ["Noah", "Leo", "Eli", "Omar", "Kofi", "Mateo", "Jalen", "Chidi", "Diego", "Tobe", "Kai", "Lucas"];
    const NM = GIRL.concat(BOY);
    const cap2 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const some = (a, n) => shuffle(a).slice(0, n);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const an = (w) => (/^[aeiou]/i.test(w) ? "an " : "a ") + w;
    function mc(text, visual, correct, wrongs, explain, spoken, n) {
      const Q = q(text, visual, choicesFrom(correct, shuffle(wrongs), { n: n || 4 }), explain, spoken);
      return Q.choices.length >= 2 && Q.choices.filter((c) => c.correct).length === 1 ? Q : null;
    }
    function nq(text, visual, v, prefs, lo, hi, suffix, explain, spoken) {
      const ch = numChoices(v, prefs, lo, hi).map((c) => ({ label: c.label + (suffix || ""), correct: c.correct }));
      return q(text, visual, ch, explain, spoken);
    }
    const INK = "#14213D", BLU = "#2B5CE6", FILL = "#DCE9FF";
    const UN = { cm: "centimeters", in: "inches", ft: "feet", m: "meters" };
    const svg = (w, h, body) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h + '" width="' + w + '" height="' + h + '" role="img" aria-hidden="true">' + body + "</svg>";
    const txt = (x, y, s, a) => '<text x="' + x + '" y="' + y + '" text-anchor="' + (a || "middle") + '" font-size="15" font-weight="700" font-family="sans-serif" fill="' + INK + '">' + s + "</text>";
    function rectSvg(w, h, lw, lh) {
      const k = Math.min(150 / w, 90 / h), W = Math.max(46, Math.round(w * k)), H = Math.max(34, Math.round(h * k));
      return svg(W + 90, H + 44, '<rect x="20" y="8" width="' + W + '" height="' + H + '" fill="' + FILL + '" stroke="' + BLU + '" stroke-width="3"/>' + txt(20 + W / 2, H + 30, lw) + txt(28 + W, H / 2 + 13, lh, "start"));
    }
    function gridSvg(r, c) {
      const s = Math.min(24, Math.floor(200 / c));
      let b = "";
      for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) b += '<rect x="' + (4 + j * s) + '" y="' + (4 + i * s) + '" width="' + s + '" height="' + s + '" fill="' + FILL + '" stroke="' + BLU + '" stroke-width="2"/>';
      return svg(c * s + 8, r * s + 8, b);
    }
    function polyPts(n, cx, cy, r) {
      const p = [];
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (n % 2 ? 0 : Math.PI / n) + i * 2 * Math.PI / n;
        p.push((cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1));
      }
      return p.join(" ");
    }
    function shapeRow(list) {
      let b = "";
      list.forEach((s, i) => {
        const x = 30 + i * 58;
        b += s === "rectangle" ? '<rect x="' + (x - 26) + '" y="16" width="52" height="30" fill="' + FILL + '" stroke="' + BLU + '" stroke-width="3"/>' : '<polygon points="' + polyPts(SIDES[s], x, 31, s === "square" ? 27 : 24) + '" fill="' + FILL + '" stroke="' + BLU + '" stroke-width="3"/>';
      });
      return svg(list.length * 58 + 4, 62, b);
    }
    function lSvg(a, b, c, d, u) {
      const k = Math.min(150 / a, 100 / b), X = 30, Y = 22, A = a * k, B = b * k, C = c * k, D = d * k;
      const p = [[X, Y], [X + A - C, Y], [X + A - C, Y + D], [X + A, Y + D], [X + A, Y + B], [X, Y + B]].map((z) => z[0].toFixed(1) + "," + z[1].toFixed(1)).join(" ");
      return svg(A + 84, B + 50, '<polygon points="' + p + '" fill="' + FILL + '" stroke="' + BLU + '" stroke-width="3"/>' + txt(X + A / 2, Y + B + 18, a + " " + u) + txt(X - 6, Y + B / 2 + 5, b, "end") + txt(X + (A - C) / 2, Y - 6, a - c) + txt(X + A - C / 2, Y + D - 6, c) + txt(X + A + 6, Y + D + (B - D) / 2 + 5, b - d, "start"));
    }
    function coordSvg(pts) {
      const s = 20, o = 24, n = 9;
      let b = "";
      for (let i = 0; i <= n; i++) {
        b += '<line x1="' + (o + i * s) + '" y1="6" x2="' + (o + i * s) + '" y2="' + (6 + n * s) + '" stroke="#B9C6E4" stroke-width="1"/><line x1="' + o + '" y1="' + (6 + i * s) + '" x2="' + (o + n * s) + '" y2="' + (6 + i * s) + '" stroke="#B9C6E4" stroke-width="1"/>';
        b += '<text x="' + (o + i * s) + '" y="' + (22 + n * s) + '" text-anchor="middle" font-size="11" font-family="sans-serif" fill="' + INK + '">' + i + "</text>";
        if (i) b += '<text x="' + (o - 7) + '" y="' + (10 + (n - i) * s) + '" text-anchor="end" font-size="11" font-family="sans-serif" fill="' + INK + '">' + i + "</text>";
      }
      b += '<line x1="' + o + '" y1="6" x2="' + o + '" y2="' + (6 + n * s) + '" stroke="' + INK + '" stroke-width="2"/><line x1="' + o + '" y1="' + (6 + n * s) + '" x2="' + (o + n * s) + '" y2="' + (6 + n * s) + '" stroke="' + INK + '" stroke-width="2"/>';
      pts.forEach((p) => {
        const x = o + p[0] * s, y = 6 + (n - p[1]) * s;
        b += '<circle cx="' + x + '" cy="' + y + '" r="6" fill="' + BLU + '"/>' + txt(x + 9, p[1] >= n ? y + 19 : y - 8, p[2], "start");
      });
      return svg(o + n * s + 22, n * s + 30, b);
    }
    const SIDES = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6, octagon: 8 };
    const SYM = [["a square", 4], ["a rectangle that is not a square", 2], ["a triangle with three equal sides", 3], ["a regular pentagon", 5], ["a regular hexagon", 6], ["a regular octagon", 8], ["the capital letter A", 1], ["the capital letter H", 2], ["the capital letter F", 0], ["the capital letter X", 2], ["the capital letter T", 1], ["the capital letter Z", 0]];
    function wShp(L, g) {
      const u = pick(["cm", "in", "ft", "m"]), U = UN[u];
      const t = g <= 1 ? pick(["sides", "corners", "find", "find", "most", "cmp"]) : g === 2 ? pick(["sides", "array", "array", "perim", "find", "cmp"]) : g === 3 ? pick(["perim", "perim", "area", "area", "array", "missP", "sym"]) : g === 4 ? pick(["area", "perim", "missA", "missP", "lshape", "angle", "angle", "kind", "sym"]) : pick(["vol", "vol", "missV", "lshape", "coord", "coord", "move", "angle", "kind", "quad"]);
      KT = t;
      if (t === "sides" || t === "corners") {
        const word = t === "sides" ? "sides" : "corners", names = Object.keys(SIDES);
        const many2 = g === 0 ? L >= 3 ? 2 : 1 : g === 1 ? L >= 2 ? 2 : 1 : L >= 2 ? 3 : 2;
        let list;
        if (many2 === 1) {
          const s = pick(names.slice(0, g === 0 ? 4 : 6)), n = rint(2, g === 0 ? 3 : 4);
          list = Array(n).fill(s);
        } else list = some(names.slice(0, g === 0 ? 4 : 6), many2).reduce((a, s) => a.concat(Array(g >= 2 && L === 3 ? rint(1, 2) : 1).fill(s)), []);
        const total = list.reduce((a, s) => a + SIDES[s], 0), kinds = [...new Set(list)];
        const parts = kinds.map((s) => {
          const n = list.filter((x) => x === s).length;
          return n === 1 ? an(s) : n + " " + s + "s";
        }), say = parts.length > 2 ? parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1] : parts.join(" and ");
        const why = kinds.map((s) => {
          const n = list.filter((x) => x === s).length;
          return (n === 1 ? cap2(an(s)) + " has " : "Each " + s + " has ") + SIDES[s] + " " + word + (n > 1 ? ", and there are " + n + " of them" : "");
        }).join(". ") + ". Add them up to get " + total + ".";
        return nq(
          "Here " + (list.length === 1 ? "is " : "are ") + say + ". How many " + word + " are there in all?",
          shapeRow(list),
          total,
          [total - 1, total + 1, total + 2, list.length],
          1,
          total + 8,
          "",
          why,
          "Here " + (list.length === 1 ? "is " : "are ") + say + ". How many " + word + " are there in all?"
        );
      }
      if (t === "find" || t === "most") {
        const kinds = some(["triangle", "square", "rectangle", "hexagon", "pentagon"].slice(0, g === 0 ? 3 : 5), g === 0 && L === 1 ? 2 : 3), cnt = some(g === 0 ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6], kinds.length);
        let list = [];
        kinds.forEach((s, i) => {
          for (let j = 0; j < cnt[i]; j++) list.push(s);
        });
        list = shuffle(list);
        if (list.length > 10) return null;
        const vis = shapeRow(list.slice(0, 5)) + (list.length > 5 ? "<br>" + shapeRow(list.slice(5)) : "");
        if (t === "find") {
          const i = rint(0, kinds.length - 1);
          const Q2 = nq(
            "How many " + kinds[i] + "s do you see?",
            vis,
            cnt[i],
            [cnt[(i + 1) % kinds.length], list.length, cnt[i] + 1, cnt[i] - 1],
            0,
            10,
            "",
            "Touch each " + kinds[i] + " as you count. There " + (cnt[i] === 1 ? "is" : "are") + " " + cnt[i] + ". " + cap2(an(kinds[i])) + " has " + SIDES[kinds[i]] + " sides.",
            "How many " + kinds[i] + "s do you see? Touch each one as you count."
          );
          Q2.kx = list.join("");
          return Q2;
        }
        const mx = Math.max.apply(null, cnt), few = rint(0, 1) === 1, key = few ? Math.min.apply(null, cnt) : mx, a = kinds[cnt.indexOf(key)];
        const Q = mc(
          "Which shape do you see the " + (few ? "fewest" : "most") + " of?",
          vis,
          cap2(a),
          kinds.filter((s) => s !== a).map(cap2).concat(["Octagon"]),
          "Count each kind of shape. There " + (key === 1 ? "is " : "are ") + key + " " + a + (key === 1 ? "" : "s") + ", the " + (few ? "fewest" : "most") + ".",
          "Which shape do you see the " + (few ? "fewest" : "most") + " of? Count each kind."
        );
        if (Q) Q.kx = list.join("");
        return Q;
      }
      if (t === "cmp") {
        const two = some(["triangle", "square", "pentagon", "hexagon", "octagon"], 2), a = two[0], b = two[1], da = SIDES[a], db = SIDES[b];
        if (g >= 1 && rint(0, 1)) {
          const d = Math.abs(da - db), hi = da > db ? a : b, lo = da > db ? b : a;
          return nq(
            "How many more sides does " + an(hi) + " have than " + an(lo) + "?",
            shapeRow([hi, lo]),
            d,
            [da + db, d + 1, d - 1, Math.max(da, db)],
            0,
            14,
            "",
            cap2(an(hi)) + " has " + SIDES[hi] + " sides and " + an(lo) + " has " + SIDES[lo] + ". " + SIDES[hi] + " − " + SIDES[lo] + " = " + d + ".",
            "How many more sides does " + an(hi) + " have than " + an(lo) + "?"
          );
        }
        const more = rint(0, 1) === 1, ans = (more ? da > db : da < db) ? a : b;
        return mc(
          "Which shape has " + (more ? "more" : "fewer") + " sides, " + an(a) + " or " + an(b) + "?",
          shapeRow([a, b]),
          cap2(ans),
          [cap2(ans === a ? b : a)],
          cap2(an(a)) + " has " + da + " sides and " + an(b) + " has " + db + " sides. So the " + ans + " has " + (more ? "more" : "fewer") + ".",
          "Which shape has " + (more ? "more" : "fewer") + " sides, " + an(a) + " or " + an(b) + "?",
          2
        );
      }
      if (t === "array") {
        const r = rint(2, g === 2 ? 4 : 6), c = rint(2, g === 2 ? 5 : 9);
        return nq(
          "A rectangle is split into " + r + " rows and " + c + " columns of equal squares. How many squares are there in all?",
          gridSvg(r, c),
          r * c,
          [r + c, r * c - r, r * c + c, r * c - 1],
          2,
          r * c + 12,
          "",
          "There are " + r + " rows with " + c + " squares in each row. " + Array(r).fill(c).join(" + ") + " = " + r * c + ".",
          "A rectangle is split into " + r + " rows and " + c + " columns of equal squares. How many squares are there in all?"
        );
      }
      const top = g <= 2 ? 6 : g === 3 ? L === 1 ? 9 : 12 : L === 1 ? 15 : L === 2 ? 25 : 40;
      if (t === "perim" || t === "area") {
        let w = rint(2, top), h = rint(2, top);
        if (w === h && rint(0, 2)) h = w + rint(1, 3);
        if (h > w) {
          const z = w;
          w = h;
          h = z;
        }
        const sq = w === h, shape = sq ? "A square has sides that are " + w + " " + u + " long" : "A rectangle is " + w + " " + u + " long and " + h + " " + u + " wide";
        const sp = sq ? "A square has sides that are " + w + " " + U + " long" : "A rectangle is " + w + " " + U + " long and " + h + " " + U + " wide";
        if (t === "perim") {
          const P = 2 * (w + h);
          return nq(
            shape + ". What is its perimeter?",
            rectSvg(w, h, w + " " + u, h + " " + u),
            P,
            [w + h, w * h, P + 2, P - 2, 2 * w + h],
            2,
            P + 30,
            " " + u,
            "Perimeter is the distance all the way around. Add all four sides: " + w + " + " + h + " + " + w + " + " + h + " = " + P + " " + u + ".",
            sp + ". What is its perimeter?"
          );
        }
        const A = w * h;
        return nq(
          shape + ". What is its area?",
          rectSvg(w, h, w + " " + u, h + " " + u),
          A,
          [2 * (w + h), w + h, A + w, A - h],
          2,
          A + 40,
          " sq " + u,
          "Area is the space inside. Multiply the length by the width: " + w + " × " + h + " = " + A + " square " + U + ".",
          sp + ". What is its area?"
        );
      }
      if (t === "missP") {
        const h = rint(2, top), w = h + rint(1, top), P = 2 * (w + h);
        return nq(
          "The perimeter of a rectangle is " + P + " " + u + ". It is " + h + " " + u + " wide. How long is it?",
          rectSvg(Math.max(w, h), Math.min(w, h), "?", h + " " + u),
          w,
          [P - h, P - 2 * h, w + h, P / 2, w + 1],
          1,
          P,
          " " + u,
          "The two widths use up " + h + " + " + h + " = " + 2 * h + " " + u + ". That leaves " + P + " − " + 2 * h + " = " + (P - 2 * h) + " " + u + " for the two lengths, so each length is " + w + " " + u + ".",
          "The perimeter of a rectangle is " + P + " " + U + ". It is " + h + " " + U + " wide. How long is it?"
        );
      }
      if (t === "missA") {
        const h = rint(2, L === 3 ? 12 : 9), w = h + rint(0, L === 1 ? 5 : 8), A = w * h;
        return nq(
          "The area of a rectangle is " + A + " sq " + u + ". It is " + h + " " + u + " wide. How long is it?",
          rectSvg(Math.max(w, h), Math.min(w, h), "?", h + " " + u),
          w,
          [A - h, w + 1, w - 1, h, w + 2],
          1,
          A,
          " " + u,
          "Area is length times width, so the length is the area divided by the width: " + A + " ÷ " + h + " = " + w + " " + u + ".",
          "The area of a rectangle is " + A + " square " + U + ". It is " + h + " " + U + " wide. How long is it?"
        );
      }
      if (t === "lshape") {
        const a = rint(6, L === 1 ? 9 : 14), b = rint(5, L === 1 ? 8 : 12), c = rint(2, a - 3), d = rint(2, b - 2), A = a * b - c * d;
        return nq(
          "A room shaped like the letter L fits inside a " + a + " " + u + " by " + b + " " + u + " rectangle. A " + c + " " + u + " by " + d + " " + u + " corner is cut out. What is the area of the room?",
          lSvg(a, b, c, d, u),
          A,
          [a * b, a * b + c * d, A - c, 2 * (a + b), c * d],
          4,
          a * b + 40,
          " sq " + u,
          "Find the area of the whole rectangle, then take away the corner that is missing: " + a + " × " + b + " = " + a * b + ", and " + c + " × " + d + " = " + c * d + ". " + a * b + " − " + c * d + " = " + A + " square " + U + ".",
          "A room shaped like the letter L fits inside a " + a + " by " + b + " rectangle, measured in " + U + ". A " + c + " by " + d + " corner is cut out. What is the area of the room?"
        );
      }
      if (t === "vol" || t === "missV") {
        const l = rint(2, L === 1 ? 6 : 10), w = rint(2, L === 3 ? 9 : 6), h = rint(2, L === 3 ? 8 : 5), V = l * w * h;
        if (t === "vol") return nq(
          "A box is " + l + " " + u + " long, " + w + " " + u + " wide and " + h + " " + u + " tall. What is its volume?",
          "",
          V,
          [l * w + h, l + w + h, l * w, V + l * w, 2 * (l * w + w * h + l * h)],
          3,
          V + 60,
          " cubic " + u,
          "Volume is length times width times height: " + l + " × " + w + " × " + h + " = " + V + " cubic " + U + ".",
          "A box is " + l + " " + U + " long, " + w + " " + U + " wide and " + h + " " + U + " tall. What is its volume?"
        );
        return nq(
          "A box has a volume of " + V + " cubic " + u + ". Its base is " + l + " " + u + " by " + w + " " + u + ". How tall is the box?",
          "",
          h,
          [h + 1, h - 1, l + w, V - l * w, h + 2],
          1,
          V,
          " " + u,
          "The base covers " + l + " × " + w + " = " + l * w + " square " + U + ". Divide the volume by the base: " + V + " ÷ " + l * w + " = " + h + " " + u + ".",
          "A box has a volume of " + V + " cubic " + U + ". Its base is " + l + " by " + w + " " + U + ". How tall is the box?"
        );
      }
      if (t === "angle") {
        const st = L === 1 ? 10 : 5;
        if (rint(0, 1)) {
          const a2 = st * rint(2, L === 1 ? 8 : 17), b = st * rint(2, Math.max(2, Math.floor((170 - a2) / st) - 1)), c2 = 180 - a2 - b;
          if (c2 < 5) return null;
          return nq(
            "Two angles of a triangle measure " + a2 + "° and " + b + "°. What does the third angle measure?",
            "",
            c2,
            [180 - a2, 180 - b, a2 + b, c2 + 10, c2 - 10, 360 - a2 - b],
            1,
            200,
            "°",
            "The three angles of any triangle add up to 180°. " + a2 + " + " + b + " = " + (a2 + b) + ", and 180 − " + (a2 + b) + " = " + c2 + "°.",
            "Two angles of a triangle measure " + a2 + " degrees and " + b + " degrees. What does the third angle measure?"
          );
        }
        const a = st * rint(2, 180 / st - 2), c = 180 - a;
        return nq(
          "Two angles sit side by side on a straight line. One measures " + a + "°. What does the other one measure?",
          "",
          c,
          [90 - a, a, c + 10, c - 10, 360 - a, 180],
          1,
          200,
          "°",
          "A straight line measures 180°. Take away the angle you know: 180 − " + a + " = " + c + "°.",
          "Two angles sit side by side on a straight line. One measures " + a + " degrees. What does the other one measure?"
        );
      }
      if (t === "quad") {
        const a = 5 * rint(12, 24), b = 5 * rint(12, 22), c = 5 * rint(10, 20), d = 360 - a - b - c;
        if (d < 20 || d > 175) return null;
        return nq(
          "Three angles of a four-sided shape measure " + a + "°, " + b + "° and " + c + "°. What does the fourth angle measure?",
          "",
          d,
          [180 - a, d + 10, d - 10, 360 - a - b, d + 20],
          1,
          360,
          "°",
          "The four angles of any four-sided shape add up to 360°. " + a + " + " + b + " + " + c + " = " + (a + b + c) + ", and 360 − " + (a + b + c) + " = " + d + "°.",
          "Three angles of a four sided shape measure " + a + ", " + b + " and " + c + " degrees. What does the fourth angle measure?"
        );
      }
      if (t === "kind") {
        const d = pick([rint(3, 89), rint(3, 89), rint(91, 177), rint(91, 177), 90, 180]);
        const k = d < 90 ? "An acute angle" : d === 90 ? "A right angle" : d < 180 ? "An obtuse angle" : "A straight angle";
        return mc(
          "An angle measures " + d + "°. What kind of angle is it?",
          "",
          k,
          ["An acute angle", "A right angle", "An obtuse angle", "A straight angle"].filter((x) => x !== k),
          "A right angle is exactly 90°. Smaller than 90° is acute, between 90° and 180° is obtuse, and exactly 180° is a straight angle. " + d + "° makes this one " + k.toLowerCase() + ".",
          "An angle measures " + d + " degrees. What kind of angle is it?"
        );
      }
      if (t === "sym") {
        const [name, n] = pick(SYM);
        return nq(
          "How many lines of symmetry does " + name + " have?",
          "",
          n,
          [n + 1, n - 1, n + 2, n * 2],
          0,
          10,
          "",
          "A line of symmetry folds a shape onto itself so both halves match exactly. " + cap2(name) + " has " + n + ".",
          "How many lines of symmetry does " + name + " have?"
        );
      }
      if (t === "coord") {
        const x = rint(0, 9), y = rint(0, 9);
        if (x === y) return null;
        return mc(
          "Which ordered pair names point P?",
          coordSvg([[x, y, "P"]]),
          "(" + x + ", " + y + ")",
          ["(" + y + ", " + x + ")", "(" + clamp(x + 1, 0, 9) + ", " + y + ")", "(" + x + ", " + clamp(y - 1, 0, 9) + ")", "(" + clamp(x - 1, 0, 9) + ", " + clamp(y + 1, 0, 9) + ")"],
          "Start at zero. Count across first, then count up. Point P is " + x + " across and " + y + " up, so it is (" + x + ", " + y + ").",
          "Which ordered pair names point P? Look at the grid."
        );
      }
      if (t === "move") {
        const x = rint(1, 7), y = rint(1, 7), n = rint(1, 4), dir = pick(["right", "left", "up", "down"]);
        const nx = dir === "right" ? x + n : dir === "left" ? x - n : x, ny = dir === "up" ? y + n : dir === "down" ? y - n : y;
        if (nx < 0 || nx > 9 || ny < 0 || ny > 9) return null;
        return mc(
          "Point P is at (" + x + ", " + y + "). Point Q is " + n + " unit" + (n > 1 ? "s" : "") + " " + (dir === "up" || dir === "down" ? dir + " from" : "to the " + dir + " of") + " P. Where is Q?",
          "",
          "(" + nx + ", " + ny + ")",
          ["(" + ny + ", " + nx + ")", "(" + (dir === "up" || dir === "down" ? clamp(x + n, 0, 9) : x) + ", " + (dir === "up" || dir === "down" ? y : clamp(y + n, 0, 9)) + ")", "(" + clamp(2 * x - nx, 0, 9) + ", " + clamp(2 * y - ny, 0, 9) + ")", "(" + clamp(nx + 1, 0, 9) + ", " + clamp(ny + 1, 0, 9) + ")"].filter((z) => z !== "(" + x + ", " + y + ")"),
          "Moving left or right changes the first number. Moving up or down changes the second number. From (" + x + ", " + y + "), go " + n + " " + dir + " to reach (" + nx + ", " + ny + ").",
          "Point P is at " + x + ", " + y + ". Point Q is " + n + " units " + dir + " from P. Where is Q?"
        );
      }
      return null;
    }
    const WR = [
      ["size", 0, "big", "large", "small"],
      ["size", 2, "huge", "giant", "tiny"],
      ["size", 3, "enormous", "gigantic", "miniature"],
      ["size", 5, "immense", "colossal", "minuscule"],
      ["size", 0, "tall", "high", "short"],
      ["size", 3, "narrow", "slender", "broad"],
      ["size", 3, "grow", "increase", "shrink"],
      ["size", 4, "expand", "enlarge", "contract"],
      ["temp", 1, "chilly", "cool", "warm"],
      ["temp", 3, "scorching", "sweltering", "freezing"],
      ["speed", 0, "fast", "quick", "slow"],
      ["speed", 3, "rapid", "swift", "sluggish"],
      ["feel", 0, "happy", "glad", "sad"],
      ["feel", 2, "cheerful", "joyful", "gloomy"],
      ["feel", 4, "elated", "overjoyed", "miserable"],
      ["feel", 5, "jubilant", "ecstatic", "despondent"],
      ["feel", 1, "mad", "angry", "calm"],
      ["feel", 3, "furious", "enraged", "peaceful"],
      ["feel", 2, "enjoy", "like", "dislike"],
      ["feel", 4, "adore", "cherish", "despise"],
      ["start", 1, "begin", "start", "end"],
      ["start", 4, "commence", "initiate", "conclude"],
      ["sound", 1, "noisy", "loud", "quiet"],
      ["sound", 3, "silent", "hushed", "deafening"],
      ["sound", 1, "shout", "yell", "whisper"],
      ["sound", 5, "boisterous", "rowdy", "subdued"],
      ["tidy", 2, "clean", "spotless", "dirty"],
      ["tidy", 2, "neat", "tidy", "messy"],
      ["tidy", 4, "orderly", "organized", "chaotic"],
      ["tidy", 5, "immaculate", "pristine", "filthy"],
      ["brave", 2, "brave", "fearless", "cowardly"],
      ["brave", 4, "courageous", "valiant", "timid"],
      ["smart", 1, "smart", "clever", "foolish"],
      ["smart", 5, "astute", "shrewd", "naive"],
      ["hard", 1, "hard", "difficult", "easy"],
      ["hard", 4, "challenging", "demanding", "effortless"],
      ["hard", 5, "complicated", "complex", "simple"],
      ["money", 2, "rich", "wealthy", "poor"],
      ["money", 5, "affluent", "prosperous", "impoverished"],
      ["money", 5, "generous", "charitable", "stingy"],
      ["strong", 1, "strong", "powerful", "weak"],
      ["strong", 3, "sturdy", "solid", "flimsy"],
      ["strong", 4, "fragile", "delicate", "unbreakable"],
      ["age", 2, "ancient", "old", "modern"],
      ["age", 5, "obsolete", "outdated", "current"],
      ["truth", 2, "true", "correct", "false"],
      ["truth", 3, "honest", "truthful", "dishonest"],
      ["truth", 4, "genuine", "authentic", "fake"],
      ["amount", 1, "empty", "bare", "full"],
      ["amount", 3, "rare", "uncommon", "common"],
      ["amount", 5, "abundant", "plentiful", "scarce"],
      ["near", 1, "near", "close", "far"],
      ["near", 4, "distant", "remote", "nearby"],
      ["light", 2, "dim", "faint", "bright"],
      ["wet", 3, "soaked", "drenched", "dry"],
      ["wet", 5, "arid", "parched", "humid"],
      ["tired", 3, "tired", "weary", "energetic"],
      ["tired", 4, "exhausted", "drained", "refreshed"],
      ["allow", 3, "allow", "permit", "forbid"],
      ["safe", 2, "safe", "protected", "dangerous"],
      ["safe", 5, "hazardous", "perilous", "secure"],
      ["ask", 3, "reply", "respond", "ask"],
      ["find", 2, "find", "discover", "lose"],
      ["find", 4, "locate", "detect", "misplace"],
      ["make", 3, "create", "build", "destroy"],
      ["make", 4, "construct", "assemble", "demolish"],
      ["make", 2, "fix", "repair", "break"],
      ["matter", 3, "important", "major", "minor"],
      ["matter", 4, "essential", "necessary", "optional"],
      ["matter", 5, "crucial", "vital", "trivial"],
      ["group", 3, "join", "connect", "separate"],
      ["group", 4, "unite", "combine", "divide"],
      ["group", 3, "gather", "collect", "scatter"],
      ["travel", 2, "arrive", "come", "leave"],
      ["mind", 2, "remember", "recall", "forget"],
      ["show", 3, "show", "display", "hide"],
      ["show", 4, "reveal", "uncover", "conceal"],
      ["same", 1, "same", "alike", "different"],
      ["same", 4, "identical", "matching", "opposite"],
      ["kind", 1, "kind", "nice", "mean"],
      ["kind", 4, "compassionate", "caring", "cruel"],
      ["kind", 3, "polite", "respectful", "rude"],
      ["fun", 1, "funny", "silly", "serious"],
      ["fun", 4, "amusing", "entertaining", "boring"],
      ["looks", 1, "pretty", "beautiful", "ugly"],
      ["looks", 4, "gorgeous", "stunning", "hideous"],
      ["touch", 2, "smooth", "even", "rough"],
      ["touch", 3, "sharp", "pointed", "blunt"],
      ["often", 4, "often", "frequently", "rarely"],
      ["shut", 0, "shut", "close", "open"],
      ["help", 3, "assist", "aid", "hinder"],
      ["win", 3, "victory", "success", "defeat"]
    ];
    const CATS = [
      ["food", 0, "fruits", ["apple", "banana", "grape", "orange", "peach", "pear", "cherry", "mango"]],
      ["food", 1, "vegetables", ["carrot", "broccoli", "spinach", "lettuce", "celery", "potato", "onion", "cabbage"]],
      ["ride", 0, "things you ride in", ["car", "bus", "train", "boat", "airplane", "truck", "van", "taxi"]],
      ["wear", 0, "things you wear", ["shirt", "sock", "hat", "coat", "glove", "scarf", "shoe", "sweater"]],
      ["color", 0, "colors", ["red", "blue", "green", "yellow", "purple", "orange", "pink", "brown"]],
      ["body", 0, "parts of the body", ["arm", "knee", "elbow", "ankle", "shoulder", "wrist", "chin", "thumb"]],
      ["home", 0, "pieces of furniture", ["chair", "table", "sofa", "bed", "desk", "dresser", "bench", "bookcase"]],
      ["animal", 1, "birds", ["robin", "eagle", "owl", "sparrow", "penguin", "parrot", "goose", "hawk"]],
      ["animal", 1, "insects", ["ant", "bee", "beetle", "butterfly", "grasshopper", "moth", "wasp", "ladybug"]],
      ["animal", 2, "mammals", ["horse", "whale", "rabbit", "tiger", "squirrel", "camel", "dolphin", "giraffe"]],
      ["animal", 3, "reptiles", ["lizard", "snake", "turtle", "crocodile", "alligator", "iguana", "gecko", "tortoise"]],
      ["animal", 3, "fish", ["salmon", "trout", "tuna", "shark", "goldfish", "catfish", "eel", "sardine"]],
      ["tool", 1, "tools", ["hammer", "wrench", "saw", "drill", "pliers", "shovel", "rake", "screwdriver"]],
      ["sky", 1, "kinds of weather", ["rain", "snow", "fog", "hail", "sleet", "thunder", "drizzle", "frost"]],
      ["school", 1, "school supplies", ["pencil", "eraser", "ruler", "crayon", "notebook", "marker", "glue", "scissors"]],
      ["sport", 1, "sports", ["soccer", "tennis", "hockey", "baseball", "swimming", "golf", "volleyball", "basketball"]],
      ["time", 1, "days of the week", ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]],
      ["time", 2, "months", ["January", "March", "April", "June", "July", "August", "October", "December"]],
      ["time", 3, "units of time", ["second", "minute", "hour", "week", "decade", "century", "year", "month"]],
      ["unit", 3, "units of length", ["inch", "foot", "yard", "mile", "meter", "centimeter", "kilometer", "millimeter"]],
      ["unit", 3, "units of weight", ["ounce", "pound", "ton", "gram", "kilogram", "milligram"]],
      ["music", 3, "string instruments", ["violin", "guitar", "cello", "harp", "banjo", "viola", "ukulele"]],
      ["music", 3, "drums and other instruments you strike or shake", ["drum", "tambourine", "xylophone", "cymbals", "maracas", "triangle", "gong"]],
      ["music", 3, "instruments you blow into", ["flute", "trumpet", "clarinet", "tuba", "saxophone", "trombone", "oboe"]],
      ["shape", 2, "flat shapes", ["square", "circle", "triangle", "rectangle", "hexagon", "pentagon", "octagon", "oval"]],
      ["shape", 2, "solid shapes", ["cube", "sphere", "cone", "cylinder", "pyramid", "prism"]],
      ["earth", 3, "landforms", ["mountain", "valley", "canyon", "plateau", "hill", "cliff", "plain", "mesa"]],
      ["earth", 3, "bodies of water", ["river", "lake", "ocean", "pond", "stream", "bay", "creek", "sea"]],
      ["plant", 2, "parts of a plant", ["root", "stem", "leaf", "petal", "seed", "bud", "branch", "bark"]],
      ["book", 3, "parts of a book", ["glossary", "index", "chapter", "cover", "title page", "table of contents", "caption", "heading"]],
      ["mark", 3, "punctuation marks", ["comma", "period", "question mark", "apostrophe", "colon", "semicolon", "hyphen", "exclamation point"]],
      ["space", 3, "planets", ["Mars", "Venus", "Jupiter", "Saturn", "Mercury", "Neptune", "Uranus", "Earth"]],
      ["place", 4, "continents", ["Africa", "Asia", "Europe", "Australia", "Antarctica", "North America", "South America"]],
      ["metal", 4, "metals", ["iron", "copper", "gold", "silver", "aluminum", "tin", "zinc", "nickel"]],
      ["pos", 4, "describing words", ["tiny", "gentle", "curious", "wooden", "honest", "enormous", "cheerful", "ancient"]],
      ["pos", 4, "action words", ["arrive", "forget", "become", "explain", "listen", "enjoy", "discover", "borrow"]],
      ["pos", 4, "words that tell how something is done", ["quickly", "softly", "bravely", "loudly", "slowly", "carefully", "suddenly", "politely"]],
      ["job", 2, "jobs", ["doctor", "farmer", "pilot", "teacher", "baker", "nurse", "plumber", "dentist"]],
      ["feeling", 2, "feelings", ["joy", "anger", "fear", "sadness", "pride", "worry", "surprise", "boredom"]],
      ["tree", 4, "kinds of trees", ["oak", "maple", "pine", "birch", "willow", "cedar", "elm", "spruce"]],
      ["flower", 4, "kinds of flowers", ["rose", "tulip", "daisy", "lily", "daffodil", "violet", "orchid", "sunflower"]]
    ];
    const AMBIG = { orange: 1, triangle: 1 };
    function bandPool(list, idx, g, L) {
      const hi = clamp(g + (L === 3 ? 1 : 0), 0, 5), lo = Math.max(0, hi - (L === 1 ? 3 : 2));
      const p = list.filter((e) => e[idx] >= lo && e[idx] <= hi);
      return p.length >= 4 ? p : list.filter((e) => e[idx] <= hi + 1);
    }
    function wVoc(L, g) {
      const t = g === 0 ? pick(["syn", "ant", "odd", "odd"]) : g <= 2 ? pick(["syn", "ant", "odd", "join", "ana"]) : pick(["syn", "ant", "ana", "ana", "odd", "join"]);
      KT = t;
      if (t === "odd" || t === "join") {
        const pool2 = bandPool(CATS, 1, g, L), c = pick(pool2);
        const others = CATS.filter((o3) => o3 !== c && (L === 3 && g >= 2 ? o3[0] === c[0] : o3[0] !== c[0]) && o3[1] <= Math.max(c[1], g) + 1);
        const far2 = CATS.filter((o3) => o3[0] !== c[0] && o3[1] <= Math.max(c[1], g) + 1);
        const o2 = pick(others.length ? others : far2);
        const clean = (a) => a.filter((w) => !AMBIG[w]);
        if (t === "odd") {
          const three2 = some(clean(c[3]), 3), odd = pick(clean(o2[3]));
          const Q3 = mc(
            "Three of these belong together. Which one does <b>not</b> belong?",
            "",
            odd,
            three2,
            cap2(three2[0]) + ", " + three2[1] + " and " + three2[2] + " are all " + c[2] + ". " + cap2(odd) + " is not.",
            "Three of these words belong together. Which one does not belong?"
          );
          if (Q3) {
            Q3.domain = "Vocabulary";
            Q3.kx = three2.slice().sort().join("+");
          }
          return Q3;
        }
        const three = some(clean(c[3]), 4), ans2 = three.pop();
        const wr = [];
        shuffle(far2).slice(0, 2).forEach((f2) => wr.push(pick(clean(f2[3]))));
        wr.push(pick(clean(o2[3])));
        const Q2 = mc(
          "<b>" + three.join(", ") + "</b><br>Which word belongs with these three?",
          "",
          ans2,
          wr,
          cap2(three[0]) + ", " + three[1] + " and " + three[2] + " are all " + c[2] + ". So is " + ans2 + ".",
          "Listen. " + three.join(", ") + ". Which word belongs with these three?"
        );
        if (Q2) Q2.domain = "Vocabulary";
        return Q2;
      }
      const pool = bandPool(WR, 1, g, L), e = pick(pool);
      const far = () => shuffle(WR.filter((x) => x[0] !== e[0] && Math.abs(x[1] - e[1]) <= 2));
      if (t === "syn" || t === "ant") {
        const flip = rint(0, 1) === 1, ask = t === "syn" ? flip ? e[3] : e[2] : e[2], ans2 = t === "syn" ? flip ? e[2] : e[3] : e[4];
        const f2 = far(), wr = [t === "syn" ? e[4] : e[3], f2[0][pick([2, 3, 4])], f2[1][pick([2, 3, 4])]];
        const Q2 = mc(
          t === "syn" ? "Which word means almost the same as <b>" + ask + "</b>?" : "Which word means the opposite of <b>" + ask + "</b>?",
          "",
          ans2,
          wr,
          t === "syn" ? cap2(ask) + " and " + ans2 + " mean almost the same thing. The opposite would be " + e[4] + "." : cap2(ask) + " and " + ans2 + " are opposites. A word that means almost the same as " + ask + " is " + e[3] + ".",
          t === "syn" ? "Which word means almost the same as " + ask + "?" : "Which word means the opposite of " + ask + "?"
        );
        if (Q2) Q2.domain = "Vocabulary";
        return Q2;
      }
      const o = pick(pool.filter((x) => x[0] !== e[0]));
      if (!o) return null;
      const opp = rint(0, 1) === 1, f = shuffle(WR.filter((x) => x[0] !== e[0] && x[0] !== o[0] && Math.abs(x[1] - o[1]) <= 2));
      const a1 = o[2], a2 = opp ? o[4] : o[3], b1 = e[2], ans = opp ? e[4] : e[3], trap = opp ? e[3] : e[4];
      const Q = mc(
        "Finish the pair.<br><b>" + a1 + "</b> is to <b>" + a2 + "</b> as <b>" + b1 + "</b> is to ___",
        "",
        ans,
        [trap, f[0][pick([2, 3, 4])], f[1][pick([2, 3, 4])]],
        opp ? cap2(a1) + " and " + a2 + " are opposites. So you need the opposite of " + b1 + ", which is " + ans + "." : cap2(a1) + " and " + a2 + " mean almost the same thing. So you need a word that means almost the same as " + b1 + ", which is " + ans + ".",
        a1 + " is to " + a2 + ", as " + b1 + " is to blank. Which word finishes the pair?"
      );
      if (Q) Q.domain = "Vocabulary";
      return Q;
    }
    const PRE = {
      re: ["again", (b) => "to " + b + " again", ["build", "read", "write", "paint", "heat", "fill", "play", "tell", "name", "pack", "open", "start", "count", "draw", "use", "visit", "load", "send", "think", "check", "wash", "plant", "tie", "mix"]],
      un: ["not", (b) => "not " + b, ["happy", "kind", "fair", "safe", "even", "clear", "sure", "able", "known", "equal", "usual", "common", "lucky", "true", "tidy", "healthy", "friendly", "certain", "wise", "ready"]],
      pre: ["before", (b) => "to " + b + " ahead of time", ["heat", "pay", "view", "mix", "plan", "cook", "wash", "order", "soak", "record"]],
      mis: ["wrongly", (b) => "to " + b + " wrongly", ["spell", "read", "place", "count", "lead", "judge", "use", "treat", "hear", "match", "print", "behave", "understand", "pronounce", "label", "quote", "calculate", "inform"]],
      over: ["too much", (b) => "to " + b + " too much", ["cook", "sleep", "pay", "heat", "load", "eat", "work", "react", "spend", "fill", "use", "water", "think", "charge", "pack"]],
      under: ["too little", (b) => "to " + b + " too little", ["cook", "pay", "estimate", "use", "charge", "feed", "value"]]
    };
    const SUF = {
      ful: ["full of", (b) => "full of " + b, ["hope", "joy", "care", "color", "pain", "thank", "help", "peace", "power", "cheer", "harm", "use", "thought", "play", "fear", "wonder"], ["less", "ness", "ly"]],
      less: ["without", (b) => "without " + b, ["hope", "care", "color", "pain", "help", "power", "harm", "use", "fear", "end", "home", "sleep", "cloud", "thought", "speech", "wire"], ["ful", "ness", "ly"]],
      er: ["a person who", (b) => "a person who " + b + (/(ch|sh|s|x)$/.test(b) ? "es" : "s"), ["teach", "paint", "sing", "farm", "bake", "write", "drive", "build", "climb", "read", "garden", "lead", "report", "dance", "work", "explore", "travel", "listen", "speak"], ["ing", "ful", "less"]],
      able: ["able to be", (b) => "able to be " + { wash: "washed", "break": "broken", read: "read", enjoy: "enjoyed", afford: "afforded", bend: "bent", adjust: "adjusted", accept: "accepted", teach: "taught", reach: "reached", drink: "drunk", predict: "predicted", train: "trained", fix: "fixed" }[b], ["wash", "break", "read", "enjoy", "afford", "bend", "adjust", "accept", "teach", "reach", "drink", "predict", "train", "fix"], ["ful", "less", "er"]],
      ly: ["in a way that is", (b) => "in " + an(b) + " way", ["quick", "slow", "brave", "quiet", "kind", "loud", "soft", "glad", "proud", "neat", "calm", "bold", "clear", "sad", "safe", "wise", "polite", "careful"], ["ness", "er", "ful"]],
      ness: ["the state of being", (b) => "the state of being " + b, ["kind", "dark", "sad", "weak", "soft", "ill", "fair", "bright", "loud", "quiet", "good", "fit", "still", "aware", "bold"], ["ly", "ful", "less"]],
      en: ["to make", (b) => "to make something " + b, ["dark", "bright", "short", "sharp", "soft", "weak", "wide", "tight", "straight", "thick", "light", "hard", "deep", "loose", "sweet"], ["ness", "ly", "er"]]
    };
    const glue = (b, s) => (/^[aeiou]/.test(s) && /e$/.test(b) ? b.slice(0, -1) : b) + s;
    const V_DBL = ["hop", "stop", "plan", "clap", "skip", "shop", "drop", "grab", "hug", "jog", "nap", "pat", "rub", "tap", "trip", "beg", "chat", "drag", "drip", "flip", "hum", "nod", "slip", "step", "wag", "run", "swim", "win", "sit", "dig", "cut", "hit"];
    const V_E = ["hope", "bake", "dance", "smile", "skate", "wave", "close", "share", "taste", "use", "move", "live", "love", "race", "bike", "chase", "hike", "joke", "vote", "tape", "make", "write", "ride", "shine", "give", "take", "come", "drive"];
    const V_Y = ["cry", "try", "carry", "hurry", "study", "worry", "copy", "dry", "fry", "marry", "reply", "empty"];
    const V_P = ["jump", "walk", "talk", "help", "look", "cook", "paint", "climb", "plant", "laugh", "wish", "kick", "pull", "push", "open", "visit", "listen", "answer", "play", "stay", "enjoy", "pray", "obey", "spray"];
    const NOED = { run: 1, swim: 1, win: 1, sit: 1, dig: 1, cut: 1, hit: 1, make: 1, write: 1, ride: 1, shine: 1, give: 1, take: 1, come: 1, drive: 1 };
    function addEnd(L, g) {
      KT = "end";
      const cls = pick(["d", "d", "e", "e", "y", "p"]), b = pick(cls === "d" ? V_DBL : cls === "e" ? V_E : cls === "y" ? V_Y : V_P), end = NOED[b] || rint(0, 1) ? "ing" : "ed", last = b.slice(-1), cut = b.slice(0, -1);
      const right = end === "ing" ? cls === "d" ? b + last + "ing" : cls === "e" ? cut + "ing" : b + "ing" : cls === "d" ? b + last + "ed" : cls === "e" ? b + "d" : cls === "y" ? cut + "ied" : b + "ed";
      const c = end === "ing" ? [b + "ing", b + last + "ing", cut + "ing", b + "eing", cut + "ying"] : [b + "ed", b + "d", b + last + "ed", cut + "ied", cut + "ed", b + "ied"];
      const why = cls === "d" ? cap2(b) + " is a short word that ends in one vowel and one consonant, so the last letter doubles before " + end + ": " + right + "." : cls === "e" ? end === "ing" ? cap2(b) + " ends in a silent e. Drop the e before adding ing: " + right + "." : cap2(b) + " already ends in e, so just add d: " + right + "." : cls === "y" ? end === "ing" ? "Keep the y when you add ing: " + right + "." : cap2(b) + " ends in a consonant and y. Change the y to i before adding ed: " + right + "." : "Nothing changes in " + b + ". Just add " + end + ": " + right + ".";
      const Q = mc("Add <b>" + end + "</b> to <b>" + b + "</b>. Which spelling is correct?", "", right, [...new Set(c)].filter((x) => x !== right && x !== b), why, "Add " + end + " to the word " + b + ". Which spelling is correct? Look carefully at each choice.");
      if (Q) Q.nosay = true;
      return Q;
    }
    const ROOTS2 = [
      [["tele"], "far", "far", 4, ["telephone", "telescope", "television"]],
      [["micro"], "small", "small", 4, ["microscope", "microphone", "microchip"]],
      [["bio"], "life", "life", 4, ["biology", "biography", "biome"]],
      [["geo"], "earth", "earth", 4, ["geography", "geology", "geometry"]],
      [["graph"], "write", "write", 4, ["autograph", "paragraph", "photograph"]],
      [["port"], "carry", "carry", 4, ["transport", "portable", "import"]],
      [["rupt"], "break", "break", 4, ["erupt", "interrupt", "disrupt"]],
      [["struct"], "build", "build", 4, ["construct", "structure", "instruct"]],
      [["aqua"], "water", "water", 4, ["aquarium", "aquatic", "aquamarine"]],
      [["auto"], "self", "self", 4, ["autograph", "automatic", "automobile"]],
      [["sub"], "under", "under", 4, ["submarine", "subway", "submerge"]],
      [["trans"], "across", "across", 4, ["transport", "transfer", "translate"]],
      [["inter"], "between", "between", 4, ["interrupt", "international", "intersection"]],
      [["semi"], "half", "half", 4, ["semicircle", "semifinal", "semiannual"]],
      [["multi"], "many", "many", 4, ["multiply", "multicolor", "multitude"]],
      [["uni"], "one", "one", 4, ["uniform", "unicycle", "unicorn"]],
      [["bi"], "two", "two", 4, ["bicycle", "binoculars", "biweekly"]],
      [["tri"], "three", "three", 4, ["triangle", "tricycle", "tripod"]],
      [["cent"], "hundred", "hundred", 4, ["century", "centimeter", "percent"]],
      [["scope"], "look at", "see", 5, ["telescope", "microscope", "periscope"]],
      [["spect"], "look", "see", 5, ["inspect", "spectator", "spectacle"]],
      [["vis", "vid"], "see", "see", 5, ["vision", "visible", "invisible"]],
      [["dict"], "say", "say", 5, ["dictate", "predict", "dictionary"]],
      [["aud"], "hear", "hear", 5, ["audio", "audience", "auditorium"]],
      [["therm"], "heat", "heat", 5, ["thermometer", "thermos", "thermal"]],
      [["photo"], "light", "light", 5, ["photograph", "photosynthesis", "photon"]],
      [["phon"], "sound", "sound", 5, ["telephone", "microphone", "phonics"]],
      [["ped"], "foot", "foot", 5, ["pedal", "pedestrian", "pedestal"]],
      [["hydr"], "water", "water", 5, ["hydrant", "hydrate", "dehydrate"]],
      [["chron"], "time", "time", 5, ["chronological", "chronicle", "synchronize"]],
      [["meter", "metr"], "measure", "measure", 5, ["thermometer", "speedometer", "perimeter"]],
      [["ject"], "throw", "throw", 5, ["eject", "project", "reject"]],
      [["tract"], "pull", "pull", 5, ["tractor", "attract", "extract"]],
      [["scrib", "script"], "write", "write", 5, ["scribble", "describe", "inscribe"]],
      [["form"], "shape", "shape", 5, ["uniform", "transform", "formation"]],
      [["mot", "mob"], "move", "move", 5, ["motion", "motor", "promote"]],
      [["cycl"], "circle", "circle", 5, ["bicycle", "cyclone", "recycle"]],
      [["anti"], "against", "against", 5, ["antifreeze", "antibiotic", "antisocial"]],
      [["astro", "aster"], "star", "star", 5, ["astronaut", "astronomy", "astronomer"]],
      [["mar"], "sea", "sea", 5, ["marine", "submarine", "mariner"]],
      [["terr"], "land", "earth", 5, ["territory", "terrain", "terrace"]],
      [["vac"], "empty", "empty", 5, ["vacant", "vacuum", "evacuate"]],
      [["magn"], "great", "large", 5, ["magnify", "magnificent", "magnitude"]]
    ];
    function rootQ(L, g) {
      KT = "root";
      const pool = ROOTS2.filter((r2) => r2[3] <= g + (L === 3 ? 1 : 0)), r = pick(pool), far = shuffle(ROOTS2.filter((x) => x[2] !== r[2]));
      if (L === 1 || rint(0, 1)) {
        const ms = [];
        far.forEach((x) => {
          if (ms.indexOf(cap2(x[1])) < 0 && ms.length < 3) ms.push(cap2(x[1]));
        });
        return mc(
          "The words <b>" + r[4].join("</b>, <b>") + "</b> share the word part <b>" + r[0][0] + "</b>. What does <b>" + r[0][0] + "</b> mean?",
          "",
          cap2(r[1]),
          ms,
          "Look for what the three words have in common. Each one has to do with " + (/^(look|see|say|hear|write|carry|break|build|throw|pull|move|measure)/.test(r[1]) ? 'the idea of "' + r[1] + '"' : r[1]) + ", so " + r[0][0] + " means " + r[1] + ".",
          "The words " + r[4].join(", ") + " share a word part. What does that word part mean?"
        );
      }
      const stems = [];
      ROOTS2.filter((x) => x[2] === r[2]).forEach((x) => x[0].forEach((z) => stems.push(z)));
      const ws = [];
      far.forEach((x) => x[4].forEach((w) => {
        if (!stems.some((z) => w.indexOf(z) >= 0) && r[4].indexOf(w) < 0) ws.push(w);
      }));
      const a = pick(r[4]);
      const Q = mc(
        "Which word has a part that means <i>" + r[1] + "</i>?",
        "",
        a,
        some(ws, 3),
        "The word part " + r[0][0] + " means " + r[1] + ". You can find it inside " + a + ".",
        "Which word has a part that means " + r[1] + "? Read each choice carefully."
      );
      if (Q) Q.kx = a;
      return Q;
    }
    function wMorph(L, g) {
      KT = "affix";
      if (g >= 4 && rint(1, 10) <= (g === 4 ? 5 : 6)) return rootQ(L, g);
      if (g >= 2 && g <= 4 && rint(1, 10) <= (g === 2 ? 6 : g === 3 ? 4 : 2)) return addEnd(L, g);
      const pk = g <= 2 ? ["re", "un"] : g === 3 ? ["re", "un", "pre", "mis"] : ["pre", "mis", "over", "under"];
      const sk = g <= 2 ? ["ful", "less"] : g === 3 ? ["ful", "less", "er", "ly"] : ["er", "ly", "able", "ness", "en"];
      const useSuf = g <= 2 ? L >= 2 && rint(0, 1) : rint(0, 1);
      if (!useSuf) {
        const p = pick(pk), [mean2, def2, bases2] = PRE[p], b2 = pick(bases2), w2 = p + b2, d2 = def2(b2);
        const others2 = Object.keys(PRE).filter((x) => x !== p);
        const form2 = g >= 4 ? rint(2, 3) : L === 1 ? 1 : rint(1, 3);
        if (form2 === 1) return mc(
          "Which word means <i>" + d2 + "</i>?",
          "",
          w2,
          some(others2, 3).map((o) => o + b2),
          "The prefix " + p + " means " + mean2 + ". Put " + p + " in front of " + b2 + " to get " + w2 + ", which means " + d2 + ".",
          "Which word means " + d2 + "?"
        );
        if (form2 === 2) return mc(
          "What does the word <b>" + w2 + "</b> mean?",
          "",
          cap2(d2),
          p === "un" ? some(["Very " + b2, "Too " + b2, "Almost " + b2, "More " + b2 + " than before", cap2(b2) + " again"], 3) : some(others2.filter((o) => o !== "un"), 3).map((o) => cap2(PRE[o][1](b2))),
          "Break the word at the prefix: " + p + " plus " + b2 + ". The prefix " + p + " means " + mean2 + ", so " + w2 + " means " + d2 + ".",
          "What does the word " + w2 + " mean?"
        );
        return mc(
          "What does the prefix in <b>" + w2 + "</b> mean?",
          "",
          cap2(mean2),
          some(others2.map((o) => cap2(PRE[o][0])).filter((x, i, a) => a.indexOf(x) === i && x !== cap2(mean2)), 3),
          "The prefix is " + p + ". It means " + mean2 + ", so " + w2 + " means " + d2 + ".",
          "Look at the word " + w2 + ". What does its prefix mean?"
        );
      }
      const s = pick(sk), [mean, def, bases, wr] = SUF[s], b = pick(bases), w = glue(b, s), d = def(b);
      const form = g >= 4 ? rint(1, 3) : L === 1 ? 1 : rint(1, 3);
      if (form === 1) return mc(
        "Which word means <i>" + d + "</i>?",
        "",
        w,
        wr.map((x) => glue(b, x)),
        "The suffix " + s + " means " + mean + ". Add it to " + b + " to get " + w + ", which means " + d + ".",
        "Which word means " + d + "?"
      );
      const others = Object.keys(SUF).filter((x) => x !== s);
      if (form === 2) {
        const alt = s === "ful" || s === "less" ? ["Without " + b, "Full of " + b, "Before " + b, "After " + b, "Not enough " + b, "Too much " + b] : s === "er" ? ["To " + b + " again", "Not able to " + b, "To " + b + " ahead of time", "A place to " + b] : s === "able" ? ["A person who " + b + (/(ch|sh|s|x)$/.test(b) ? "es" : "s"), "To " + b + " again", "To " + b + " too much", "To " + b + " wrongly"] : ["Not " + b, "The most " + b, "In " + an(b) + " way", "The state of being " + b, "To make something " + b, "Too " + b];
        return mc(
          "What does the word <b>" + w + "</b> mean?",
          "",
          cap2(d),
          alt.filter((x) => x.toLowerCase() !== d.toLowerCase()),
          "Break the word at the suffix: " + b + " plus " + s + ". The suffix " + s + " means " + mean + ", so " + w + " means " + d + ".",
          "What does the word " + w + " mean?"
        );
      }
      return mc(
        "What does the suffix in <b>" + w + "</b> mean?",
        "",
        cap2(mean),
        some(others, 3).map((o) => cap2(SUF[o][0])),
        "The suffix is " + s + ". It means " + mean + ", so " + w + " means " + d + ".",
        "Look at the word " + w + ". What does its suffix mean?"
      );
    }
    const SYL = {
      1: ["cat", "dog", "sun", "tree", "fish", "bird", "cake", "ball", "moon", "frog", "train", "bread", "school", "friend", "light", "snake", "cloud", "plant", "jump", "smile", "street", "stretch", "strength", "thought"],
      2: ["apple", "tiger", "rabbit", "window", "pencil", "monkey", "flower", "garden", "basket", "picnic", "doctor", "sister", "pocket", "button", "kitten", "table", "water", "rocket", "dragon", "puppet", "winter", "candle", "music", "planet", "robot", "cookie", "zebra", "lemon", "cactus", "harvest", "journey", "village", "compass", "lantern", "thunder"],
      3: ["banana", "elephant", "dinosaur", "umbrella", "butterfly", "computer", "tomato", "potato", "kangaroo", "octopus", "hamburger", "basketball", "grandmother", "strawberry", "pineapple", "adventure", "remember", "wonderful", "bicycle", "telephone", "hospital", "crocodile", "gigantic", "discover", "volcano", "tornado", "astronaut", "important", "vacation", "microscope", "carpenter", "yesterday", "tomorrow", "fantastic", "September", "October", "November", "December"],
      4: ["watermelon", "caterpillar", "calculator", "helicopter", "television", "alligator", "kindergarten", "dictionary", "macaroni", "avocado", "rhinoceros", "harmonica", "information", "education", "community", "discovery", "photography", "celebration", "population", "impossible", "invisible", "independent", "motorcycle", "supermarket", "thermometer", "emergency", "experiment", "geography", "transportation", "conversation", "activity", "ability", "elevator", "escalator", "binoculars", "asparagus", "pepperoni", "armadillo", "salamander", "tarantula"],
      5: ["refrigerator", "hippopotamus", "vocabulary", "imagination", "university", "electricity", "opportunity", "multiplication", "communication", "auditorium", "cafeteria", "unbelievable", "investigation", "personality", "international", "congratulations", "anniversary", "abbreviation", "curiosity", "planetarium", "organization", "examination", "pronunciation", "determination", "mathematical", "alphabetical"]
    };
    const RHY = [
      [["weigh", "play", "they", "gray", "sleigh", "obey", "tray", "prey"], ["key", "height", "eye"]],
      [["key", "tree", "sea", "ski", "flea", "knee", "three", "bee"], ["they", "pie", "break"]],
      [["blue", "shoe", "two", "flew", "through", "zoo", "true", "chew"], ["though", "toe", "sew"]],
      [["toe", "grow", "though", "sew", "dough", "snow", "know", "ago"], ["through", "cow", "shoe"]],
      [["bear", "chair", "there", "square", "pear", "hair", "stare", "wear"], ["ear", "here", "fear"]],
      [["light", "kite", "height", "write", "bite", "knight", "quite", "flight"], ["weight", "eight", "quit"]],
      [["rain", "plane", "reign", "chain", "lane", "vein", "train", "crane"], ["ran", "mean", "mine"]],
      [["bird", "word", "heard", "herd", "third", "stirred", "blurred"], ["beard", "cord", "lord"]],
      [["door", "four", "more", "roar", "pour", "floor", "store", "soar"], ["hour", "sour", "flour"]],
      [["here", "deer", "near", "pier", "cheer", "steer", "clear", "year"], ["there", "bear", "wear"]],
      [["mail", "whale", "tale", "snail", "veil", "scale", "trail", "pale"], ["wall", "meal", "mile"]],
      [["shoes", "choose", "lose", "news", "blues", "cruise", "snooze", "bruise"], ["goes", "toes", "chose"]],
      [["tough", "stuff", "rough", "puff", "enough", "cuff", "bluff"], ["though", "cough", "through"]],
      [["good", "wood", "could", "should", "would", "stood", "hood"], ["food", "mood", "blood"]],
      [["blood", "mud", "flood", "bud", "thud"], ["food", "good", "wood"]],
      [["bread", "said", "head", "red", "bed", "thread", "fed", "led"], ["bead", "paid", "braid"]],
      [["son", "sun", "done", "one", "fun", "run", "won", "ton"], ["gone", "bone", "on"]],
      [["home", "comb", "foam", "roam", "dome", "chrome"], ["come", "some", "bomb"]],
      [["cow", "now", "how", "bough", "plow", "wow", "allow"], ["low", "grow", "tough"]],
      [["caught", "thought", "bought", "taught", "fought", "brought"], ["laugh", "drought", "though"]]
    ];
    const PW = {
      bee: "🐝",
      bus: "🚌",
      bed: "🛏️",
      bear: "🐻",
      boat: "⛵",
      book: "📖",
      banana: "🍌",
      bell: "🔔",
      bat: "🦇",
      cat: "🐱",
      cow: "🐮",
      car: "🚗",
      cake: "🎂",
      key: "🔑",
      corn: "🌽",
      candle: "🕯️",
      dog: "🐶",
      duck: "🦆",
      door: "🚪",
      deer: "🦌",
      dice: "🎲",
      fish: "🐟",
      fox: "🦊",
      fire: "🔥",
      foot: "🦶",
      fork: "🍴",
      goat: "🐐",
      gift: "🎁",
      guitar: "🎸",
      ghost: "👻",
      hat: "🎩",
      horse: "🐴",
      house: "🏠",
      hand: "✋",
      heart: "❤️",
      hammer: "🔨",
      hen: "🐔",
      lion: "🦁",
      leaf: "🍃",
      lemon: "🍋",
      lock: "🔒",
      moon: "🌙",
      mouse: "🐭",
      monkey: "🐵",
      milk: "🥛",
      map: "🗺️",
      nose: "👃",
      nut: "🥜",
      pig: "🐷",
      pizza: "🍕",
      pear: "🍐",
      pencil: "✏️",
      penguin: "🐧",
      pumpkin: "🎃",
      rabbit: "🐰",
      rain: "🌧️",
      ring: "💍",
      rocket: "🚀",
      rose: "🌹",
      robot: "🤖",
      sun: "☀️",
      sock: "🧦",
      soap: "🧼",
      tiger: "🐯",
      turtle: "🐢",
      tent: "⛺",
      tooth: "🦷",
      whale: "🐳",
      watch: "⌚",
      web: "🕸️",
      zebra: "🦓",
      cup: "🥤",
      ball: "⚽",
      star: "⭐",
      drum: "🥁",
      frog: "🐸",
      snake: "🐍"
    };
    const ONSET = {
      b: ["bee", "bus", "bed", "bear", "boat", "book", "banana", "bell", "bat", "ball"],
      k: ["cat", "cow", "car", "cake", "key", "corn", "candle", "cup"],
      d: ["dog", "duck", "door", "deer", "dice"],
      f: ["fish", "fox", "fire", "foot", "fork"],
      g: ["goat", "gift", "guitar", "ghost"],
      h: ["hat", "horse", "house", "hand", "heart", "hammer", "hen"],
      l: ["lion", "leaf", "lemon", "lock"],
      m: ["moon", "mouse", "monkey", "milk", "map"],
      n: ["nose", "nut"],
      p: ["pig", "pizza", "pear", "pencil", "penguin", "pumpkin"],
      r: ["rabbit", "rain", "ring", "rocket", "rose", "robot"],
      s: ["sun", "sock", "soap"],
      t: ["tiger", "turtle", "tent", "tooth"],
      w: ["whale", "watch", "web"],
      z: ["zebra"]
    };
    const CODA = {
      t: ["cat", "hat", "bat", "goat", "boat", "foot", "nut", "tent", "gift", "ghost"],
      g: ["dog", "pig", "frog"],
      n: ["sun", "moon", "lion", "hen", "corn", "rain", "lemon", "pumpkin", "penguin"],
      k: ["duck", "sock", "lock", "book", "fork", "milk", "cake", "snake"],
      p: ["cup", "soap", "map"],
      l: ["ball", "bell", "whale", "pencil", "candle", "turtle"],
      r: ["bear", "car", "door", "deer", "pear", "star", "fire", "tiger", "hammer", "guitar"],
      s: ["bus", "house", "mouse", "dice", "horse"],
      m: ["drum"]
    };
    const lab = (w) => PW[w] + " " + cap2(w);
    function soundQ(map, where) {
      const keys = Object.keys(map).filter((k2) => map[k2].length >= 2), k = pick(keys), two = some(map[k], 2), t = two[0], a = two[1];
      const wr = [];
      shuffle(Object.keys(map).filter((x) => x !== k)).forEach((o) => {
        const c = map[o].filter((w) => w !== t && w !== a && (where === "start" ? true : map[k].indexOf(w) < 0));
        if (c.length && wr.length < 3) wr.push(pick(c));
      });
      const Q = q(
        "Which word " + (where === "start" ? "starts" : "ends") + " with the same sound as <b>" + t + "</b>? " + PW[t],
        "",
        shuffle([{ label: lab(a), say: a, correct: true }].concat(wr.map((w) => ({ label: lab(w), say: w, correct: false })))),
        "Say them slowly: " + t + ", " + a + ". They " + (where === "start" ? "start" : "end") + " with the same sound.",
        "Which word " + (where === "start" ? "starts" : "ends") + " with the same sound as " + t + "? Say each picture name out loud."
      );
      return Q.choices.length === 4 ? Q : null;
    }
    const SILENT = ["comb b", "climb b", "lamb b", "doubt b", "debt b", "tomb b", "plumber b", "limb b", "numb b", "crumb b", "scent c", "scissors c", "ascend c", "crescent c", "descend c", "sign g", "design g", "assign g", "campaign g", "resign g", "hour h", "honest h", "ghost h", "honor h", "knot k", "knit k", "knob k", "half l", "salmon l", "talk l", "walk l", "yolk l", "calf l", "autumn n", "column n", "hymn n", "solemn n", "receipt p", "raspberry p", "cupboard p", "island s", "aisle s", "listen t", "fasten t", "moisten t", "wrist w", "wrap w", "sword w", "written w", "answer w", "wrinkle w"];
    function silentQ() {
      const [word, s] = pick(SILENT).split(" "), rest = [];
      word.split("").forEach((c) => {
        if (c !== s && rest.indexOf(c) < 0 && "aeiou".indexOf(c) < 0) rest.push(c);
      });
      if (word.split(s).length !== 2 || rest.length < 2) return null;
      const Q = mc("Which letter is silent in <b>" + word + "</b>?", "", s, shuffle(rest).slice(0, 3), "Say " + word + " slowly and listen for each letter. You write the " + s + ", but you never hear it.", "Which letter is silent in the word " + word + "?");
      if (Q) Q.nosay = true;
      return Q;
    }
    function wSnd(L, g) {
      const t = g <= 1 ? pick(["start", "end", "count", "start", "which"]) : g === 2 ? pick(["count", "which", "most", "rhyme", "end"]) : g === 3 ? pick(["count", "which", "most", "rhyme", "rhyme"]) : pick(["silent", "silent", "silent", "count", "which", "most"]);
      KT = t;
      if (t === "silent") return silentQ();
      if (t === "start") return soundQ(ONSET, "start");
      if (t === "end") return soundQ(CODA, "end");
      const SY = g <= 1 ? { 1: SYL[1].slice(0, 18), 2: SYL[2].slice(0, 22), 3: SYL[3].slice(0, 18), 4: SYL[4].slice(0, 12), 5: SYL[5] } : SYL;
      const lo = g <= 2 ? 1 : 2, hi = g === 0 ? 3 : g === 1 ? L === 3 ? 4 : 3 : g === 2 ? 4 : g === 3 && L === 1 ? 4 : 5;
      if (t === "count") {
        const n = rint(g >= 4 ? 3 : lo, hi), w = pick(SY[n]);
        return nq(
          "How many syllables are in <b>" + w + "</b>?",
          "",
          n,
          [n + 1, n - 1, n + 2],
          1,
          7,
          "",
          "Say " + w + " slowly and clap once for every beat. You clap " + n + " time" + (n > 1 ? "s" : "") + ".",
          "How many syllables are in the word " + w + "? Say it slowly and clap the beats. " + w + "."
        );
      }
      if (t === "which") {
        const n = rint(Math.max(lo, 2), hi), a = pick(SY[n]), wr2 = shuffle([1, 2, 3, 4, 5].filter((x) => x !== n && x >= lo && x <= hi + (hi < 5 ? 1 : 0))).slice(0, 3).map((x) => pick(SY[x]));
        if (wr2.length < 3) {
          wr2.push(pick(SY[n === 2 ? 3 : 2].filter((x) => wr2.indexOf(x) < 0)));
        }
        const Q2 = mc("Which word has exactly " + n + " syllables?", "", a, wr2, "Clap the beats in each word. " + cap2(a) + " has " + n + " beats.", "Which word has exactly " + n + " syllables? Clap the beats in each word.");
        if (Q2) Q2.nosay = false;
        return Q2;
      }
      if (t === "most") {
        const ns = shuffle([1, 2, 3, 4, 5].filter((x) => x >= lo && x <= hi)).slice(0, 4);
        if (ns.length < 3) return null;
        const mx = Math.max.apply(null, ns), least = rint(0, 1) === 1 && g >= 2, key = least ? Math.min.apply(null, ns) : mx, ws = ns.map((x) => [x, pick(SY[x])]);
        const a = ws.filter((x) => x[0] === key)[0][1];
        return mc(
          "Which word has the " + (least ? "fewest" : "most") + " syllables?",
          "",
          a,
          ws.filter((x) => x[0] !== key).map((x) => x[1]),
          "Clap the beats in each word. " + cap2(a) + " has " + key + " beat" + (key > 1 ? "s" : "") + ", the " + (least ? "fewest" : "most") + " of the group.",
          "Which word has the " + (least ? "fewest" : "most") + " syllables? Clap the beats in each word."
        );
      }
      const f = pick(RHY), two = some(f[0], 2);
      const other = shuffle(RHY.filter((x) => x !== f)).slice(0, 2).map((x) => pick(x[0].filter((w) => f[0].indexOf(w) < 0 && f[1].indexOf(w) < 0)));
      const wr = L === 1 ? [pick(f[1])].concat(other) : some(f[1], 2).concat(other.slice(0, 1));
      const Q = mc(
        "Which word rhymes with <b>" + two[0] + "</b>?",
        "",
        two[1],
        wr.filter((w) => f[0].indexOf(w) < 0),
        "Say them out loud: " + two[0] + ", " + two[1] + ". They end with the same sound, even though the endings are spelled differently. The other words only look close.",
        "Which word rhymes with " + two[0] + "? Read each choice out loud."
      );
      if (Q) Q.nosay = true;
      return Q;
    }
    const HOMO = [
      [2, "their", "there|they're", "The twins left ___ boots by the door.", "Their shows that something belongs to them. The boots belong to the twins."],
      [2, "there", "their|they're", "Put the box over ___, next to the lamp.", "There names a place."],
      [2, "they're", "their|there", "___ going to the park after lunch.", "They're is short for they are. They are going to the park."],
      [2, "their", "there|they're", "The birds built ___ nest in the oak tree.", "Their shows that something belongs to them. The nest belongs to the birds."],
      [2, "there", "their|they're", "Is ___ any milk left in the jug?", "There is used with is and are to say that something exists."],
      [2, "they're", "their|there", "I think ___ still waiting for the bus.", "They're is short for they are. They are still waiting."],
      [2, "to", "too|two", "We walked ___ the library after school.", "To shows where someone is going."],
      [2, "too", "to|two", "This soup is ___ hot to eat.", "Too means more than enough."],
      [2, "two", "to|too", "Maya has ___ pet turtles.", "Two is the number 2."],
      [2, "too", "to|two", "May I come ___?", "Too can also mean also."],
      [2, "to", "too|two", "Give the ball ___ your sister.", "To shows who gets something."],
      [2, "two", "to|too", "The recipe needs ___ eggs.", "Two is the number 2."],
      [2, "your", "you're", "Is this ___ jacket?", "Your shows that something belongs to you."],
      [2, "you're", "your", "___ the fastest runner on the team.", "You're is short for you are. You are the fastest runner."],
      [2, "your", "you're", "Please zip ___ backpack.", "Your shows that something belongs to you."],
      [2, "you're", "your", "I heard ___ moving to a new house.", "You're is short for you are. You are moving."],
      [2, "its", "it's", "The dog wagged ___ tail.", "Its shows that something belongs to it. The tail belongs to the dog."],
      [2, "it's", "its", "___ time to line up for lunch.", "It's is short for it is. It is time to line up."],
      [2, "its", "it's", "The tree lost ___ leaves in the fall.", "Its shows that something belongs to it. The leaves belong to the tree."],
      [2, "it's", "its", "I think ___ going to rain today.", "It's is short for it is. It is going to rain."],
      [2, "hear", "here", "Did you ___ that owl?", "You hear with your ears. Hear has the word ear inside it."],
      [2, "here", "hear", "Please bring the map over ___.", "Here names a place."],
      [2, "know", "no", "Do you ___ how to tie a bow?", "To know something is to have it in your mind."],
      [2, "no", "know", "There is ___ juice left.", "No means not any."],
      [2, "write", "right", "Please ___ your name at the top.", "You write with a pencil."],
      [2, "right", "write", "Turn ___ at the stop sign.", "Right is a direction, the opposite of left."],
      [2, "buy", "by|bye", "We will ___ apples at the market.", "To buy is to pay for something."],
      [2, "by", "buy|bye", "The cat sat ___ the window.", "By means next to."],
      [2, "sea", "see", "The ship sailed across the ___.", "The sea is the ocean."],
      [2, "see", "sea", "I can ___ a rainbow.", "You see with your eyes."],
      [2, "sun", "son", "The ___ rises in the east.", "The sun is the star that lights the day."],
      [2, "son", "sun", "Mr. Lee walked his ___ to school.", "A son is a boy child."],
      [2, "eight", "ate", "A spider has ___ legs.", "Eight is the number 8."],
      [2, "ate", "eight", "We ___ lunch outside.", "Ate tells that someone had food in the past."],
      [2, "won", "one", "Our team ___ the game.", "Won tells that someone came in first."],
      [2, "one", "won", "I have ___ sister.", "One is the number 1."],
      [2, "blew", "blue", "The wind ___ my hat off.", "Blew tells what the wind did."],
      [2, "blue", "blew", "The sky is ___ today.", "Blue is a color."],
      [3, "who's", "whose", "___ coming to the party on Friday?", "Who's is short for who is. Who is coming to the party?"],
      [3, "whose", "who's", "___ lunch box is this?", "Whose asks who something belongs to."],
      [3, "than", "then", "A cheetah is faster ___ a lion.", "Than is used to compare two things."],
      [3, "then", "than", "We ate dinner, and ___ we washed the dishes.", "Then tells what happened next."],
      [3, "weather", "whether", "The ___ was too stormy for a picnic.", "Weather is rain, sun, wind and snow."],
      [3, "whether", "weather", "I cannot decide ___ to walk or ride my bike.", "Whether is used when there is a choice between two things."],
      [3, "piece", "peace", "May I have a ___ of that pie?", "A piece is a part of something. You can remember it as a piece of pie."],
      [3, "peace", "piece", "The two countries signed a treaty to keep the ___.", "Peace means no fighting."],
      [3, "where", "wear", "___ did you leave your shoes?", "Where asks about a place."],
      [3, "wear", "where", "I will ___ my blue coat today.", "You wear clothes."],
      [3, "week", "weak", "We have a spelling quiz every ___.", "A week is seven days."],
      [3, "weak", "week", "After the flu, Dad felt too ___ to lift the box.", "Weak means not strong."],
      [3, "through", "threw", "The train rolled ___ a long tunnel.", "Through means in one side and out the other."],
      [3, "threw", "through", "Leo ___ the ball to first base.", "Threw tells that someone tossed something in the past."],
      [3, "knew", "new", "Ada ___ every answer on the quiz.", "Knew is the past of know."],
      [3, "new", "knew", "We moved into a ___ apartment.", "New is the opposite of old."],
      [3, "hole", "whole", "The rabbit hopped into a ___ in the ground.", "A hole is an opening."],
      [3, "whole", "hole", "He ate the ___ sandwich by himself.", "Whole means all of it."],
      [3, "plane", "plain", "The ___ landed ten minutes early.", "A plane flies."],
      [3, "plain", "plane", "She likes ___ rice with no sauce.", "Plain means with nothing added."],
      [3, "brake", "break", "Press the ___ to slow the bike.", "A brake stops a bike or a car."],
      [3, "break", "brake", "Be careful not to ___ the glass.", "To break something is to crack it into pieces."],
      [3, "meet", "meat", "We will ___ at the front gate at noon.", "To meet is to come together."],
      [3, "meat", "meet", "A lion eats ___.", "Meat is food that comes from animals."],
      [3, "rode", "road", "She ___ her horse along the trail.", "Rode is the past of ride."],
      [3, "road", "rode", "The ___ was closed for repairs.", "A road is what cars drive on."],
      [3, "tale", "tail", "Grandpa told a tall ___ about a giant fish.", "A tale is a story."],
      [3, "tail", "tale", "The fox has a bushy ___.", "A tail is part of an animal."],
      [3, "weight", "wait", "The nurse checked the height and ___ of the baby.", "Weight tells how heavy something is."],
      [3, "wait", "weight", "Please ___ for the light to turn green.", "To wait is to stay until something happens."],
      [3, "would", "wood", "___ you like more soup?", "Would is used to ask politely."],
      [3, "wood", "would", "The cabin is built of ___.", "Wood comes from trees."],
      [3, "flour", "flower", "Mix the ___ and eggs in a bowl.", "Flour is the powder used for baking."],
      [3, "flower", "flour", "A bee landed on the ___.", "A flower grows on a plant."],
      [3, "hour", "our", "The movie lasts one ___.", "An hour is sixty minutes."],
      [3, "our", "hour", "We painted ___ fence white.", "Our shows that something belongs to us."],
      [3, "herd", "heard", "A ___ of elephants crossed the river.", "A herd is a group of animals."],
      [3, "heard", "herd", "We ___ thunder in the distance.", "Heard is the past of hear."],
      [3, "pair", "pear", "I need a new ___ of socks.", "A pair is two things that go together."],
      [3, "pear", "pair", "She ate a ripe ___ at lunch.", "A pear is a fruit."],
      [3, "sale", "sail", "The store has shoes on ___ this week.", "A sale is a time when prices are lower."],
      [3, "sail", "sale", "The boat raised its ___.", "A sail catches the wind."],
      [4, "affect", "effect", "The storm did not ___ our plans.", "Affect is an action. It means to change something."],
      [4, "effect", "affect", "The new rule had a big ___ on recess.", "An effect is a result. Here it follows the word a, so it names a thing."],
      [4, "except", "accept", "Everyone ___ Omar finished the race.", "Except means leaving out."],
      [4, "accept", "except", "She was proud to ___ the award.", "To accept is to take what is offered."],
      [4, "past", "passed", "The bus drove ___ our stop.", "Past tells where the bus went. Drove is already the action word."],
      [4, "passed", "past", "He ___ the salt across the table.", "Passed is the action. It is the past of pass."],
      [4, "allowed", "aloud", "Dogs are not ___ in the museum.", "Allowed means permitted."],
      [4, "aloud", "allowed", "The teacher read the poem ___.", "Aloud means out loud."],
      [4, "loose", "lose", "My front tooth is ___.", "Loose means not tight."],
      [4, "lose", "loose", "Try not to ___ your ticket.", "To lose something is to no longer have it."],
      [4, "dessert", "desert", "We had peach pie for ___.", "Dessert is the sweet food after a meal."],
      [4, "desert", "dessert", "Very little rain falls in the ___.", "A desert is dry land."],
      [4, "quiet", "quite", "The library was ___ during reading time.", "Quiet means making little sound."],
      [4, "quite", "quiet", "That hill is ___ steep.", "Quite means very."],
      [4, "advice", "advise", "My coach gave me good ___.", "Advice is the thing you are given. It follows the word good, so it names a thing."],
      [4, "advise", "advice", "Doctors ___ people to drink water.", "Advise is the action of giving advice."],
      [4, "breath", "breathe", "Take a deep ___ before you dive.", "A breath is the air you take in. It names a thing."],
      [4, "breathe", "breath", "Fish ___ through gills.", "Breathe is the action."],
      [4, "led", "lead", "The guide ___ us to the waterfall yesterday.", "Led is the past of lead."],
      [5, "principal", "principle", "The ___ greeted students at the front door.", "A principal is the leader of a school."],
      [5, "principle", "principal", "Honesty is an important ___ to live by.", "A principle is a rule or belief."],
      [5, "capital", "capitol", "Atlanta is the ___ of Georgia.", "A capital is the city where a government is based."],
      [5, "capitol", "capital", "Lawmakers meet inside the state ___ building.", "A capitol is the building where lawmakers meet."],
      [5, "stationery", "stationary", "She wrote the note on flowered ___.", "Stationery is writing paper."],
      [5, "stationary", "stationery", "The parked truck stayed ___ all day.", "Stationary means not moving."],
      [5, "coarse", "course", "Sandpaper feels ___.", "Coarse means rough."],
      [5, "course", "coarse", "The runners followed the ___ through the park.", "A course is a path."]
    ];
    const PAST2 = [
      ["go", "went"],
      ["see", "saw"],
      ["eat", "ate"],
      ["run", "ran"],
      ["come", "came"],
      ["give", "gave"],
      ["take", "took"],
      ["make", "made"],
      ["find", "found"],
      ["tell", "told"],
      ["sit", "sat"],
      ["say", "said"],
      ["fly", "flew"],
      ["grow", "grew"],
      ["know", "knew"],
      ["draw", "drew"],
      ["sing", "sang"],
      ["swim", "swam"],
      ["fall", "fell"],
      ["win", "won"],
      ["hide", "hid"],
      ["ride", "rode"],
      ["think", "thought"],
      ["bring", "brought"],
      ["buy", "bought"],
      ["catch", "caught"],
      ["teach", "taught"],
      ["write", "wrote"],
      ["drive", "drove"],
      ["speak", "spoke"],
      ["break", "broke"],
      ["choose", "chose"],
      ["freeze", "froze"],
      ["throw", "threw"],
      ["blow", "blew"],
      ["begin", "began"],
      ["drink", "drank"],
      ["ring", "rang"],
      ["stand", "stood"],
      ["build", "built"],
      ["send", "sent"],
      ["keep", "kept"],
      ["sleep", "slept"],
      ["feel", "felt"],
      ["leave", "left"],
      ["meet", "met"],
      ["hold", "held"],
      ["bite", "bit"],
      ["wear", "wore"],
      ["tear", "tore"],
      ["sell", "sold"],
      ["lose", "lost"],
      ["pay", "paid"],
      ["hear", "heard"],
      ["forget", "forgot"],
      ["shake", "shook"],
      ["steal", "stole"],
      ["wake", "woke"],
      ["dig", "dug"],
      ["hang", "hung"],
      ["stick", "stuck"],
      ["sweep", "swept"],
      ["bend", "bent"],
      ["lend", "lent"],
      ["spend", "spent"],
      ["become", "became"],
      ["creep", "crept"],
      ["kneel", "knelt"],
      ["sting", "stung"],
      ["swing", "swung"],
      ["shrink", "shrank"],
      ["spring", "sprang"],
      ["rise", "rose"],
      ["forgive", "forgave"],
      ["understand", "understood"],
      ["seek", "sought"],
      ["arise", "arose"],
      ["mistake", "mistook"],
      ["withdraw", "withdrew"],
      ["overcome", "overcame"],
      ["weave", "wove"],
      ["strike", "struck"]
    ];
    const PLUR = [
      ["child", "children"],
      ["foot", "feet"],
      ["tooth", "teeth"],
      ["mouse", "mice"],
      ["goose", "geese"],
      ["man", "men"],
      ["woman", "women"],
      ["leaf", "leaves"],
      ["wolf", "wolves"],
      ["knife", "knives"],
      ["life", "lives"],
      ["shelf", "shelves"],
      ["loaf", "loaves"],
      ["half", "halves"],
      ["calf", "calves"],
      ["thief", "thieves"],
      ["elf", "elves"],
      ["sheep", "sheep"],
      ["deer", "deer"],
      ["moose", "moose"],
      ["ox", "oxen"],
      ["cactus", "cacti"],
      ["potato", "potatoes"],
      ["tomato", "tomatoes"],
      ["hero", "heroes"],
      ["echo", "echoes"],
      ["baby", "babies"],
      ["city", "cities"],
      ["story", "stories"],
      ["penny", "pennies"],
      ["berry", "berries"],
      ["butterfly", "butterflies"],
      ["monkey", "monkeys"],
      ["key", "keys"],
      ["toy", "toys"],
      ["valley", "valleys"],
      ["box", "boxes"],
      ["fox", "foxes"],
      ["bus", "buses"],
      ["dish", "dishes"],
      ["watch", "watches"],
      ["bench", "benches"],
      ["glass", "glasses"],
      ["quiz", "quizzes"],
      ["piano", "pianos"],
      ["photo", "photos"],
      ["chief", "chiefs"],
      ["belief", "beliefs"],
      ["fungus", "fungi"],
      ["nucleus", "nuclei"],
      ["crisis", "crises"],
      ["oasis", "oases"],
      ["axis", "axes"],
      ["species", "species"],
      ["series", "series"]
    ];
    const SPELL2 = {
      2: ["because", "friend", "people", "would", "could", "should", "little", "again", "every", "pretty", "school", "about", "before", "always", "around", "animal", "picture", "together", "tomorrow", "Saturday", "birthday", "breakfast", "laugh", "enough", "through", "thought", "answer", "minute", "brother", "mother", "another", "morning", "children", "something", "sometimes", "beautiful", "favorite", "surprise", "special", "caught"],
      3: ["different", "believe", "until", "probably", "usually", "finally", "really", "happened", "beginning", "February", "Wednesday", "library", "neighbor", "science", "question", "remember", "suddenly", "although", "especially", "disappear", "straight", "strength", "important", "exciting", "decided", "address", "already", "country", "cousin", "couple", "double", "trouble", "weather", "receive", "calendar", "thousand", "business", "ocean", "machine", "island"],
      4: ["separate", "definitely", "necessary", "occasion", "restaurant", "vegetable", "temperature", "environment", "government", "knowledge", "language", "measure", "treasure", "pleasure", "character", "excellent", "experience", "immediately", "interesting", "opposite", "particular", "peculiar", "possible", "recommend", "rhythm", "scissors", "sincerely", "soldier", "stomach", "successful", "thorough", "tongue", "variety", "vehicle", "foreign", "forty", "ninety", "guard", "muscle", "weird"],
      5: ["accommodate", "embarrass", "conscience", "conscious", "curiosity", "disastrous", "exaggerate", "existence", "familiar", "fascinate", "guarantee", "independent", "interrupt", "mischievous", "noticeable", "occurrence", "parallel", "privilege", "pronunciation", "relevant", "sufficient", "symbol", "twelfth", "vacuum", "apparent", "appreciate", "committee", "communicate", "competition", "convenience", "criticize", "desperate", "equipment", "explanation", "frequently", "identity", "marvelous", "nuisance", "persuade", "recognize", "secretary", "shoulder", "signature"]
    };
    const EXTRA = {
      your: "youre",
      "you're": "youre",
      its: "its'",
      "it's": "its'",
      "who's": "whos",
      whose: "whos",
      hear: "hair",
      here: "hair",
      know: "on",
      no: "on",
      write: "rite",
      right: "rite",
      sea: "she",
      see: "she",
      sun: "soon",
      son: "soon",
      eight: "at",
      ate: "at",
      won: "own",
      one: "own",
      blew: "blow",
      blue: "blow",
      than: "them",
      then: "them",
      weather: "wetter",
      whether: "wetter",
      piece: "peas",
      peace: "peas",
      where: "were",
      wear: "were",
      week: "wake",
      weak: "wake",
      through: "though",
      threw: "though",
      knew: "know",
      new: "know",
      hole: "hall",
      whole: "hall",
      plane: "plan",
      plain: "plan",
      brake: "brick",
      break: "brick",
      meet: "met",
      meat: "met",
      rode: "rod",
      road: "rod",
      tale: "tall",
      tail: "tall",
      weight: "wet",
      wait: "wet",
      would: "world",
      wood: "world",
      flour: "flow",
      flower: "flow",
      hour: "are",
      our: "are",
      herd: "hard",
      heard: "hard",
      pair: "pare",
      pear: "pare",
      sale: "sell",
      sail: "sell",
      affect: "afford",
      effect: "afford",
      except: "expect",
      accept: "expect",
      past: "pass",
      passed: "pass",
      allowed: "allow",
      aloud: "allow",
      loose: "loss",
      lose: "loss",
      quiet: "quit",
      quite: "quit",
      breath: "breadth",
      breathe: "breadth",
      coarse: "curse",
      course: "curse",
      led: "lid"
    };
    const RULES = [[/([b-df-hj-np-tv-z])\1/, "$1"], [/ie/, "ei"], [/ei/, "ie"], [/tion/, "shun"], [/ough/, "uff"], [/ight/, "ite"], [/ph/, "f"], [/ea/, "ee"], [/ee/, "ea"], [/ou/, "ow"], [/ai/, "ay"], [/au/, "aw"], [/able$/, "ible"], [/ible$/, "able"], [/ance$/, "ence"], [/ence$/, "ance"], [/ant$/, "ent"], [/ent$/, "ant"], [/le$/, "el"], [/ar$/, "er"], [/or$/, "er"], [/er$/, "ur"], [/ure$/, "er"], [/ous$/, "us"], [/ful$/, "full"], [/ly$/, "ley"], [/ce/, "se"], [/ci/, "si"], [/sc/, "s"], [/ck/, "k"], [/qu/, "kw"], [/ch/, "k"], [/ua/, "a"], [/ui/, "u"], [/eo/, "e"], [/mb$/, "m"], [/([^aeiou])([aeiou])([bdglmnprst])([aeiouy])/, "$1$2$3$3$4"]];
    const RULES2 = [[/a/, "e"], [/e/, "a"], [/i/, "e"], [/o/, "u"], [/u/, "o"], [/([^aeiou])y$/, "$1ey"], [/e$/, ""]];
    const REALWORDS = { "abut": 1, "advise": 1, "anser": 1, "anther": 1, "ata": 1, "avise": 1, "bake": 1, "beak": 1, "beath": 1, "belive": 1, "blaw": 1, "bother": 1, "boy": 1, "breath": 1, "breek": 1, "breth": 1, "calender": 1, "caracter": 1, "carse": 1, "cold": 1, "corse": 1, "cours": 1, "curse": 1, "desert": 1, "dessert": 1, "dobule": 1, "eery": 1, "fasciate": 1, "fiend": 1, "floor": 1, "fluor": 1, "four": 1, "friand": 1, "gard": 1, "haar": 1, "hard": 1, "hare": 1, "heer": 1, "her": 1, "herd": 1, "hol": 1, "knaw": 1, "lad": 1, "leed": 1, "loos": 1, "los": 1, "lose": 1, "maat": 1, "machin": 1, "marvellous": 1, "meat": 1, "meet": 1, "moter": 1, "naw": 1, "ona": 1, "opposit": 1, "paar": 1, "pace": 1, "pain": 1, "pane": 1, "pease": 1, "peece": 1, "peer": 1, "pest": 1, "petty": 1, "pice": 1, "pictura": 1, "plan": 1, "pleaser": 1, "plein": 1, "plene": 1, "queet": 1, "quet": 1, "quit": 1, "rally": 1, "rite": 1, "rod": 1, "roed": 1, "rude": 1, "saa": 1, "sal": 1, "salle": 1, "sea": 1, "see": 1, "sele": 1, "shool": 1, "soddenly": 1, "solder": 1, "son": 1, "spacial": 1, "stationary": 1, "stoach": 1, "streight": 1, "strenth": 1, "stright": 1, "sun": 1, "tael": 1, "tal": 1, "tala": 1, "teil": 1, "tele": 1, "than": 1, "theer": 1, "then": 1, "there": 1, "thew": 1, "thir": 1, "though": 1, "thraw": 1, "three": 1, "through": 1, "togue": 1, "tought": 1, "trew": 1, "trough": 1, "waar": 1, "waird": 1, "weak": 1, "week": 1, "were": 1, "wether": 1, "whare": 1, "wher": 1, "wight": 1, "wird": 1, "wite": 1, "wold": 1, "woold": 1, "writ": 1, "wun": 1, "yore": 1, "your": 1 };
    function missp(w, all) {
      const out = [], add = (s) => {
        if (s !== w && out.indexOf(s) < 0 && s.length > 2 && !REALWORDS[s.toLowerCase()]) out.push(s);
      };
      (all ? RULES : shuffle(RULES)).forEach((r) => {
        if ((all || out.length < 3) && r[0].test(w)) add(w.replace(r[0], r[1]));
      });
      (all ? RULES2 : shuffle(RULES2)).forEach((r) => {
        if ((all || out.length < 3) && r[0].test(w.slice(1))) add(w.charAt(0) + w.slice(1).replace(r[0], r[1]));
      });
      if (w.length >= 5) {
        const idx = [];
        for (let i = 1; i < w.length - 2; i++) idx.push(i);
        (all ? idx : shuffle(idx)).forEach((i) => {
          if (all || out.length < 3) {
            if (w[i] !== w[i + 1]) add(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
          }
          if (all || out.length < 3) add(w.slice(0, i) + w.slice(i + 1));
        });
      }
      return out;
    }
    const CONTR = [
      ["do not", "don't"],
      ["can not", "can't"],
      ["is not", "isn't"],
      ["are not", "aren't"],
      ["was not", "wasn't"],
      ["were not", "weren't"],
      ["did not", "didn't"],
      ["does not", "doesn't"],
      ["has not", "hasn't"],
      ["have not", "haven't"],
      ["had not", "hadn't"],
      ["will not", "won't"],
      ["would not", "wouldn't"],
      ["could not", "couldn't"],
      ["should not", "shouldn't"],
      ["I am", "I'm"],
      ["you are", "you're"],
      ["we are", "we're"],
      ["they are", "they're"],
      ["he is", "he's"],
      ["she is", "she's"],
      ["it is", "it's"],
      ["that is", "that's"],
      ["what is", "what's"],
      ["who is", "who's"],
      ["I will", "I'll"],
      ["you will", "you'll"],
      ["we will", "we'll"],
      ["they will", "they'll"],
      ["she will", "she'll"],
      ["I have", "I've"],
      ["we have", "we've"],
      ["they have", "they've"],
      ["you have", "you've"],
      ["I would", "I'd"],
      ["let us", "let's"]
    ];
    const ADJ = { d: ["big", "hot", "sad", "thin", "wet", "red", "mad", "fit", "dim", "flat"], y: ["happy", "funny", "busy", "easy", "heavy", "pretty", "silly", "early", "noisy", "lucky", "sunny", "tiny", "angry", "hungry"], e: ["large", "nice", "wide", "safe", "brave", "close", "cute", "late", "fine", "simple", "gentle"], p: ["tall", "fast", "kind", "cold", "small", "short", "long", "young", "strong", "quick", "clean", "deep", "sweet", "loud", "dark"] };
    function wSgt(L, g) {
      if (g <= 1 && L < 2) return null;
      const band = clamp(Math.max(2, g) + (L === 3 ? 1 : 0) - (L === 1 ? 1 : 0), 2, 5);
      const t = g <= 1 ? "homo" : g === 2 ? pick(["homo", "homo", "past", "plural", "contr", "adj"]) : pick(["homo", "homo", "past", "unpast", "plural", "spell", "wrong", "wrong", "adj", "contr"]);
      KT = t;
      if (t === "homo") {
        const pool = HOMO.filter((h2) => h2[0] <= band && h2[0] >= band - 2), h = pick(pool.length ? pool : HOMO.filter((x) => x[0] === 2));
        const first = /^___/.test(h[3]), fix = (s) => first ? cap2(s) : s, others = h[2].split("|");
        const wr2 = others.slice();
        if (wr2.length < 2) {
          if (EXTRA[h[1]]) wr2.push(EXTRA[h[1]]);
          else missp(h[1]).slice(0, 1).forEach((x) => wr2.push(x));
        }
        const Q2 = mc('Which word finishes the sentence?<br><span class="passage">' + h[3] + "</span>", "", fix(h[1]), wr2.map(fix), h[4], "Which word finishes this sentence? " + h[3].replace("___", "blank"));
        if (Q2) {
          Q2.nosay = true;
          Q2.domain = "Vocabulary";
        }
        return Q2;
      }
      if (t === "past") {
        const n = PAST2.length, top = band === 2 ? 22 : band === 3 ? 44 : band === 4 ? 66 : n, lo = band <= 3 ? 0 : band === 4 ? 22 : 44, v = PAST2[rint(lo, top - 1)], b = v[0], p = v[1];
        const ed = /e$/.test(b) ? b + "d" : b + "ed";
        const Q2 = mc(
          "Today I <b>" + b + "</b>. Yesterday I ___.",
          "",
          p,
          [ed, /e$/.test(p) ? p + "d" : p + "ed", /e$/.test(b) ? b.slice(0, -1) + "ing" : b + "ing"].filter((x) => x !== p),
          "Most action words add ed for the past, but " + b + " does not follow that rule. The past of " + b + " is " + p + ".",
          "Today I " + b + ". Yesterday I blank. Which word fits?"
        );
        if (Q2) {
          Q2.nosay = true;
          Q2.domain = "Vocabulary";
        }
        return Q2;
      }
      if (t === "plural") {
        const n = PLUR.length, top = band === 2 ? 17 : band === 3 ? 35 : band === 4 ? 47 : n, v = PLUR[rint(band <= 3 ? 0 : 17, top - 1)], one2 = v[0], many2 = v[1];
        const cut = one2.slice(0, -1), st = one2.replace(/fe?$/, "");
        const c = (/us$/.test(one2) && /i$/.test(many2) ? [one2 + "i", cut.slice(0, -1) + "is", one2 + "s"] : /is$/.test(one2) ? [one2 + "es", cut.slice(0, -1) + "i", one2 + "s"] : /ies$/.test(one2) ? [one2 + "es", one2 + "s", cut] : /fe?$/.test(one2) ? [one2 + "s", st + "vs", st + "fes", one2 + "es"] : /[^aeiou]y$/.test(one2) ? [one2 + "s", one2 + "es", cut + "is"] : /[aeiou]y$/.test(one2) ? [cut + "ies", one2 + "es", cut + "is"] : /o$/.test(one2) ? /oes$/.test(many2) ? [one2 + "s", one2 + "se", cut + "ies"] : [one2 + "es", one2 + "se", cut + "ies"] : /(x|s|sh|ch|z)$/.test(one2) ? [one2 + "s", one2 + "ies", one2 + "en", one2 + "es"] : many2 === one2 ? [one2 + "s", one2 + "es", one2 + "en"] : [one2 + "s", one2 + "es", many2 + "s"]).filter((x) => x !== many2 && x !== one2);
        const Q2 = mc(
          "One <b>" + one2 + "</b>. Two ___.",
          "",
          many2,
          [...new Set(c)],
          (many2 === one2 ? "Some words stay the same for one and for many. " : "") + "The word for more than one " + one2 + " is " + many2 + ".",
          "One " + one2 + ". Two blank. Which word fits?"
        );
        if (Q2) {
          Q2.nosay = true;
          Q2.domain = "Vocabulary";
        }
        return Q2;
      }
      if (t === "unpast") {
        const v = PAST2[rint(0, PAST2.length - 1)], b = v[0], p = v[1];
        const Q2 = mc(
          "Yesterday I <b>" + p + "</b>. Today I ___.",
          "",
          b,
          [p + "s", /e$/.test(b) ? b + "d" : b + "ed", /e$/.test(b) ? b.slice(0, -1) + "ing" : b + "ing"].filter((x) => x !== b),
          cap2(p) + " is the past of " + b + ". For today, use " + b + ".",
          "Yesterday I " + p + ". Today I blank. Which word fits?"
        );
        if (Q2) {
          Q2.nosay = true;
          Q2.domain = "Vocabulary";
        }
        return Q2;
      }
      if (t === "contr") {
        const c = pick(CONTR), long = c[0], sh = c[1], bare = sh.replace("'", ""), i = sh.indexOf("'");
        const wr2 = [bare, bare.slice(0, i - 1) + "'" + bare.slice(i - 1), bare + "'", bare.slice(0, i + 1) + "'" + bare.slice(i + 1)].filter((x) => x !== sh && x.length > 2);
        const Q2 = mc(
          "Which is the correct short way to write <b>" + long + "</b>?",
          "",
          sh,
          [...new Set(wr2)],
          "The apostrophe takes the place of the letters that are left out. " + cap2(long) + " becomes " + sh + ".",
          "Which is the correct short way to write " + long + "? Look carefully at each choice."
        );
        if (Q2) {
          Q2.nosay = true;
          Q2.domain = "Vocabulary";
        }
        return Q2;
      }
      if (t === "adj") {
        const cls = pick(["d", "y", "e", "p"]), b = pick(ADJ[cls]), end = pick(["er", "est"]), last = b.slice(-1), cut = b.slice(0, -1);
        const right = cls === "d" ? b + last + end : cls === "y" ? cut + "i" + end : cls === "e" ? cut + end : b + end;
        const c = [b + end, b + last + end, cut + "i" + end, cut + end, b + "i" + end, b + end.slice(1)];
        const why = cls === "d" ? cap2(b) + " is a short word that ends in one vowel and one consonant, so the last letter doubles: " + right + "." : cls === "y" ? "Change the y to i before adding " + end + ": " + right + "." : cls === "e" ? cap2(b) + " already ends in e, so only " + end.slice(1) + " is added: " + right + "." : "Nothing changes in " + b + ". Just add " + end + ": " + right + ".";
        const Q2 = mc("Add <b>" + end + "</b> to <b>" + b + "</b>. Which spelling is correct?", "", right, [...new Set(c)].filter((x) => x !== right && x !== b), why, "Add " + end + " to the word " + b + ". Which spelling is correct? Look carefully at each choice.");
        if (Q2) {
          Q2.nosay = true;
          Q2.domain = "Vocabulary";
        }
        return Q2;
      }
      if (t === "wrong") {
        const ws = some([...new Set(SPELL2[band].concat(SPELL2[Math.max(2, band - 1)]))], 4), w2 = ws[0], m = missp(w2);
        if (!m.length) return null;
        const Q2 = mc(
          "Three of these words are spelled correctly. Which one is spelled <b>wrong</b>?",
          "",
          m[0],
          ws.slice(1),
          "The correct spelling is " + w2 + ". The other three words are spelled the right way.",
          "Three of these words are spelled correctly. Which one is spelled wrong? Look carefully at each choice."
        );
        if (Q2) {
          Q2.nosay = true;
          Q2.domain = "Vocabulary";
          Q2.kx = w2;
        }
        return Q2;
      }
      const w = pick(SPELL2[band]), wr = missp(w);
      if (wr.length < 3) return null;
      const Q = mc("Which spelling is correct?", "", w, wr.slice(0, 3), "Say it in parts and check each part: " + w + ". The other spellings change or drop letters.", "One of these spellings is correct. Which one is it? Look carefully at each choice.");
      if (Q) {
        Q.nosay = true;
        Q.domain = "Vocabulary";
      }
      return Q;
    }
    const HAB = { grass: "the grasslands", arctic: "the Arctic", desert: "the desert", rain: "the rainforest", ocean: "the ocean", ice: "Antarctica", pond: "ponds and streams", forest: "the forest" };
    const KIND = { mammal: ["a mammal", "mammals"], bird: ["a bird", "birds"], reptile: ["a reptile", "reptiles"], fish: ["a fish", "fish"], amphibian: ["an amphibian", "amphibians"] };
    const DIET = { plants: ["eats only plants", "eat only plants"], meat: ["eats only other animals", "eat only other animals"], both: ["eats both plants and animals", "eat plants and animals"] };
    const YOUNG = { live: ["is born alive", "are born alive"], eggs: ["hatches from an egg", "hatch from eggs"] };
    const ANI = [
      ["lion", "mammal", "grass", "meat", "fur", "live"],
      ["zebra", "mammal", "grass", "plants", "fur", "live"],
      ["giraffe", "mammal", "grass", "plants", "fur", "live"],
      ["elephant", "mammal", "grass", "plants", "thick, wrinkled skin", "live"],
      ["ostrich", "bird", "grass", "both", "feathers", "eggs"],
      ["kangaroo", "mammal", "grass", "plants", "fur", "live"],
      ["polar bear", "mammal", "arctic", "meat", "fur", "live"],
      ["snowy owl", "bird", "arctic", "meat", "feathers", "eggs"],
      ["Arctic hare", "mammal", "arctic", "plants", "fur", "live"],
      ["camel", "mammal", "desert", "plants", "fur", "live"],
      ["desert tortoise", "reptile", "desert", "plants", "a hard shell", "eggs"],
      ["Gila monster", "reptile", "desert", "meat", "scales", "eggs"],
      ["sloth", "mammal", "rain", "plants", "fur", "live"],
      ["jaguar", "mammal", "rain", "meat", "fur", "live"],
      ["macaw", "bird", "rain", "plants", "feathers", "eggs"],
      ["poison dart frog", "amphibian", "rain", "meat", "smooth, moist skin", "eggs"],
      ["capuchin monkey", "mammal", "rain", "both", "fur", "live"],
      ["green iguana", "reptile", "rain", "plants", "scales", "eggs"],
      ["dolphin", "mammal", "ocean", "meat", "smooth skin", "live"],
      ["blue whale", "mammal", "ocean", "meat", "smooth skin", "live"],
      ["sea otter", "mammal", "ocean", "meat", "fur", "live"],
      ["tuna", "fish", "ocean", "meat", "scales", "eggs"],
      ["clownfish", "fish", "ocean", "both", "scales", "eggs"],
      ["emperor penguin", "bird", "ice", "meat", "feathers", "eggs"],
      ["bullfrog", "amphibian", "pond", "meat", "smooth, moist skin", "eggs"],
      ["beaver", "mammal", "pond", "plants", "fur", "live"],
      ["mallard duck", "bird", "pond", "both", "feathers", "eggs"],
      ["painted turtle", "reptile", "pond", "both", "a hard shell", "eggs"],
      ["black bear", "mammal", "forest", "both", "fur", "live"],
      ["raccoon", "mammal", "forest", "both", "fur", "live"],
      ["white-tailed deer", "mammal", "forest", "plants", "fur", "live"],
      ["gray wolf", "mammal", "forest", "meat", "fur", "live"],
      ["great horned owl", "bird", "forest", "meat", "feathers", "eggs"],
      ["red fox", "mammal", "forest", "both", "fur", "live"],
      ["koala", "mammal", "forest", "plants", "fur", "live"],
      ["box turtle", "reptile", "forest", "both", "a hard shell", "eggs"],
      ["wood frog", "amphibian", "forest", "meat", "smooth, moist skin", "eggs"]
    ];
    const AT = ["kind", "home", "food", "cover", "young"];
    const one = (a, k) => k === 1 ? "is " + KIND[a[1]][0] : k === 2 ? "lives in " + HAB[a[2]] : k === 3 ? DIET[a[3]][0] : k === 4 ? "is covered with " + a[4] : YOUNG[a[5]][0];
    const both = (v, k) => k === 1 ? "are " + KIND[v][1] : k === 2 ? "live in " + HAB[v] : k === 3 ? DIET[v][1] : k === 4 ? "are covered with " + v : YOUNG[v][1];
    const oneV = (v, k) => k === 1 ? "is " + KIND[v][0] : k === 2 ? "lives in " + HAB[v] : k === 3 ? DIET[v][0] : k === 4 ? "is covered with " + v : YOUNG[v][0];
    const vals = (k) => [...new Set(ANI.map((a) => a[k]))];
    function about(a, ks) {
      const s = { 1: "The " + a[0] + " is " + KIND[a[1]][0] + ".", 2: "It lives in " + HAB[a[2]] + ".", 3: "It " + DIET[a[3]][0] + ".", 4: "Its body is covered with " + a[4] + ".", 5: "A baby " + a[0] + " " + YOUNG[a[5]][0] + "." };
      return ks.map((k) => s[k]).join(" ");
    }
    function animalOne(L, g) {
      const a = pick(ANI), ks = [1].concat(some([2, 3, 4, 5], g === 0 ? 2 : 3).sort()), k = pick(ks.filter((x) => x !== 5)), p = about(a, ks);
      const qs = { 1: "What kind of animal is the " + a[0] + "?", 2: "Where does the " + a[0] + " live?", 3: "What does the " + a[0] + " eat?", 4: "What covers the body of the " + a[0] + "?" };
      const say = (v) => k === 1 ? cap2(KIND[v][0]) : k === 2 ? cap2(HAB[v].replace(/^the (?=[a-z])/, "In the ").replace(/^ponds/, "In ponds").replace(/^Antarctica/, "In Antarctica").replace(/^the Arctic/, "In the Arctic")) : k === 3 ? cap2(DIET[v][1].replace(/^eat /, "")) : cap2(v);
      const Q = mc(
        '<span class="passage">' + p + "</span>" + qs[k],
        "",
        say(a[k]),
        some(vals(k).filter((v) => v !== a[k]), 3).map(say),
        "The passage tells you. Find the sentence about it: the " + a[0] + " " + one(a, k) + ".",
        "Listen to this. " + p + " Now here is the question. " + qs[k]
      );
      if (Q) Q.domain = INF_D;
      return Q;
    }
    function animalTwo(L, g) {
      const two = some(ANI, 2), a = two[0], b = two[1], same = [1, 2, 3, 4, 5].filter((k) => a[k] === b[k]), diff = [1, 2, 3, 4, 5].filter((k) => a[k] !== b[k]);
      const p = about(a, [1, 2, 3, 4, 5]) + "<br><br>" + about(b, [1, 2, 3, 4, 5]), sp = about(a, [1, 2, 3, 4, 5]) + " " + about(b, [1, 2, 3, 4, 5]);
      const t = L === 1 ? pick(["alike", "diff"]) : pick(["alike", "diff", "who", "who"]);
      const neither = (k) => pick(vals(k).filter((v) => v !== a[k] && v !== b[k]));
      let Q = null;
      if (t === "alike" && same.length) {
        const k = pick(same), wr = [];
        diff.forEach((d) => {
          wr.push("Both " + both(a[d], d));
          wr.push("Both " + both(b[d], d));
        });
        same.concat(diff).forEach((d) => {
          const v = neither(d);
          if (v) wr.push("Both " + both(v, d));
        });
        const text = "What is one way the " + a[0] + " and the " + b[0] + " are alike?";
        Q = mc('<span class="passage">' + p + "</span>" + text, "", "Both " + both(a[k], k), wr, "Check each choice against both animals. The passage says the " + a[0] + " " + one(a, k) + ", and so does the " + b[0] + ".", "Listen to this. " + sp + " Now here is the question. " + text);
      } else if (t === "diff" || t === "alike" && !same.length) {
        if (!diff.length) return null;
        const k = pick(diff), st = (x, y, ph) => "The " + x[0] + " " + ph + ", but the " + y[0] + (/^is /.test(ph) ? " is not" : " does not"), wr = [st(b, a, one(a, k))];
        same.forEach((s) => wr.push(st(a, b, one(a, s))));
        [1, 2, 3, 4, 5].forEach((d) => {
          const v = neither(d);
          if (v) wr.push(rint(0, 1) ? st(a, b, oneV(v, d)) : st(b, a, oneV(v, d)));
        });
        const text = "What is one way the " + a[0] + " and the " + b[0] + " are different?";
        Q = mc('<span class="passage">' + p + "</span>" + text, "", st(a, b, one(a, k)), wr, "Check each choice against both animals. The " + a[0] + " " + one(a, k) + ", but the " + b[0] + " " + one(b, k) + ".", "Listen to this. " + sp + " Now here is the question. " + text);
      } else {
        const k = pick([1, 2, 3, 4, 5]), mode = pick(["a", "b", "both", "neither"]);
        const v = mode === "a" ? a[k] : mode === "b" ? b[k] : mode === "both" ? same.length ? a[pick(same)] : null : neither(k);
        if (v == null) return null;
        const kk = mode === "both" ? same.filter((s) => a[s] === v)[0] : k, ha = a[kk] === v, hb = b[kk] === v;
        const ans = ha && hb ? "Both animals" : ha ? "The " + a[0] : hb ? "The " + b[0] : "Neither animal";
        const text = "A scientist is looking for an animal that " + oneV(v, kk) + ". Which animal from the passage fits?";
        Q = mc(
          '<span class="passage">' + p + "</span>" + text,
          "",
          ans,
          ["Both animals", "The " + a[0], "The " + b[0], "Neither animal"].filter((x) => x !== ans),
          "Test the clue against each animal. The " + a[0] + " " + one(a, kk) + ". The " + b[0] + " " + one(b, kk) + ".",
          "Listen to this. " + sp + " Now here is the question. " + text
        );
      }
      if (Q) Q.domain = INF_D;
      return Q;
    }
    const HOW = [
      ["How to plant a seed", ["Fill a pot with soil.", "Poke a small hole in the soil.", "Drop the seed into the hole.", "Cover the seed with soil.", "Water the soil a little each day."]],
      ["How to make a cheese sandwich", ["Put two slices of bread on a plate.", "Lay a slice of cheese on one slice.", "Add a leaf of lettuce.", "Put the second slice of bread on top.", "Cut the sandwich in half."]],
      ["How to wash your hands", ["Wet your hands with water.", "Rub soap on your hands.", "Scrub for twenty seconds.", "Rinse the soap away.", "Dry your hands with a clean towel."]],
      ["How to mail a letter", ["Write your letter.", "Fold it and slide it into an envelope.", "Write the address on the front.", "Stick a stamp in the corner.", "Drop the envelope in a mailbox."]],
      ["How to make lemonade", ["Squeeze the juice from four lemons.", "Pour the juice into a pitcher.", "Stir in half a cup of sugar.", "Add four cups of cold water.", "Pour the lemonade over ice."]],
      ["How to build a snowman", ["Roll a large snowball for the base.", "Roll a medium snowball and set it on the base.", "Roll a small snowball for the head.", "Press in stones for the eyes and mouth.", "Add a carrot for the nose."]],
      ["How to borrow a library book", ["Search the shelves for a book you like.", "Carry the book to the front desk.", "Hand your library card to the librarian.", "Wait while the librarian scans the book.", "Bring the book back before the due date."]],
      ["How to brush your teeth", ["Wet your toothbrush.", "Squeeze on a small dab of toothpaste.", "Brush every tooth for two minutes.", "Spit out the toothpaste.", "Rinse your toothbrush and put it away."]],
      ["How to fly a kite", ["Unwind a few feet of string.", "Hold the kite up with your back to the wind.", "Let the wind lift the kite.", "Let out more string as the kite climbs.", "Wind the string back in to bring the kite down."]],
      ["How to grow a bean in a jar", ["Line a jar with a damp paper towel.", "Slide a bean between the towel and the glass.", "Set the jar by a sunny window.", "Keep the towel damp every day.", "Watch for a root, then a green shoot."]],
      ["How to set the table", ["Put a plate at each seat.", "Lay a napkin to the left of each plate.", "Set a fork on top of each napkin.", "Place a knife and spoon to the right of each plate.", "Set a glass above each knife."]],
      ["How to make a paper airplane", ["Fold a sheet of paper in half the long way, then open it.", "Fold the top two corners in to the center line.", "Fold the slanted edges in to the center line again.", "Fold the plane in half along the center line.", "Fold each wing down and let it fly."]],
      ["How to pack for a hike", ["Check the weather report.", "Fill a bottle with water.", "Pack a snack and a small first aid kit.", "Tie on sturdy shoes.", "Tell a grown-up which trail you will take."]],
      ["How to make a bird feeder", ["Tie a string to the top of a pine cone.", "Spread sunflower butter over the pine cone.", "Roll the pine cone in birdseed.", "Hang the pine cone from a branch.", "Watch quietly for birds to come."]]
    ];
    const HOW_UP = [
      ["How paper is recycled", ["Workers sort the used paper by type.", "Machines mix the paper with water to make a soft pulp.", "Screens catch the staples and glue.", "Rollers press the clean pulp into thin, flat sheets.", "Heated drums dry the sheets into new paper."]],
      ["How honey is made", ["A worker bee sips nectar from flowers.", "She carries the nectar back to the hive.", "Other bees pass the nectar from mouth to mouth.", "They fan the nectar with their wings until it thickens.", "They seal the finished honey under a cap of wax."]],
      ["How to test which paper towel holds the most water", ["Cut one square of the same size from each brand.", "Fill identical cups with the same amount of water.", "Dip each square in its own cup for ten seconds.", "Measure the water left in each cup.", "Compare the results and write a conclusion."]],
      ["How a city cleans its drinking water", ["Pumps bring water in from a river or lake.", "Workers add a chemical that makes bits of dirt clump together.", "The heavy clumps sink to the bottom of a tank.", "The clear water passes through layers of sand and gravel.", "A small amount of chlorine kills any germs that are left."]],
      ["How to make a simple compass", ["Stroke a sewing needle with one end of a magnet about fifty times.", "Fill a shallow bowl with water.", "Float a small slice of cork in the bowl.", "Rest the needle on top of the cork.", "Wait until the needle settles along a north and south line."]],
      ["How chocolate is made", ["Farmers cut ripe pods from cacao trees.", "The beans rest under leaves for several days to build flavor.", "The beans dry in the sun.", "A factory roasts the beans and removes the shells.", "Machines grind the beans into a smooth paste for chocolate."]],
      ["How to make a sundial", ["Push a straight stick into flat, sunny ground.", "Begin at nine in the morning.", "Mark the tip of the shadow with a stone.", "Write the hour on that stone.", "Repeat the marking every hour until late afternoon."]],
      ["How archaeologists study a site", ["They divide the ground into numbered squares with string.", "They scrape away thin layers of soil with small tools.", "They photograph each object before anyone moves it.", "They clean and label the objects in a lab.", "They write a report that explains what the objects show."]],
      ["How bread dough rises", ["Yeast wakes up in warm water.", "The baker mixes the yeast with flour and salt.", "Kneading stretches the dough until it is smooth.", "The yeast gives off gas that puffs up the dough.", "The oven sets the dough into a light loaf."]],
      ["How a book is published", ["An author sends a finished draft to a publisher.", "An editor suggests changes to the draft.", "A designer plans the cover and the pages.", "A printer makes thousands of copies.", "Trucks deliver the copies to stores and libraries."]],
      ["How to plan a fair survey", ["Choose one clear question to answer.", "Decide which group of people you want to learn about.", "Pick people from that group at random.", "Ask every person the question in the same words.", "Show the answers in a graph."]],
      ["How a caterpillar becomes a butterfly", ["A butterfly lays a tiny egg on a leaf.", "A caterpillar hatches and eats for weeks.", "The caterpillar forms a hard case called a chrysalis.", "Its body changes completely inside the case.", "An adult butterfly pushes out and dries its wings."]],
      ["How a dam makes electricity", ["A dam holds back a deep lake of river water.", "Gates open and let the water rush down a tunnel.", "The moving water spins the blades of a turbine.", "The turbine turns a generator that makes electricity.", "Power lines carry the electricity to homes."]],
      ["How to write a science report", ["State the question you tried to answer.", "Predict what you think will happen.", "List the materials and the steps you followed.", "Record the results in a table.", "Explain whether the results matched your prediction."]]
    ];
    function howUp(L) {
      const h = pick(HOW_UP), st = h[1], low = (s) => s.charAt(0).toLowerCase() + s.slice(1).replace(/\.$/, "");
      const p = "<b>" + h[0] + "</b><br>" + st.join(" "), t = L === 1 ? pick(["before", "after"]) : pick(["before", "between", "order", "not"]);
      let text, ans, why, wr = null;
      const q1 = (s) => "“" + s + "”";
      if (t === "before") {
        const i = rint(1, 4);
        text = "What happens right before this step? " + q1(st[i]);
        ans = st[i - 1];
        why = "Find the step in the passage, then look at the sentence just before it: " + st[i - 1];
      } else if (t === "after") {
        const i = rint(0, 3);
        text = "What happens right after this step? " + q1(st[i]);
        ans = st[i + 1];
        why = "Find the step in the passage, then look at the very next sentence: " + st[i + 1];
      } else if (t === "between") {
        const i = rint(0, 2);
        text = "What happens between these two steps? " + q1(st[i]) + " and " + q1(st[i + 2]);
        ans = st[i + 1];
        why = "Find both steps. One sentence sits between them: " + st[i + 1];
      } else if (t === "not") {
        const i = rint(2, 3);
        text = "Which step has NOT happened yet when this is done? " + q1(st[i]);
        ans = st[rint(i + 1, 4)];
        wr = st.slice(0, i);
        why = "Every other choice comes earlier in the passage. This one comes later: " + ans;
      } else {
        text = "Which of these happens first?";
        const c = some([0, 1, 2, 3, 4], 4).sort((a, b) => a - b);
        ans = st[c[0]];
        wr = c.slice(1).map((i) => st[i]);
        why = "Put the choices in the order of the passage. The earliest one is: " + ans;
      }
      const Q = mc('<span class="passage">' + p + "</span>" + text, "", ans, wr || st.filter((s) => s !== ans && text.indexOf(s) < 0), why, "Listen to the passage. " + h[0] + ". " + st.join(" ") + " Now here is the question. " + text);
      if (Q) Q.domain = INF_D;
      return Q;
    }
    function howTo(L, g) {
      if (g >= 4) return howUp(L);
      const h = pick(HOW), st = h[1], low = (s) => s.charAt(0).toLowerCase() + s.slice(1).replace(/\.$/, "");
      const p = "<b>" + h[0] + "</b><br>" + st.map((s, i) => i + 1 + ". " + s).join("<br>"), sp = h[0] + ". " + st.map((s, i) => ["First", "Second", "Third", "Fourth", "Last"][i] + ", " + low(s) + ".").join(" ");
      const t = L === 1 || g === 0 ? pick(["first", "last", "after"]) : pick(["after", "after", "before", "before", "last"]);
      let text, ans, why;
      if (t === "first") {
        text = "What is the first thing to do?";
        ans = st[0];
        why = "Step 1 comes first: " + st[0];
      } else if (t === "last") {
        text = "What is the last thing to do?";
        ans = st[4];
        why = "Step 5 is the last one: " + st[4];
      } else if (t === "after") {
        const i = rint(0, 3);
        text = "What do you do right after you " + low(st[i]) + "?";
        ans = st[i + 1];
        why = "That is step " + (i + 1) + ". The very next step is step " + (i + 2) + ": " + st[i + 1];
      } else {
        const i = rint(1, 4);
        text = "What do you do right before you " + low(st[i]) + "?";
        ans = st[i - 1];
        why = "That is step " + (i + 1) + ". The step just before it is step " + i + ": " + st[i - 1];
      }
      const Q = mc('<span class="passage">' + p + "</span>" + text, "", ans, st.filter((s) => s !== ans), why, "Listen to the steps. " + sp + " Now here is the question. " + text);
      if (Q) Q.domain = INF_D;
      return Q;
    }
    const CMP = [["older", "younger", "oldest", "youngest"], ["taller", "shorter", "tallest", "shortest"], ["faster", "slower", "fastest", "slowest"]];
    function orderQ(L, g) {
      const n = g <= 2 ? 3 : g >= 4 ? L === 1 ? 4 : 5 : L === 1 ? 3 : 4, c = pick(CMP), names = some(NM, n);
      const facts = [];
      for (let i = 0; i < n - 1; i++) facts.push(rint(0, 1) || L === 1 && g <= 1 ? names[i] + " is " + c[0] + " than " + names[i + 1] + "." : names[i + 1] + " is " + c[1] + " than " + names[i] + ".");
      const p = (L === 1 ? facts : shuffle(facts)).join(" ");
      const t = n === 3 ? pick(["top", "bottom", "mid"]) : n === 5 ? pick(["mid", "second", "true", "true", "bottom"]) : pick(["top", "bottom", "second", "true"]);
      const order = "From " + c[2] + " to " + c[3] + ", the order is " + names.join(", ") + ".";
      let text, ans, wr;
      if (t === "top") {
        text = "Who is the " + c[2] + "?";
        ans = names[0];
        wr = names.slice(1);
      } else if (t === "bottom") {
        text = "Who is the " + c[3] + "?";
        ans = names[n - 1];
        wr = names.slice(0, n - 1);
      } else if (t === "mid") {
        const m = (n - 1) / 2;
        text = "Who is in the middle?";
        ans = names[m];
        wr = names.filter((x, i) => i !== m);
      } else if (t === "second") {
        text = "Who is the second " + c[2] + "?";
        ans = names[1];
        wr = names.filter((x, i) => i !== 1);
      } else {
        const i = rint(0, n - 3), j = i + 2;
        text = "Which sentence must be true?";
        ans = names[i] + " is " + c[0] + " than " + names[j];
        wr = [names[j] + " is " + c[0] + " than " + names[i], names[n - 1] + " is the " + c[2], names[0] + " is " + c[1] + " than " + names[n - 1]];
      }
      const Q = mc('<span class="passage">' + p + "</span>" + text, "", ans, wr, "Line the clues up one at a time. " + order, "Listen to the clues. " + p + " Now here is the question. " + text);
      if (Q) Q.domain = LIT_D;
      return Q;
    }
    const LESSON = [
      "Asking for help is a smart thing to do.",
      "Practice makes hard things easier.",
      "Telling the truth is better than hiding a mistake.",
      "Sharing can make a good thing even better.",
      "Good things can take time, so be patient.",
      "Getting ready ahead of time saves trouble later.",
      "Trying something new can lead to a happy surprise.",
      "Working together gets a big job done.",
      "A small kind act can help someone feel welcome.",
      "Take good care of the things you borrow.",
      "Listening carefully to directions prevents mistakes.",
      "It is fine to be different from everyone else."
    ];
    const TALES = [
      [
        "{N} wanted the big atlas from the top shelf of the library. {He} stretched and hopped, but {he} could not reach it. {N} thought about climbing the shelf, but that did not seem safe. At last {he} walked to the desk and asked the librarian. The librarian brought a step stool, and soon {N} was turning the pages of the atlas.",
        "pleased",
        0,
        [7],
        [["What is the problem in this story?", "{N} cannot reach a book on the top shelf", "{N} cannot find the library", "{N} lost a library card", "The atlas has missing pages"], ["How is the problem solved?", "{N} asks the librarian for help", "{N} climbs up the shelf", "{N} picks a different book", "{N} goes home without a book"]]
      ],
      [
        "{N} could not play the new song on the piano. {His} fingers kept landing on the wrong keys. So {N} played the song slowly every day after school. By Friday, {his} fingers knew where to go. At the recital, {N} played the whole song without one mistake.",
        "proud",
        1,
        [4],
        [["What is the problem in this story?", "{N} keeps hitting the wrong keys", "The piano is broken", "{N} forgets about the recital", "{N} does not like the song"], ["How is the problem solved?", "{N} plays the song slowly every day", "{N} picks an easier song", "{N} asks a friend to play instead", "{N} skips the recital"]]
      ],
      [
        "{N} was painting at the kitchen table when {his} elbow bumped the jar. Blue paint splashed onto the rug. {N} thought about hiding the spot under a chair. Instead, {he} found Mom and told her what happened. Mom thanked {him} for being honest, and they scrubbed the rug together.",
        "relieved",
        2,
        [9, 7],
        [["What is the problem in this story?", "{N} spills paint on the rug", "{N} runs out of blue paint", "{N} cannot find a paintbrush", "The painting gets torn"], ["What does {N} do about the spill?", "{N} tells Mom what happened", "{N} hides the spot under a chair", "{N} blames the cat", "{N} paints over the rug"]]
      ],
      [
        "{N} brought a big bag of orange slices to soccer practice. {He} planned to eat every one. Then {he} saw that two teammates had forgotten their snacks. {N} passed the bag around the circle. Everyone laughed and talked while they ate, and {N} decided it was the best snack time of the season.",
        "happy",
        3,
        [8],
        [["What does {N} notice at practice?", "Two teammates forgot their snacks", "The team lost the game", "The oranges were sour", "Nobody came to practice"], ["What does {N} do with the orange slices?", "{N} passes the bag around", "{N} eats every slice alone", "{N} takes the bag back home", "{N} hides the bag"]]
      ],
      [
        "{N} planted carrot seeds in the garden on Monday. On Tuesday {he} checked the dirt, but nothing had changed. {He} checked on Wednesday and Thursday too. {N} wanted to dig the seeds up to look, but {he} kept watering and waiting. Two weeks later, tiny green tops poked out of the soil.",
        "excited",
        4,
        [1],
        [["What is the problem in this story?", "The seeds seem to take too long to grow", "A rabbit eats the carrots", "{N} forgets to plant the seeds", "The garden floods"], ["What does {N} do while the seeds grow?", "{N} keeps watering and waiting", "{N} digs up the seeds", "{N} plants flowers instead", "{N} stops watering the garden"]]
      ],
      [
        "The class trip to the pond was on Thursday. On Wednesday night, {N} set out rain boots, a jacket and a water bottle. Thursday morning was gray and drizzly. Some children had to stay under the shelter in wet sneakers. {N} splashed along the muddy path and found three frogs.",
        "glad",
        5,
        [],
        [["Why can {N} walk the muddy path?", "{N} set out boots and a jacket the night before", "{N} borrowed boots from a friend", "The rain stopped early", "The teacher carried {him}"], ["What is the weather like on the day of the trip?", "Gray and drizzly", "Hot and sunny", "Snowy and cold", "Windy and dry"]]
      ],
      [
        "{N} always ordered plain noodles at {his} aunt's restaurant. One day the kitchen ran out of noodles. {His} aunt set down a bowl of spicy bean stew instead. {N} took one tiny taste, then a bigger one. Soon the bowl was empty, and {N} asked if stew could be on the menu every week.",
        "delighted",
        6,
        [],
        [["What is the problem in this story?", "The restaurant is out of the food {N} always orders", "The stew is too hot to eat", "The restaurant is closed", "{N} is not hungry"], ["How can you tell that {N} likes the stew?", "{N} empties the bowl and asks for it every week", "{N} takes one tiny taste and stops", "{N} orders noodles again", "{N} gives the bowl back"]]
      ],
      [
        "A storm knocked branches all over the playground. {N} started dragging them to the fence, but there were far too many for one person. {He} called to the children on the swings. Ten pairs of hands joined in. Before the bell rang, the whole playground was clear.",
        "thankful",
        7,
        [0],
        [["What is the problem in this story?", "There are too many branches for one person to move", "The swings are broken", "The bell rings too early", "{N} cannot find the fence"], ["How is the problem solved?", "{N} calls other children to help", "{N} leaves the branches where they are", "{N} works faster alone", "{N} waits for the wind to move them"]]
      ],
      [
        'A new student named Bo stood alone by the wall at recess. {N} remembered how lonely {his} own first day had felt. {He} walked over and asked, "Do you want to play four square with us?" Bo nodded and smiled for the first time all morning. By the end of recess, Bo knew four new names.',
        "glad",
        8,
        [3],
        [["What is the problem in this story?", "A new student has no one to play with", "{N} loses the four square game", "Recess is cut short", "Bo forgets all the names"], ["How is the problem solved?", "{N} invites Bo to play", "Bo goes back inside", "A teacher starts a new game", "{N} plays alone"]]
      ],
      [
        '{N} borrowed a book about volcanoes from {his} cousin. {He} carried it in a zipped bag so the rain could not reach it. {He} washed {his} hands before turning the pages. When {he} finished, the book looked just as new as before. {His} cousin said, "You can borrow any book of mine."',
        "proud",
        9,
        [2],
        [["How does {N} keep the book dry?", "{N} carries it in a zipped bag", "{N} leaves it at home", "{N} wraps it in a towel", "{N} reads it under an umbrella"], ["Why does the cousin offer to lend more books?", "{N} took good care of the first one", "{N} paid for the book", "{N} read the book quickly", "The cousin does not like books"]]
      ],
      [
        'The art teacher said, "Let the glue dry before you add the glitter." {N} was whispering to a friend and missed it. {He} shook glitter onto the wet glue, and it slid into a sparkly puddle. {N} asked the teacher to say the directions again. {His} second card came out neat and bright.',
        "pleased",
        10,
        [0],
        [["What is the problem in this story?", "{N} misses the directions and the card is ruined", "The class runs out of glue", "{N} spills glue on a friend", "The teacher forgets the glitter"], ["How is the problem solved?", "{N} asks to hear the directions again and starts over", "{N} throws the glitter away", "A friend makes the card", "{N} adds more glue to the puddle"]]
      ],
      [
        "Everyone in the class drew a pet for the art show. There were nine dogs, eight cats and three fish. {N} drew {his} pet snail, Turbo, with a silver trail behind it. At first {he} worried that a snail was too strange. But at the show, visitors crowded around the snail picture and asked {N} all about Turbo.",
        "proud",
        11,
        [6],
        [["What does {N} worry about?", "That a pet snail is too strange", "That the art show is canceled", "That the drawing is too small", "That Turbo ran away"], ["What happens at the art show?", "Visitors crowd around the snail picture", "Nobody looks at the pictures", "{N} draws a dog instead", "The snail picture gets lost"]]
      ]
    ];
    const SADS = ["angry", "bored", "jealous", "frightened", "lonely", "gloomy"];
    const NONS = ["bloops", "razzies", "tivs", "wugs", "daxes", "zorps", "mips", "feps", "glorks", "snibs", "tazzles", "quims", "norks", "plims", "vosks", "greebs", "hodds", "jups", "lumbers", "yends"];
    const REALSYL = [["robins", "birds", "animals with feathers"], ["poodles", "dogs", "mammals"], ["roses", "flowers", "plants"], ["squares", "rectangles", "shapes with four sides"], ["trout", "fish", "animals that live in water"], ["oaks", "trees", "plants"], ["ants", "insects", "animals with six legs"], ["violins", "string instruments", "things that make music"]];
    function logicQ(L, g) {
      let A, B, C;
      const real = g <= 3 && L < 3;
      if (real) {
        const r = pick(REALSYL);
        A = r[0];
        B = r[1];
        C = r[2];
      } else {
        const n = some(NONS, 3);
        A = n[0];
        B = n[1];
        C = n[2];
      }
      const f = real ? 1 : rint(1, 4), all = (x, y) => "All " + x + " are " + y, no = (x, y) => "No " + x + " are " + y, sm = (x, y) => "Some " + x + " are " + y;
      let p, ans, wr, why;
      if (f === 1) {
        p = all(A, B) + ". " + all(B, C) + ".";
        ans = all(A, C);
        wr = [all(C, A), all(B, A), no(A, C)];
        why = "Every one of the " + A + " is inside the group of " + B + ", and every one of the " + B + " is inside the group of " + C + ". So all " + A + " are " + C + ". It does not work the other way around.";
      } else if (f === 2) {
        p = all(A, B) + ". " + no(B, C) + ".";
        ans = no(A, C);
        wr = [all(A, C), sm(A, C), all(C, B)];
        why = "Every one of the " + A + " is one of the " + B + ", and none of the " + B + " are " + C + ". So none of the " + A + " can be " + C + ".";
      } else if (f === 3) {
        p = all(A, B) + ". " + sm(A, C) + ".";
        ans = sm(B, C);
        wr = [all(B, C), no(B, C), all(C, A)];
        why = "Some " + A + " are " + C + ", and those same " + A + " are also " + B + ". So at least some " + B + " are " + C + ". The clues do not say anything about all of them.";
      } else {
        p = no(A, B) + ". " + all(C, A) + ".";
        ans = no(C, B);
        wr = [all(C, B), sm(C, B), all(A, C)];
        why = "Every one of the " + C + " is one of the " + A + ", and none of the " + A + " are " + B + ". So none of the " + C + " can be " + B + ".";
      }
      const text = "If both clues are true, which sentence must also be true?";
      const Q = mc('<span class="passage">' + p + "</span>" + text, "", ans, wr, why, "Listen to the clues. " + p + " " + text);
      if (Q) Q.domain = LIT_D;
      return Q;
    }
    function tale(L, g) {
      const i = rint(0, TALES.length - 1), s = TALES[i], girl = i % 2 === 0, N = (girl ? GIRL : BOY)[i % 12];
      const f = (x) => x.replace(/\{N\}/g, N).replace(/\{He\}/g, girl ? "She" : "He").replace(/\{he\}/g, girl ? "she" : "he").replace(/\{His\}/g, girl ? "Her" : "His").replace(/\{his\}/g, girl ? "her" : "his").replace(/\{him\}/g, girl ? "her" : "him");
      const p = f(s[0]), t = g >= 4 ? 3 : L === 1 ? rint(0, 1) : L === 2 ? rint(0, 2) : rint(1, 3);
      let text, ans, wr, why;
      if (t <= 1) {
        const c = s[4][t];
        text = f(c[0]);
        ans = f(c[1]);
        wr = c.slice(2).map(f);
        why = "Go back to the story and find the part that tells you. " + ans + ".";
      } else if (t === 2) {
        text = "How does " + N + " feel at the end of the story?";
        ans = cap2(s[1]);
        wr = some(SADS, 3).map(cap2);
        why = "Look at how the story ends. Things turn out well, so " + N + " feels " + s[1] + ".";
      } else {
        text = "What lesson does this story teach?";
        ans = LESSON[s[2]];
        wr = some(LESSON.filter((x, k) => k !== s[2] && s[3].indexOf(k) < 0), 3);
        why = "Think about what " + N + " does and how it turns out. The story shows this: " + ans;
      }
      const Q = mc('<span class="passage">' + p + "</span>" + text, "", ans, wr, why, "Listen to the story. " + p + " Now here is the question. " + text);
      if (Q) Q.domain = LIT_D;
      return Q;
    }
    function wSto(L, g) {
      const t = g === 0 ? pick(["one", "one", "how", "tale"]) : g === 1 ? pick(["one", "how", "tale", "order"]) : g === 2 ? pick(["one", "two", "how", "tale", "order"]) : g === 3 ? pick(["two", "two", "two", "order", "order", "how", "tale", "logic"]) : pick(["two", "two", "two", "order", "order", "logic", "logic", "logic", "tale", "how"]);
      KT = t;
      if (t === "logic") return logicQ(L, g);
      return t === "one" ? animalOne(L, g) : t === "two" ? animalTwo(L, g) : t === "how" ? howTo(L, g) : t === "tale" ? tale(L, g) : orderQ(L, g);
    }
    const KN = {
      shp: { sides: "Sides and corners", corners: "Sides and corners", find: "Finding shapes", most: "Finding shapes", cmp: "Sides and corners", array: "Rows and columns", perim: "Perimeter", missP: "Perimeter", area: "Area", missA: "Area", lshape: "Area", vol: "Volume", missV: "Volume", angle: "Angles", quad: "Angles", kind: "Angles", sym: "Symmetry", coord: "Coordinate grids", move: "Coordinate grids" },
      voc: { syn: "Words that mean the same", ant: "Opposites", ana: "Word analogies", odd: "Sorting words into groups", join: "Sorting words into groups" },
      snd: { start: "First and last sounds", end: "First and last sounds", count: "Counting syllables", which: "Counting syllables", most: "Counting syllables", rhyme: "Rhymes", silent: "Silent letters" },
      sgt: { homo: "Words that sound alike", past: "Past tense", unpast: "Past tense", plural: "Plurals", contr: "Contractions", adj: "Adding word endings", spell: "Spelling", wrong: "Spelling" },
      sto: { one: "Reading for facts", two: "Comparing two things", how: "Steps in order", tale: "Understanding stories", order: "Logic clues", logic: "Logic clues" },
      phn: { end: "Adding word endings", root: "Word roots", affix: "Prefixes and suffixes" }
    };
    const WIDE = { shp: wShp, voc: wVoc, phn: wMorph, snd: wSnd, sgt: wSgt, sto: wSto };
    const SHARE = { shp: [0.5, 0.5, 0.55, 0.75, 0.8, 0.8], voc: [0.3, 0.35, 0.4, 0.7, 0.8, 0.8], phn: [0, 0, 0.3, 0.6, 0.75, 0.8], snd: [0.4, 0.4, 0.5, 0.6, 0.8, 0.8], sgt: [0, 0.15, 0.35, 0.75, 0.85, 0.85], sto: [0.55, 0.5, 0.6, 0.75, 0.8, 0.85] };
    WORLDS.forEach(function(w) {
      const f = WIDE[w.id];
      if (!f) return;
      const o = w.gen;
      w.gen = function(L) {
        const g = clamp(curGrade(), 0, 5);
        if (Math.random() < SHARE[w.id][g]) {
          for (let i = 0; i < 4; i++) {
            let Q = null;
            try {
              Q = f(clamp(L || 1, 1, 3), g);
            } catch (e) {
              Q = null;
            }
            if (Q) {
              Q.kind = (KN[w.id] || {})[KT] || "";
              return Q;
            }
          }
        }
        return o(L);
      };
      w.wide = f;
      w.orig = o;
    });
    const AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const W3 = ["CAB", "BED", "BAG", "CAGE", "FACE", "DEAF", "BEAD", "HIDE", "CAT", "DOG", "SUN", "MAP", "PIG", "HAT", "CUP", "FOX", "BUS", "JAM", "NET", "LOG", "RUG", "VAN", "HEN", "BIB", "EGG", "ICE", "ACE", "BIG", "FIG", "DIG", "HID", "JIG"];
    const W5 = ["PLANET", "ROCKET", "CASTLE", "PUZZLE", "TIGER", "MUSIC", "BRIDGE", "SILVER", "GARDEN", "WINTER", "PIRATE", "ROBOT", "CAMEL", "OCEAN", "LEMON", "PENCIL", "TURTLE", "DRAGON", "ISLAND", "BASKET", "CANDLE", "MARKET", "COMET", "EAGLE"];
    const spell = (w) => w.split("").join(" ");
    const nums = (w) => w.split("").map((c) => AZ.indexOf(c) + 1).join(" ");
    const shift = (w, n) => w.split("").map((c) => AZ[(AZ.indexOf(c) + n + 26) % 26]).join("");
    const THING = [["🍎", "apple"], ["🍌", "banana"], ["🍇", "grape"], ["⭐", "star"], ["🐚", "shell"], ["🐟", "fish"], ["🌙", "moon"], ["🎈", "balloon"], ["🧱", "brick"], ["🔔", "bell"]];
    const box = (h) => '<div class="cove">' + h + "</div>";
    function keyStrip(ws) {
      const mx = Math.max.apply(null, ws.join("").split("").map((c) => AZ.indexOf(c)));
      let h = "";
      for (let i = 0; i <= mx; i++) h += '<span class="ck"><b>' + AZ[i] + "</b>" + (i + 1) + "</span>";
      return '<div class="cove keys">' + h + "</div>";
    }
    function cCode(L, g) {
      KT = "Letter codes";
      const list = g === 0 ? W3.slice(0, 16) : g <= 2 && L < 3 ? W3 : g <= 2 ? W3.concat(W5.slice(4, 8)) : W5, w = pick(list), same = list.filter((x) => x !== w && x.length === w.length);
      const back = rint(0, 1) === 1 && g > 0, near = some(same, 3);
      if (near.length < 3) return null;
      if (!back) return mc(
        "A is 1, B is 2, C is 3, and so on. Which word is <b>" + nums(w) + "</b>?",
        g <= 2 ? keyStrip([w].concat(near)) : "",
        w,
        near,
        "Swap each number for its letter: " + w.split("").map((c) => AZ.indexOf(c) + 1 + " is " + c).join(", ") + ". That spells " + w + ".",
        "A is 1, B is 2, C is 3, and so on. Which word is " + nums(w).split(" ").join(", ") + "?"
      );
      const off = [];
      let guard = 0;
      while (off.length < 3 && guard++ < 60) {
        const a = nums(w).split(" ").map(Number), i = rint(0, a.length - 1);
        a[i] = clamp(a[i] + pick([-2, -1, 1, 2]), 1, 26);
        const t = a.join(" ");
        if (t !== nums(w) && off.indexOf(t) < 0) off.push(t);
      }
      return mc(
        "A is 1, B is 2, C is 3, and so on. What is the code for <b>" + w + "</b>?",
        g <= 2 ? keyStrip([w]) : "",
        nums(w),
        off,
        "Swap each letter for its place in the alphabet: " + w.split("").map((c) => c + " is " + (AZ.indexOf(c) + 1)).join(", ") + ".",
        "A is 1, B is 2, C is 3, and so on. What is the code for the word " + w.toLowerCase() + "?"
      );
    }
    function cShift(L, g) {
      KT = "Letter codes";
      const n = g <= 2 ? 1 : L === 1 ? 1 : L === 2 ? pick([1, 2, -1]) : pick([2, 3, -2, -1]), pool = (g <= 3 ? W3 : W5).filter((w) => w.length <= (g <= 3 ? 3 : 6)), a = pick(pool), b = pick(pool.filter((x) => x !== a)), solve = g >= 3 && L === 3;
      const ans = solve ? b : shift(b, n), show = solve ? shift(b, n) : b, wr = solve ? some(pool.filter((x) => x !== b && x !== a && x.length === b.length), 3) : [shift(b, -n), shift(b, n + 1), shift(b, n > 0 ? n + 2 : n - 1), shift(b, n - 1)].filter((x) => x !== ans && x !== b);
      return mc(
        "In a secret code, <b>" + a + "</b> is written <b>" + shift(a, n) + "</b>. " + (solve ? "Which word is written <b>" + show + "</b>?" : "How is <b>" + show + "</b> written?"),
        "",
        ans,
        wr,
        "Every letter moves " + Math.abs(n) + " place" + (Math.abs(n) > 1 ? "s" : "") + (n > 0 ? " forward" : " back") + " in the alphabet" + (solve ? ", so move " + (n > 0 ? "back" : "forward") + " to read the code" : "") + ". " + show + " becomes " + ans + ".",
        "In a secret code, " + a.toLowerCase() + " is written " + spell(shift(a, n)) + ". " + (solve ? "Which word is written " + spell(show) + "?" : "How is " + show.toLowerCase() + " written?") + " Look at the letters on the screen."
      );
    }
    function cSum(L, g) {
      KT = "Symbol sums";
      const th = some(THING, 3), a = th[0], b = th[1], c = th[2], top = g === 0 ? 3 + L : g === 1 ? 6 + L : g === 2 ? 10 + 2 * L : 12 + 4 * L, x = rint(1, top);
      let y = rint(1, top);
      if (y === x) y = x + 1;
      const l1 = a[0] + " + " + a[0] + " = " + 2 * x, s1 = a[1] + " plus " + a[1] + " equals " + 2 * x;
      if (g === 0 || g === 1 && L === 1) return nq("Each picture stands for a number. What is " + a[0] + "?", box(l1), x, [2 * x, x + 1, x - 1, x + 2], 0, 2 * x + 4, "", "Two of the same number make " + 2 * x + ". " + x + " + " + x + " = " + 2 * x + ", so " + a[0] + " is " + x + ".", "Each picture stands for a number. " + cap2(s1) + ". What number is the " + a[1] + "?");
      if (g <= 2 || L === 1) return nq("Each picture stands for a number. What is " + b[0] + "?", box(l1 + "<br>" + a[0] + " + " + b[0] + " = " + (x + y)), y, [x, x + y, y + 1, y - 1, 2 * x], 0, x + y + 4, "", "First, " + a[0] + " is " + x + " because " + x + " + " + x + " = " + 2 * x + ". Then " + x + " + " + y + " = " + (x + y) + ", so " + b[0] + " is " + y + ".", "Each picture stands for a number. " + cap2(s1) + ". " + cap2(a[1]) + " plus " + b[1] + " equals " + (x + y) + ". What number is the " + b[1] + "?");
      const z = rint(2, g >= 4 ? 9 : 6), x2 = g >= 4 ? rint(2, 9) : x, mul = g >= 4 && L >= 2;
      if (mul) return nq(
        "Each picture stands for a number. What is " + c[0] + "?",
        box(a[0] + " × " + a[0] + " = " + x2 * x2 + "<br>" + a[0] + " + " + b[0] + " = " + (x2 + y) + "<br>" + b[0] + " × " + c[0] + " = " + y * z),
        z,
        [x2, y, z + 1, z - 1, x2 + y],
        1,
        y * z + 4,
        "",
        "Work down the list. " + a[0] + " is " + x2 + ", because " + x2 + " × " + x2 + " = " + x2 * x2 + ". Then " + b[0] + " is " + y + ". " + y + " × " + z + " = " + y * z + ", so " + c[0] + " is " + z + ".",
        "Each picture stands for a number. " + cap2(a[1]) + " times " + a[1] + " equals " + x2 * x2 + ". " + cap2(a[1]) + " plus " + b[1] + " equals " + (x2 + y) + ". " + cap2(b[1]) + " times " + c[1] + " equals " + y * z + ". What number is the " + c[1] + "?"
      );
      return nq(
        "Each picture stands for a number. What is " + c[0] + "?",
        box(l1 + "<br>" + a[0] + " + " + b[0] + " = " + (x + y) + "<br>" + b[0] + " + " + c[0] + " = " + (y + z)),
        z,
        [x, y, z + 1, z - 1, y + z],
        0,
        y + z + 5,
        "",
        "Work down the list. " + a[0] + " is " + x + ". Then " + b[0] + " is " + y + ". " + y + " + " + z + " = " + (y + z) + ", so " + c[0] + " is " + z + ".",
        "Each picture stands for a number. " + cap2(s1) + ". " + cap2(a[1]) + " plus " + b[1] + " equals " + (x + y) + ". " + cap2(b[1]) + " plus " + c[1] + " equals " + (y + z) + ". What number is the " + c[1] + "?"
      );
    }
    const many = (n, w) => n + " " + w + (n === 1 ? "" : w === "fish" ? "" : "s");
    function cBal(L, g) {
      KT = "Balance scales";
      const th = some(THING, 3), a = th[0], b = th[1], c = th[2], k = rint(2, g <= 1 ? 3 : g <= 3 ? 5 : 8), m = rint(2, g === 0 ? 2 : g <= 2 ? 3 : L + 3);
      if (g <= 2 || L === 1) return nq(
        "One " + a[0] + " weighs the same as " + k + " " + b[0] + ". How many " + b[0] + " weigh the same as " + m + " " + a[0] + "?",
        box(g <= 1 ? a[0] + " = " + Array(k).fill(b[0]).join(" ") + "<br>" + Array(m).fill(a[0]).join(" ") + " = ?" : "1 " + a[0] + " = " + k + " " + b[0] + "<br>" + m + " " + a[0] + " = ?"),
        k * m,
        [k + m, k * m + 1, k * m - 1, k, k * m + k],
        1,
        k * m + 8,
        "",
        "Each " + a[0] + " is worth " + k + " " + b[0] + ". Add " + k + " for every " + a[0] + ": " + Array(m).fill(k).join(" + ") + " = " + k * m + ".",
        "One " + a[1] + " weighs the same as " + many(k, b[1]) + ". How many " + b[1] + (b[1] === "fish" ? "" : "s") + " weigh the same as " + many(m, a[1]) + "?"
      );
      const j = rint(2, g <= 3 ? 4 : 6);
      return nq(
        "One " + a[0] + " weighs the same as " + k + " " + b[0] + ". One " + b[0] + " weighs the same as " + j + " " + c[0] + ". How many " + c[0] + " weigh the same as " + (L === 3 ? m : 1) + " " + a[0] + "?",
        box("1 " + a[0] + " = " + k + " " + b[0] + "<br>1 " + b[0] + " = " + j + " " + c[0] + "<br>" + (L === 3 ? m : 1) + " " + a[0] + " = ? " + c[0]),
        k * j * (L === 3 ? m : 1),
        [k + j, k * j, k * m, j * m, k * j * (L === 3 ? m : 1) + j, k * j * (L === 3 ? m : 1) - k],
        1,
        k * j * m + 20,
        "",
        "Swap one step at a time. One " + a[0] + " is " + k + " " + b[0] + ", and each " + b[0] + " is " + j + " " + c[0] + ", so one " + a[0] + " is " + k + " × " + j + " = " + k * j + " " + c[0] + "." + (L === 3 ? " Then " + m + " × " + k * j + " = " + k * j * m + "." : ""),
        "One " + a[1] + " weighs the same as " + many(k, b[1]) + ". One " + b[1] + " weighs the same as " + many(j, c[1]) + ". How many " + c[1] + (c[1] === "fish" ? "" : "s") + " weigh the same as " + many(L === 3 ? m : 1, a[1]) + "?"
      );
    }
    function cPath(L, g) {
      KT = "Robot paths";
      const n = g <= 1 ? 3 : 4, moves = g === 0 ? L === 1 ? 1 : 2 : g <= 2 ? 1 + L : 2 + L, D = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
      let x = rint(0, n - 1), y = rint(0, n - 1);
      const sx = x, sy = y, path = [];
      let last = "";
      for (let i = 0; i < moves; i++) {
        const op = Object.keys(D).filter((d2) => {
          const s2 = g <= 1 ? 1 : rint(1, 2);
          const nx = x + D[d2][0], ny = y + D[d2][1];
          return nx >= 0 && nx < n && ny >= 0 && ny < n && d2 !== last && !(last && D[d2][0] === -D[last][0] && D[d2][1] === -D[last][1]);
        });
        if (!op.length) break;
        const d = pick(op);
        let st = 1;
        if (g >= 2 && rint(0, 1)) {
          const nx = x + 2 * D[d][0], ny = y + 2 * D[d][1];
          if (nx >= 0 && nx < n && ny >= 0 && ny < n) st = 2;
        }
        x += st * D[d][0];
        y += st * D[d][1];
        path.push([d, st]);
        last = d;
      }
      if (x === sx && y === sy) return null;
      const name = (i, j) => AZ[j * n + i], s = 46;
      let v = "";
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const st = i === sx && j === sy;
        v += '<rect x="' + (3 + i * s) + '" y="' + (3 + j * s) + '" width="' + s + '" height="' + s + '" fill="' + (st ? "#FFD866" : FILL) + '" stroke="' + BLU + '" stroke-width="2"/>' + txt(3 + i * s + s / 2, 3 + j * s + 29, name(i, j));
      }
      const words = path.map((p) => p[0] + " " + p[1]).join(", "), wr = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if ((i !== x || j !== y) && (i !== sx || j !== sy) && Math.abs(i - x) + Math.abs(j - y) <= 2) wr.push(name(i, j));
      const Q = mc(
        "The robot starts on the yellow square, <b>" + name(sx, sy) + "</b>. It moves <b>" + words + "</b>. Where does it stop?",
        svg(n * s + 6, n * s + 6, v),
        name(x, y),
        some(wr, 3),
        "Put a finger on " + name(sx, sy) + " and follow the moves in order: " + words + ". You land on " + name(x, y) + ".",
        "The robot starts on the yellow square, " + name(sx, sy) + ". It moves " + words + ". Where does it stop?"
      );
      if (Q) Q.kx = words;
      return Q;
    }
    const RULE = [
      ["even numbers", (v) => v % 2 === 0, 0],
      ["odd numbers", (v) => v % 2 === 1, 0],
      ["numbers bigger than 10", (v) => v > 10, 0],
      ["numbers smaller than 10", (v) => v < 10, 0],
      ["numbers you say when you count by 5s", (v) => v % 5 === 0, 1],
      ["numbers you say when you count by 10s", (v) => v % 10 === 0, 1],
      ["numbers with two digits that match", (v) => v > 10 && v < 100 && v % 11 === 0, 2],
      ["numbers you can divide by 3", (v) => v % 3 === 0, 3],
      ["numbers you can divide by 4", (v) => v % 4 === 0, 3],
      ["numbers whose digits add up to 10", (v) => v > 9 && Math.floor(v / 10) + v % 10 === 10, 3],
      ["square numbers", (v) => Number.isInteger(Math.sqrt(v)), 4],
      ["numbers you can divide by 6", (v) => v % 6 === 0, 4],
      ["numbers you can divide by 9", (v) => v % 9 === 0, 4],
      ["prime numbers", (v) => {
        if (v < 2) return false;
        for (let i = 2; i * i <= v; i++) if (v % i === 0) return false;
        return true;
      }, 5]
    ];
    function cRule(L, g) {
      KT = "Finding the rule";
      if (g === 0) return null;
      const top = g === 1 ? 20 : g === 2 ? 60 : 99, ok = RULE.filter((r) => r[2] <= g && (g < 4 || r[2] >= 1)), R = pick(ok), all = [];
      for (let v = 1; v <= top; v++) all.push(v);
      const yes = shuffle(all.filter(R[1])), no = shuffle(all.filter((v) => !R[1](v)));
      if (yes.length < 5 || no.length < 7) return null;
      const ins = yes.slice(0, 4), outs = no.slice(0, 4), key = yes[4], wr = no.slice(4, 7);
      for (const r of RULE) if (ins.every(r[1]) && !outs.some(r[1]) && (!r[1](key) || wr.some(r[1]))) return null;
      const sp = "The gate opens for " + ins.join(", ") + ". It stays shut for " + outs.join(", ") + ".";
      return mc(sp + " Which number will open the gate?", box("<b>Opens</b> " + ins.join(" &nbsp; ") + "<br><b>Shut</b> " + outs.join(" &nbsp; ")), key, wr, "The gate opens only for " + R[0] + ". " + key + " fits the rule and the others do not.", sp + " Which number will open the gate?");
    }
    function cLamp(L, g) {
      KT = "Lamp numbers";
      if (g < 1) return null;
      const p = g <= 2 ? [4, 2, 1] : g === 3 ? [8, 4, 2, 1] : [16, 8, 4, 2, 1], mx = 2 * p[0] - 1, v = rint(3, mx), bits = p.map((b, i) => Math.floor(v / b) % 2), on = p.filter((b, i) => bits[i]);
      const draw = (bt) => p.map((b, i) => '<span class="lamp' + (bt[i] ? " on" : "") + '">' + b + "</span>").join(""), hdr = "Each lamp has a number. Add the lamps that are on.";
      if (on.length < 2) return null;
      const Q = nq(hdr + " What number is this?", '<div class="cove lamps">' + draw(bits) + "</div>", v, [v + 1, v - 1, v + p[p.length - 2], on.length, mx - v], 0, mx + 6, "", "The lit lamps are " + on.join(" and ") + ". " + on.join(" + ") + " = " + v + ".", hdr + " The lamps for " + on.join(", ") + " are on. What number is this?");
      return Q;
    }
    const COVE = [[cCode, 0, 2], [cSum, 0, 3], [cBal, 0, 2], [cPath, 0, 3], [cShift, 2, 2], [cRule, 1, 2], [cLamp, 1, 2]];
    let lastCove = null;
    WIDEAPI.cove = { id: "cod", sub: "math", name: "Code Cove", gen: function(L) {
      const g = clamp(curGrade(), 0, 5), list = COVE.filter((c) => c[1] <= g);
      for (let i = 0; i < 60; i++) {
        let r = Math.random() * list.reduce((a, c) => a + c[2], 0), f = list[0][0];
        for (const c of list) {
          r -= c[2];
          if (r <= 0) {
            f = c[0];
            break;
          }
        }
        if (f === lastCove && i < 20) continue;
        let Q = null;
        try {
          Q = f(clamp(L || 1, 1, 3), g);
        } catch (e) {
          Q = null;
        }
        if (Q) {
          lastCove = f;
          Q.kind = KT;
          Q.domain = "Logic and Codes";
          return Q;
        }
      }
      return genOps(1);
    } };
    WIDEAPI.missp = missp;
    WIDEAPI.words = [].concat(SPELL2[2], SPELL2[3], SPELL2[4], SPELL2[5], HOMO.map((h) => h[1].replace("'", "")), HOMO.map((h) => h[2].split("|")[0].replace("'", "")));
  })();
  WORLDS.filter((w) => w.id === "sto").forEach((w) => {
    const g0 = w.gen;
    w.gen = function(L) {
      let Q = g0.call(w, L);
      if (curGrade() === 0 && (L || 1) < 3) for (let i = 0; i < 40 && String(Q.text).replace(/<[^>]*>/g, " ").trim().split(/\s+/).length > 40; i++) Q = g0.call(w, L);
      return Q;
    };
  });
  function qKey(Q) {
    const flat = (x) => String(x || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
    const key = (Q.choices || []).filter((c) => c.correct).map((c) => flat(c.label) || fnv1a(String(c.label))).join("~");
    const vis = Q.visual ? fnv1a(String(Q.visual)) : "";
    const full = flat(Q.text) + "||" + key + "|" + vis + "|" + (Q.kx || "");
    return fnv1a(full) + fnv1a("~" + full);
  }
  var SEENSET = null;
  function seenDay() {
    if (!S.seenDay || !S.seenDay.keys) S.seenDay = { date: todayStr(), keys: [] };
    return S.seenDay;
  }
  function seenToday(k) {
    if (!SEENSET) SEENSET = new Set(seenDay().keys);
    return SEENSET.has(k);
  }
  function markSeen(k) {
    seenToday(k);
    if (SEENSET.has(k)) return;
    SEENSET.add(k);
    var d = seenDay();
    d.keys.push(k);
    if (d.keys.length > 2e4) {
      d.keys.splice(0, 5e3).forEach(function(x) {
        SEENSET.delete(x);
      });
    }
  }
  function loadSeen(keys) {
    S.seenDay = { date: todayStr(), keys: keys.slice(-2e4) };
    SEENSET = null;
  }
  return {
    WORLDS,
    S,
    freshQ,
    qKey,
    markSeen,
    seenToday,
    mgMake,
    TEST_MODES,
    dictate,
    cleanSpoken,
    GRADE_DEFS,
    wSkill,
    ladderRecord,
    optAudioAllowed: typeof optAudioAllowed === "function" ? optAudioAllowed : null,
    genOps,
    loadSeen,
    wide: WIDEAPI,
    curGrade,
    seenKeys: function() {
      return seenDay().keys;
    },
    esc,
    GP_LAPS: typeof GP_LAPS !== "undefined" ? GP_LAPS : null
  };
})();
