// Jawab browser UI: screens and states (design.md), hold button, speech to text, speech output.
// Only saved details (D-38) and My RTIs entries (D-39) are stored, only in this browser's localStorage,
// never on a server (D-40). No user text is logged (D-10, architecture §14).

import { S, FRAMES, trackerText, readbackNext, privacyPair, INFO, infoReadbackNext } from './engine/strings.js';
import {
  newSession, handleTranscript, startView, sttFailedView, trackerStep, trackerSegments,
  setHasNumber, dontHave, dontHaveButtons, casePanel, caseButtons, pickCase, acceptDraft, suggestionButtons, pickSuggestion, changeOffice,
  statusButtons, pickStatus,
} from './engine/dialogue.js';
import { buildOutput } from './engine/template.js';
import {
  wordCount, hasOtherScript, isOtherLanguageTag, isDontKnow, cleanName, cleanAddress, cleanMobile,
  splitSentences, speechWatchdogMs,
} from './engine/extract.js';
import {
  loadDetails, saveDetails, deleteDetails, listEntries, upsertEntry, deleteEntry, deleteAllEntries, todayKolkata, addDays, toDmy,
  loadLang, saveLang,
} from './engine/storage.js';
import { rowById } from './engine/authorities.js';

const $ = (id) => document.getElementById(id);
const MAX_RECORD_MS = 120000; // D-7m
const LLM_CLIENT_TIMEOUT_MS = 15000; // AC-40
const STT_CLIENT_TIMEOUT_MS = 25000; // architecture §9.3
const SERVER_STT_CLIENT_TIMEOUT_MS = 35000; // D-64: one 30 s provider call (pieces in parallel, D-68) + 5 s
const VOICE_WAIT_MS = 3000; // assumptions.md Q11
const TTS_CLIENT_WAIT_MS = 10000; // D-66: then the browser voice
const MIC_ERRORS = ['not-allowed', 'service-not-allowed', 'audio-capture'];
const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;

const page = {
  config: { wispr: false, llm: false, stt: false, tts: false }, stt: 'none', voice: null, voiceEn: null, voiceDecided: false, details: null,
  lang: null, // D-42: 'hi' or 'en', remembered in this browser
  panelOpen: false, // D-47: the panel's open state below 768 px, for this run
};
let session = newSession();
let lastView = startView();
let buttonState = 'ready';
let holding = false;
let recorder = null;
let recordTimer = null;
let micGranted = false;
let blocked = null; // 'mic' | 'nostt' | 'wispr'
let speakToken = 0;
let infoQuestionsCall = null; // D-61: the pending /api/llm "questions" call of this run
let speechAudio = null; // D-66: { ac, audio, url } while a /api/speak sentence is fetched or played
const frameState = {}; // screen id -> { step, kind } last shown (D-36)
const S1_KIND = { story: 'main', followup: 'followup', readback: 'readback' };
const NUDGES = [S.notHeard, S.otherLanguage, S.notUnderstood, S.sttSpeakAgain, INFO.startAgain]; // D-7 messages: --error cards (D-67 Q-9)
const TICK_SVG = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">'
  + '<path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// ---- rendering helpers ----

// D-50, D-54: with English chosen, every pair shows the English line first.
const enFirst = () => page.lang === 'en';
const speakLang = () => (page.lang === 'en' ? 'en' : 'hi');

function pairNodes(pair, englishFirst = enFirst()) {
  const hi = document.createElement('p');
  hi.className = 'hi';
  hi.lang = 'hi';
  hi.textContent = pair.hi;
  const en = document.createElement('p');
  en.className = 'en';
  en.lang = 'en';
  en.textContent = pair.en;
  return englishFirst ? [en, hi] : [hi, en];
}

function pairEl(pair, tag = 'div', englishFirst = enFirst()) {
  const el = document.createElement(tag);
  el.className = englishFirst ? 'pair en-first' : 'pair';
  el.append(...pairNodes(pair, englishFirst));
  return el;
}

function fillPair(el, pair, englishFirst = enFirst()) {
  el.classList.add('pair');
  el.classList.toggle('en-first', englishFirst);
  el.replaceChildren(...pairNodes(pair, englishFirst));
}

// D-54: the fixed [data-pair] lines are filled again when the language changes.
function refreshPairs() {
  document.querySelectorAll('[data-pair]').forEach((el) => fillPair(el, el.dataset.pair === 'privacy' ? privacyPair(page.config) : S[el.dataset.pair]));
}

const pairClass = (base) => (enFirst() ? `${base} en-first` : base);

function showScreen(id) {
  for (const s of ['s1', 's2', 's3', 's4', 's5', 's6']) $(s).hidden = s !== id;
  if (id === 's1' || id === 's4') { // one hold button, shared by S1 and the S4 capture (design §3.2)
    if ($('hold-bar').parentElement !== $(id)) $(id).append($('hold-bar'));
    $('hold-bar').hidden = false;
  }
  placeControls();
  window.scrollTo(0, 0);
}

// D-42/D-44: the speak button waits for the language (everywhere) and, on the main screen at step 1,
// for the number answer.
function setupMissing() {
  if (!page.lang) return true;
  return !inCapture() && session.phase === 'story' && session.path !== 'info' && !session.has_number; // D-67 Q-3
}

// One speak bar and one type box, moved to where the screen needs them (design A-3, A-4, D-46).
function placeControls() {
  const bar = $('hold-bar');
  const box = $('type-box');
  const from = box.closest('.screen');
  placeControlsIn(bar, box);
  // unsent text never follows the box to another screen (a details answer must not reach S1, AC-69)
  if (box.closest('.screen') !== from) clearTyped();
}

function clearTyped() {
  $('type-field').value = '';
  syncControls();
}

function placeControlsIn(bar, box) {
  if (!$('s4').hidden) {
    bar.classList.remove('inline');
    if (bar.parentElement !== $('s4')) $('s4').append(bar);
    $('d-transcript').after(box);
    return;
  }
  if ($('s1').hidden) return;
  box.hidden = false;
  if (session.phase === 'story') {
    $('prompt-area').after(box); // D-55: the question first, then the type box
    const inline = setupMissing();
    bar.classList.toggle('inline', inline);
    if (inline) box.after(bar);
    else if (bar.parentElement !== $('s1')) $('s1').append(bar);
  } else {
    bar.classList.remove('inline');
    $('hold-slot').append(bar);
    $('hold-slot').after(box);
  }
}

// Type box and choice buttons are locked while recording or "Working…" (design A-11); on the main
// screen at step 1 the type box also waits for the number answer (D-44).
function syncControls() {
  const busy = buttonState === 'listening' || buttonState === 'working';
  const field = $('type-field');
  field.disabled = busy || setupMissing(); // the same gate as the speak button (D-42, D-44)
  $('type-send').disabled = field.disabled || !field.value.trim();
  for (const id of ['lang-hi', 'lang-en', 'path-stuck', 'path-info', 'num-yes', 'num-no']) $(id).disabled = busy; // A-14
  syncChangeOffice();
}

// §3.11.6 [cut 2]: on the information-path read-back only; hidden while recording or Working (design 12.5).
function syncChangeOffice() {
  const busy = buttonState === 'listening' || buttonState === 'working';
  $('change-office').hidden = !(session.path === 'info' && session.phase === 'readback') || busy || Boolean(blocked);
}

function onChangeOffice() {
  if (holding || buttonState === 'listening' || buttonState === 'working') return;
  cancelSpeech();
  const r = changeOffice(session, { details: page.details, lang: speakLang() });
  session = r.session;
  if (r.view) present(r.view);
}

function renderChoice(id, pair, selected) {
  const b = $(id);
  b.setAttribute('aria-pressed', String(selected));
  b.classList.toggle('selected', selected);
  fillPair(b, pair);
  if (selected) b.firstElementChild.insertAdjacentHTML('afterbegin', TICK_SVG);
}

function renderChoices() {
  renderChoice('lang-hi', S.langHi, page.lang === 'hi');
  renderChoice('lang-en', S.langEn, page.lang === 'en');
  renderChoice('path-stuck', INFO.pathStuck, session.path !== 'info'); // D-60
  renderChoice('path-info', INFO.pathInfo, session.path === 'info');
  renderChoice('num-yes', S.numberYes, session.has_number === 'yes');
  renderChoice('num-no', S.numberNo, session.has_number === 'no');
}

// D-36 frame: tracker, heading, explanation line and next-step line. Shown only, never spoken.
function renderFrame(screenId, step, kind) {
  frameState[screenId] = { step, kind };
  const sec = $(screenId);
  const f = FRAMES[kind];
  const row = document.createElement('ol');
  row.className = 'segments';
  row.setAttribute('aria-hidden', 'true');
  for (const seg of trackerSegments(step)) {
    const li = document.createElement('li');
    li.className = `seg ${seg.state}`;
    if (seg.mark === 'tick') li.innerHTML = TICK_SVG;
    else li.textContent = seg.mark;
    row.append(li);
  }
  sec.querySelector('.tracker').replaceChildren(row, pairEl(trackerText(step)));
  const info = screenId === 's1' && session.path === 'info';
  fillPair(sec.querySelector('.heading'), info && kind === 'main' ? INFO.heading : f.heading); // D-60
  const explain = sec.querySelector('.explain');
  explain.hidden = !f.explain;
  if (f.explain) fillPair(explain, f.explain);
  let next = kind === 'readback' ? readbackNext(page.lang, session.has_number === 'no') : f.next; // D-54
  if (info) next = { main: INFO.nextMain, followup: INFO.nextFollowup, readback: infoReadbackNext(page.lang) }[kind] || next; // D-67 Q-3, Q-18
  if (blocked === 'mic') next = S.nextMic;
  else if (blocked === 'nostt') next = S.nextNoStt;
  else if (step === 6) next = S.nextOutputDone;
  else if (screenId === 's1' && kind === 'main' && setupMissing()) next = S.nextSetup; // D-43
  // S1 step 1: the next-step line goes under the heading (N-2); elsewhere after the transcript.
  const slots = [...sec.querySelectorAll('.next-step')];
  const target = slots.length > 1 && !(kind === 'main' && step === 1) ? slots[1] : slots[0];
  for (const el of slots) el.hidden = el !== target;
  fillPair(target, next, enFirst());
  if (screenId === 's1') {
    $('strip').hidden = step !== 1; // N-1: step 1 states only
    $('lang-group').hidden = kind !== 'main'; // D-42, D-44: the step 1 screen only
    $('path-group').hidden = kind !== 'main'; // D-60
    $('number-group').hidden = kind !== 'main' || session.path === 'info';
  }
}

const LABELS = {
  ready: S.holdReady, listening: S.holdListening, working: S.holdWorking, speaking: S.holdSpeaking, disabled: S.holdReady,
};

function setButton(requested) {
  let state = requested;
  if (blocked && state !== 'working') state = 'disabled'; // typing still works (D-46)
  else if ((state === 'ready' || state === 'speaking') && setupMissing()) state = 'disabled';
  buttonState = state;
  const b = $('hold');
  b.dataset.state = state;
  // 30 Nov: greyed but still tappable while setup is missing, so a tap can say what is left (nudgeSetup)
  b.disabled = state === 'working' || (state === 'disabled' && (blocked || !setupMissing()));
  b.setAttribute('aria-disabled', String(state === 'disabled'));
  const label = LABELS[state];
  fillPair($('hold-label'), label);
  $('hold-label').classList.toggle('muted', state === 'disabled');
  b.setAttribute('aria-label', `${label.hi} / ${label.en}`);
  syncControls();
}

function showTranscript() {
  const t = session.latest_transcript;
  $('transcript').hidden = !t;
  $('transcript').textContent = t ? `“${t}”` : '';
}

function renderMain(view) {
  lastView = view;
  showScreen('s1');
  $('message-card').hidden = !blocked; // a typed answer moves the flow on under the card (D-46)
  $('prompt-area').hidden = false;
  const only = view.promptPairs.length === 1 ? view.promptPairs[0] : null;
  $('prompt-area').classList.toggle('explain', only === S.opening || only === INFO.opening); // the D-27 line is S1's explanation line
  const cardKind = NUDGES.includes(only) ? 'message' : (only === S.refuseLastQuestion ? 'warning' : null);
  if (cardKind) {
    const card = document.createElement('div');
    card.className = `card ${cardKind}`;
    card.append(pairEl(only, 'div', enFirst()));
    // design A-6: after a nudge in a round, its question is shown again (not spoken)
    $('prompt-area').replaceChildren(card, ...(view.repeatPairs || []).map((p) => pairEl(p, 'div', enFirst())));
  } else {
    $('prompt-area').replaceChildren(...view.promptPairs.map((p) => pairEl(p))); // D-54: the D-27 line too
  }
  showTranscript();
  const draft = page.lang === 'en' ? view.draftEn : view.draftHi; // D-50: the draft in the chosen language
  $('questions-header').hidden = !draft;
  fillPair($('questions-header'), S.questionsHeader, enFirst()); // spoken in the read-back (D-50)
  $('draft').hidden = !draft;
  $('draft').lang = page.lang === 'en' ? 'en' : 'hi';
  $('draft').textContent = draft || '';
  $('edit-note').hidden = !view.editNote;
  $('accept').hidden = session.phase !== 'readback'; // D-45 P2
  $('start-again-s1').hidden = session.phase !== 'readback'; // D-52
  syncChangeOffice();
  $('path-group').before($('lang-group')); // back from the details screen (D-59)
  renderCaseButtons();
  renderDontHave();
  const fold = $('notices-fold-s1'); // D-70 C: visible at step 1, folded on the follow-up and read-back screens
  fold.hidden = session.phase === 'story';
  if (fold.hidden) fold.before($('s1-notices'));
  else fold.append($('s1-notices'));
  $('m0-buttons').hidden = !((only === S.opening || only === INFO.opening) && session.phase === 'story'); // M-0 only (N-3)
  const n = String(listEntries().length); // D-39: n is read from storage each time it is shown
  fillPair($('my-rtis'), { hi: S.myRtisButton.hi.replace('{n}', n), en: S.myRtisButton.en.replace('{n}', n) });
  renderChoices();
  renderFrame('s1', trackerStep(session.phase), S1_KIND[session.phase]);
  renderPanel();
  placeControls();
}

// D-45 P2: case buttons above the "don't have" buttons when the prompt asks the case.
function renderCaseButtons() {
  const buttons = [...caseButtons(session), ...suggestionButtons(session), ...statusButtons(session)]; // D-71, §3.11.2 (design 12.2): the same place
  $('case-buttons').hidden = !buttons.length;
  $('case-buttons').replaceChildren(...buttons.map(({ id, pair, plain }) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn secondary compact';
    if (plain) b.textContent = pair.en; // §3.11.6: an office name, once
    else fillPair(b, pair);
    b.addEventListener('click', () => (['suggestion', 'options'].includes(session.info_asking) ? onPickSuggestion(id)
      : statusButtons(session).some((x) => x.id === id) ? onPickStatus(id) : onPickCase(id)));
    return b;
  }));
}

// A case tap sets the case as saying its label would; an accept tap acts as an accept phrase.
function onPickCase(id) {
  if (holding || buttonState === 'working') return;
  const r = pickCase(session, id, { details: page.details, lang: speakLang() });
  session = r.session;
  present(r.view);
}

// §3.11.2: a status tap works like a D-45 tap; nothing is spoken.
function onPickStatus(id) {
  if (holding || buttonState === 'working') return;
  const r = pickStatus(session, id, { details: page.details, lang: speakLang() });
  session = r.session;
  if (r.view) present(r.view);
  else {
    renderMain(lastView);
    $('prompt-area').scrollIntoView({ block: 'start' });
  }
}

// D-71: "Yes, this one" or "No, I'll name it".
let pickingSuggestion = false; // D-72: a second tap while the first is handled is ignored
async function onPickSuggestion(id) {
  if (holding || buttonState === 'working' || pickingSuggestion) return;
  pickingSuggestion = true;
  let r;
  try {
    r = await pickSuggestion(session, id, { details: page.details, lang: speakLang(), questionsReply: infoQuestionsCall });
  } finally {
    pickingSuggestion = false;
  }
  session = r.session;
  if (r.view) present(r.view);
}

function onAccept() {
  if (holding || buttonState === 'working') return;
  const r = acceptDraft(session, { details: page.details });
  session = r.session;
  present(r.view);
}

// D-45: "don't have" buttons under the current follow-up prompt.
function renderDontHave() {
  const buttons = dontHaveButtons(session);
  $('dont-have').hidden = !buttons.length;
  $('dont-have').replaceChildren(...buttons.map(({ fact, pair }) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn secondary compact';
    fillPair(b, pair);
    b.addEventListener('click', () => onDontHave(fact));
    return b;
  }));
}

// A tap acts as D-7l for that fact; nothing is spoken. When the round is settled the app moves on.
function onDontHave(fact) {
  if (holding || buttonState === 'working') return;
  const r = dontHave(session, fact, { details: page.details, lang: speakLang() });
  session = r.session;
  if (r.view) present(r.view);
  else {
    renderMain(lastView);
    $('prompt-area').scrollIntoView({ block: 'start' }); // keep the question and its buttons in view
  }
}

// D-47 "Your case so far": follow-up and read-back only. Not spoken, not stored.
function renderPanel() {
  const show = !$('s1').hidden && (session.phase === 'followup' || session.phase === 'readback');
  $('case-panel').hidden = !show;
  $('s1').classList.toggle('two-col', show);
  if (!show) return;
  $('panel-toggle').setAttribute('aria-expanded', String(page.panelOpen));
  $('case-panel').classList.toggle('open', page.panelOpen);
  $('panel-body').replaceChildren(...casePanel(session).flatMap(({ label, value }) => {
    const dt = document.createElement('dt');
    dt.className = pairClass('pair');
    dt.append(...pairNodes(label));
    const dd = document.createElement('dd');
    if (value.list) {
      const ol = document.createElement('ol');
      ol.append(...value.list.map((a) => {
        const li = document.createElement('li');
        li.textContent = a;
        return li;
      }));
      dd.append(ol);
    } else if (value.text !== undefined) {
      dd.className = 'value';
      dd.textContent = value.text;
    } else {
      dd.className = pairClass(value.chip ? `pair chip ${value.chip}` : 'pair value');
      dd.append(...pairNodes(value.pair));
    }
    return [dt, dd];
  }));
}

// Blocking states M-MIC, M-I and M-WE (design §4.5).
function showBlocked(kind) {
  blocked = kind;
  showScreen('s1');
  const text = $('message-text');
  text.replaceChildren();
  if (kind === 'nostt') {
    const line = document.createElement('p');
    line.className = 'plain';
    line.textContent = S.noSttKeyLine;
    text.append(line, pairEl(S.noStt, 'div', enFirst()));
  } else {
    text.append(pairEl(kind === 'mic' ? S.micDenied : S.sttNoFallback, 'div', enFirst()));
  }
  $('try-again').hidden = kind === 'nostt';
  $('message-card').hidden = false;
  for (const id of ['prompt-area', 'm0-buttons', 'transcript', 'questions-header', 'draft', 'edit-note', 'dont-have', 'case-buttons', 'accept', 'change-office', 'start-again-s1']) $(id).hidden = true;
  setButton('disabled');
  renderFrame('s1', frameState.s1.step, frameState.s1.kind); // a D-7 message keeps the step (D-36)
}

function unblock() {
  blocked = null;
  renderMain(lastView);
  setButton('ready');
}

// ---- speech output (D-7c, D-33, AC-13, AC-33) ----

function pickVoice(lang = 'hi') {
  const voices = speechSynthesis.getVoices();
  const tag = (v) => (v.lang || '').toLowerCase().replace('_', '-');
  if (lang === 'en') { // D-50: the first en-IN voice, else any en voice
    return voices.find((v) => tag(v) === 'en-in') || voices.find((v) => tag(v).startsWith('en')) || null;
  }
  const hi = voices.filter((v) => tag(v).startsWith('hi'));
  return hi.find((v) => v.localService) || hi[0] || null;
}

// D-7c notice: only for Hindi (or no choice yet) with no hi voice (design O-1).
function updateVoiceNotice() {
  if (!page.voiceDecided) return;
  document.querySelectorAll('.voice-notice').forEach((el) => { el.hidden = page.lang === 'en' || Boolean(page.voice) || page.config.tts; }); // D-67 Q-16
}

function decideVoice(force) {
  if (page.voiceDecided) return;
  const hasSynth = 'speechSynthesis' in window;
  if (hasSynth && !force && speechSynthesis.getVoices().length === 0) return;
  page.voice = hasSynth ? pickVoice('hi') : null;
  page.voiceEn = hasSynth ? pickVoice('en') : null;
  page.voiceDecided = true;
  updateVoiceNotice();
}

function stopServerAudio() {
  const a = speechAudio;
  speechAudio = null;
  if (!a) return;
  if (a.ac) a.ac.abort();
  if (a.audio) a.audio.pause();
  if (a.url) URL.revokeObjectURL(a.url);
}

function cancelSpeech() {
  speakToken += 1;
  stopServerAudio();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

// D-66: one sentence from /api/speak, played by an Audio element. Resolves 'end', 'timeout' (D-51
// watchdog: playback never ended), 'fallback' (error, empty audio, over 10 s, or no playback) or 'stopped'.
async function playServer(line) {
  const cur = { ac: new AbortController(), audio: null, url: null };
  speechAudio = cur;
  const timer = setTimeout(() => cur.ac.abort(), TTS_CLIENT_WAIT_MS);
  let blob;
  try {
    const r = await fetch('/api/speak', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: line, lang: page.lang === 'en' ? 'en-IN' : 'hi-IN' }),
      signal: cur.ac.signal,
    });
    if (!r.ok) return speechAudio === cur ? 'fallback' : 'stopped';
    blob = await r.blob();
  } catch {
    return speechAudio === cur ? 'fallback' : 'stopped';
  } finally {
    clearTimeout(timer);
  }
  if (speechAudio !== cur) return 'stopped';
  if (!blob.size) return 'fallback';
  cur.ac = null;
  cur.url = URL.createObjectURL(blob);
  cur.audio = new Audio(cur.url);
  const result = await new Promise((resolve) => {
    const t = setTimeout(() => resolve('timeout'), speechWatchdogMs(line));
    const done = (x) => { clearTimeout(t); resolve(x); };
    cur.audio.onended = () => done('end');
    cur.audio.onerror = () => done('fallback');
    cur.audio.play().catch(() => done('fallback'));
  });
  if (speechAudio === cur) stopServerAudio();
  return result;
}

// Resolves 'end', or 'timeout' when onend has not fired in time (D-51 watchdog).
function speakOne(line, voice) {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(line);
    u.voice = voice;
    u.lang = voice.lang;
    const timer = setTimeout(() => resolve('timeout'), speechWatchdogMs(line));
    u.onend = () => { clearTimeout(timer); resolve('end'); };
    u.onerror = u.onend;
    speechSynthesis.speak(u);
  });
}

// Never speaks Hindi with a non-Hindi voice: with no hi voice nothing is spoken. With English chosen
// the lines are English and use the English voice (D-50); with no en voice nothing is spoken.
async function speak(lines, useButton) {
  cancelSpeech();
  const voice = page.lang === 'en' ? page.voiceEn : page.voice;
  let server = page.config.tts; // D-66: Sarvam first, then the browser voice
  if ((!voice && !server) || !lines.length) {
    if (useButton) setButton('ready');
    return;
  }
  const token = speakToken;
  if (useButton) setButton('speaking'); // D-67 Q-15: from the start of the fetch
  for (const line of lines.flatMap(splitSentences)) { // D-51: one utterance per sentence
    let r = null;
    if (server) {
      r = await playServer(line);
      if (token !== speakToken) return;
      if (r === 'fallback') server = false; // D-66: this sentence and the rest of the utterance
    }
    if (!server) {
      if (!voice) break;
      r = await speakOne(line, voice);
      if (token !== speakToken) return;
    }
    if (r === 'timeout') { // D-51: the engine hung; stop and go to Ready
      cancelSpeech();
      break;
    }
  }
  if (useButton) setButton('ready');
}

// ---- server calls ----

async function fetchWithTimeout(url, options, ms) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: ac.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callLlm(task, transcript, context) {
  const r = await fetchWithTimeout('/api/llm', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ task, transcript, context }),
  }, LLM_CLIENT_TIMEOUT_MS);
  if (!r.ok) throw new Error('llm_failed');
  return r.json();
}

// ---- recorders: each returns { stop(): Promise<{ kind, text?, lang? }> } ----

function chromeRecorder() {
  const rec = new SR();
  rec.lang = page.lang === 'en' ? 'en-IN' : 'hi-IN'; // D-42
  rec.continuous = true;
  rec.interimResults = true;
  const finals = [];
  let interim = '';
  let fatal = false;
  let stopping = false;
  let restartFailed = false;
  let resolveEnded;
  const ended = new Promise((r) => { resolveEnded = r; });
  rec.onresult = (e) => {
    interim = '';
    for (let i = 0; i < e.results.length; i += 1) {
      const r = e.results[i];
      if (!r.isFinal) interim += r[0].transcript;
      else if (i >= e.resultIndex) finals.push(r[0].transcript);
    }
  };
  rec.onerror = (e) => {
    if (MIC_ERRORS.includes(e.error)) {
      fatal = true;
      onRelease();
    }
  };
  rec.onend = () => {
    if (!stopping && !fatal) { // Chrome ended on its own before the second tap: keep listening (AC-83)
      if (interim) { finals.push(interim); interim = ''; } // keep what was heard so far
      try { rec.start(); return; } catch { restartFailed = true; }
    }
    resolveEnded();
    if (restartFailed) onRelease(); // back to ready with the D-7b message
  };
  rec.start();
  return {
    async stop() {
      stopping = true;
      try { rec.stop(); } catch { /* already stopped */ }
      await ended;
      if (fatal) return { kind: 'mic_denied' };
      if (restartFailed) return { kind: 'text', text: '', lang: null }; // D-7b
      return { kind: 'text', text: [...finals, interim].join(' ').replace(/\s+/g, ' ').trim(), lang: null };
    },
  };
}

// MediaRecorder audio -> 16 kHz mono 16-bit PCM WAV (architecture §9.3).
async function toWav16k(blob) {
  const ctx = new AudioContext();
  let decoded;
  try {
    decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
  } finally {
    ctx.close();
  }
  const length = Math.max(1, Math.ceil(decoded.duration * 16000));
  const off = new OfflineAudioContext(1, length, 16000);
  const src = off.createBufferSource();
  src.buffer = decoded;
  src.connect(off.destination);
  src.start();
  const samples = (await off.startRendering()).getChannelData(0);
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const ascii = (o, s) => { for (let i = 0; i < s.length; i += 1) view.setUint8(o + i, s.charCodeAt(i)); };
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  ascii(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([view.buffer], { type: 'audio/wav' });
}

function wisprRecorder() {
  const chunks = [];
  let mr = null;
  const started = (async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mr = new MediaRecorder(stream);
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.start();
    return stream;
  })();
  started.catch(() => {}); // handled in stop()
  return {
    async stop() {
      let stream;
      try { stream = await started; } catch { return { kind: 'mic_denied' }; }
      await new Promise((r) => { mr.onstop = r; mr.stop(); });
      stream.getTracks().forEach((t) => t.stop());
      let wav;
      try {
        wav = await toWav16k(new Blob(chunks, { type: mr.mimeType }));
      } catch {
        return { kind: 'text', text: '', lang: null }; // nothing usable recorded: D-7b
      }
      try {
        const r = await fetchWithTimeout(`/api/transcribe?lang=${page.lang === 'en' ? 'en-IN' : 'hi-IN'}`, {
          method: 'POST', headers: { 'content-type': 'audio/wav' }, body: wav,
        }, page.stt === 'server' ? SERVER_STT_CLIENT_TIMEOUT_MS : STT_CLIENT_TIMEOUT_MS);
        if (!r.ok) return { kind: 'stt_failed' };
        const j = await r.json();
        if (typeof j.text !== 'string') return { kind: 'stt_failed' };
        return { kind: 'text', text: j.text.trim(), lang: j.detected_language || null };
      } catch {
        return { kind: 'stt_failed' };
      }
    },
  };
}

// ---- the voice turn ----

// 'ready' to record now; 'asked' when this press only requested permission; 'denied'.
async function ensureMic() {
  if (micGranted) return 'ready';
  let state = null;
  try { state = (await navigator.permissions.query({ name: 'microphone' })).state; } catch { /* not supported */ }
  if (state === 'granted') { micGranted = true; return 'ready'; }
  if (state === 'denied') return 'denied';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    micGranted = true;
    return 'asked';
  } catch {
    return 'denied';
  }
}

// 30 Nov (Siddharth): a mic tap before the setup questions are answered shows which one is left, instead of doing nothing.
function nudgeSetup() {
  const group = !page.lang ? $('lang-group') : $('number-group');
  const line = $('s1').querySelector('.next-step:not([hidden])');
  for (const el of [group, line]) {
    if (!el) continue;
    el.classList.remove('needs-answer');
    void el.offsetWidth; // restart the animation on a repeat tap
    el.classList.add('needs-answer');
    setTimeout(() => el.classList.remove('needs-answer'), 3000);
  }
  group.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// D-43: the first tap starts recording, the second tap stops it.
function onTap(e) {
  e.preventDefault();
  if (holding) onRelease();
  else onPress();
}

async function onPress() {
  if (!blocked && !holding && buttonState !== 'working' && setupMissing()) { nudgeSetup(); return; }
  if (blocked || holding || buttonState === 'working' || buttonState === 'disabled' || setupMissing()) return;
  if (buttonState === 'speaking') cancelSpeech(); // D-20(b)
  holding = true;
  const mic = await ensureMic();
  if (mic !== 'ready') {
    holding = false;
    if (mic === 'denied') {
      if (inCapture()) detailsBlocked('mic');
      else showBlocked('mic');
    } else setButton('ready');
    return;
  }
  if (!holding) return; // tapped again while permission was being checked
  if (inCapture()) {
    dc.transcript = '';
    showDetailsTranscript();
  } else {
    if (session.phase === 'readback') renderFrame('s1', 4, 'readback'); // D-36 step 4 until the reply is handled
    session = { ...session, latest_transcript: '' };
    showTranscript();
  }
  setButton('listening');
  recorder = page.stt === 'wispr' || page.stt === 'server' ? wisprRecorder() : chromeRecorder(); // D-64: same recorder
  recordTimer = setTimeout(onRelease, MAX_RECORD_MS);
}

async function onRelease() {
  if (!holding) return;
  holding = false;
  clearTimeout(recordTimer);
  const rec = recorder;
  recorder = null;
  if (!rec) return;
  const forDetails = inCapture(); // a details answer never reaches handleTranscript or /api/llm (AC-69)
  setButton('working');
  const result = await rec.stop();
  if (forDetails) {
    onDetailsResult(result);
    return;
  }
  if (result.kind === 'mic_denied') {
    micGranted = false;
    showBlocked('mic');
    return;
  }
  if (result.kind === 'stt_failed') { // D-7k, D-23
    if (page.stt === 'server') { // D-64: D-7k with the type box; the next recording uses the provider again
      present(sttFailedView(session, page.details, speakLang()));
    } else if (SR) {
      page.stt = 'chrome';
      present(sttFailedView(session, page.details, speakLang()));
    } else {
      showBlocked('wispr');
    }
    return;
  }
  await handleText(result.text, result.lang);
}

// A transcript or typed text of a step on S1 (D-46: typed text is handled exactly like a transcript).
async function handleText(text, detectedLanguage) {
  session = { ...session, latest_transcript: text };
  showTranscript();
  const r = await handleTranscript(session, text, {
    detectedLanguage,
    llm: page.config.llm ? callLlm : null,
    details: page.details,
    lang: speakLang(),
    questionsReply: infoQuestionsCall,
  });
  if (r.questionsCall) infoQuestionsCall = r.questionsCall;
  session = r.session;
  present(r.view);
}

// D-55: with the type box focused, its question stays in view above it and above a fixed speak bar.
function showPromptAboveBox() {
  const prompt = inCapture() ? $('d-prompt') : $('prompt-area');
  if (prompt.hidden || (!inCapture() && $('s1').hidden)) return;
  const bar = $('hold-bar');
  const limit = !bar.hidden && getComputedStyle(bar).position === 'fixed' ? bar.getBoundingClientRect().top : window.innerHeight;
  const { top } = prompt.getBoundingClientRect();
  if (top < 0 || top >= limit) window.scrollBy(0, top - 8);
}

// D-46 Send. A details answer goes only to the D-38 cleaning, never to handleTranscript (AC-69).
async function onTyped() {
  const field = $('type-field');
  const text = field.value.trim();
  if (!text || field.disabled || holding) return; // no second reply while a tap is in progress
  field.value = '';
  cancelSpeech();
  if (inCapture()) {
    onDetailsTranscript(text, null);
    return;
  }
  if (session.phase === 'readback') renderFrame('s1', 4, 'readback'); // D-36 step 4 until the reply is handled
  setButton('working');
  await handleText(text, null);
}

function present(view) {
  if (!view) return;
  if (view.screen === 'main') {
    renderMain(view);
    $('prompt-area').scrollIntoView({ block: 'start' });
    speak(view.speak, true);
  } else if (view.screen === 'no_draft') {
    renderNoDraft(view);
  } else if (view.screen === 'output') {
    cancelSpeech();
    renderOutput(view.output);
  }
}

// ---- S2 and S3 ----

function renderNoDraft(view) {
  showScreen('s2');
  renderFrame('s2', trackerStep(session.phase), 'nodraft');
  $('nodraft-message').replaceChildren(pairEl(view.message, 'div', enFirst()));
  $('nodraft-note').hidden = !view.note; // D-58: shown, not spoken
  if (view.note) fillPair($('nodraft-note'), view.note);
  const list = $('case-list');
  list.hidden = !view.list;
  list.replaceChildren(...(view.list || []).map((r) => pairEl({ hi: r.label_hi, en: r.label_en }, 'li')));
  speak(view.speak, false);
}

function renderOutput(o) {
  showScreen('s3');
  for (const id of ['fold-en', 'fold-hi', 'fold-steps', 'fold-gr']) $(id).open = false; // D-70 E: closed each time S3 is shown
  renderFrame('s3', trackerStep(session.phase), 'output');
  const status = $('status');
  fillPair(status, o.ready ? S.readyYes : S.readyNo);
  status.className = pairClass(`status pair ${o.ready ? 'yes' : 'no'}`);
  $('status-box').className = o.ready ? '' : 'card warning';
  $('failed-checks').hidden = o.ready;
  $('failed-checks').replaceChildren(...o.failedChecks.map((c) => pairEl(c)));
  const ng = $('not-given');
  ng.hidden = !o.notGiven;
  ng.replaceChildren(...(o.notGiven ? [pairEl(o.notGiven), pairEl(S.notGivenNote)] : []));
  $('pf-help').hidden = !o.order; // §3.11.7: the order block, pf only
  $('order-lines').replaceChildren(...(o.order ? o.order.lines.map((l) => pairEl(l)) : []));
  $('s3').querySelector('[data-pair="fileToday"]').hidden = Boolean(o.order); // §3.11.7: no file-today line for pf
  $('grievance-block').hidden = !o.grievance; // §3.11.7 [cut 5]
  $('portal').textContent = o.grievance ? `${o.grievance.portal.name} ${o.grievance.portal.url}` : '';
  $('portal-note').hidden = !o.grievance || o.grievance.portal.verified;
  $('text-gr').textContent = o.grievance ? o.grievance.text : '';
  $('copy-gr').onclick = () => copyText(o.grievance.text, 'copy-gr-msg');
  $('summary-rows').replaceChildren(...o.summary.flatMap((r) => { // D-37
    const dt = document.createElement('dt');
    dt.className = pairClass('pair');
    dt.append(...pairNodes(r.label));
    const dd = document.createElement('dd');
    const bilingual = r.lines.length === 2 && r.label !== S.summaryGoesTo; // a Hindi/English value pair
    if (r.notGiven) {
      dd.className = pairClass('pair chip');
      dd.append(...pairNodes({ hi: r.lines[0], en: r.lines[1] }));
    } else if (bilingual && enFirst()) { // D-54: English first; with Hindi chosen the value lines are unchanged
      dd.className = 'value pair en-first';
      dd.append(...pairNodes({ hi: r.lines[0], en: r.lines[1] }));
    } else {
      dd.className = 'value';
      dd.append(...r.lines.map((line) => {
        const p = document.createElement('p');
        p.textContent = line;
        return p;
      }));
    }
    return [dt, dd];
  }));
  $('text-hi').textContent = o.hi;
  $('text-en').textContent = o.en;
  for (const id of ['copy-hi-msg', 'copy-en-msg', 'copy-gr-msg']) { $(id).textContent = ''; $(id).className = 'copy-msg'; }
  $('chars-line').hidden = !o.charsLine; // D-48 check 6
  $('chars-line').replaceChildren(...(o.charsLine ? [pairEl(o.charsLine)] : []));
  $('left-out').hidden = !o.leftOut.length;
  $('left-out').replaceChildren(...o.leftOut.map((m) => {
    const card = pairEl(m);
    card.classList.add('card', 'warning');
    return card;
  }));
  $('copy-hi').onclick = () => copyText(o.hi, 'copy-hi-msg');
  $('copy-en').onclick = () => copyText(o.en, 'copy-en-msg');
  $('ministry').textContent = o.ministry_department;
  $('authority').textContent = o.public_authority;
  $('info-note').hidden = !o.info; // D-63
  $('info-note').replaceChildren(...(o.info ? [pairEl(o.info.note), pairEl(o.info.central)] : []));
  for (const el of document.querySelectorAll('.where > :not(#where-info)')) el.hidden = Boolean(o.info);
  $('where-info').hidden = !o.info; // D-67 Q-12
  $('where-info').replaceChildren(...(o.info ? [pairEl(o.info.note)] : []));
  $('steps').replaceChildren(...o.steps.map((s) => pairEl(s, 'li')));
  $('ics').href = o.info
    ? `/api/reminder.ics?case=info&department=${encodeURIComponent(o.public_authority)}`
    : `/api/reminder.ics?case=${encodeURIComponent(o.caseId)}`;
  $('add-details').hidden = Boolean(page.details); // 2B: only when no details are saved
  $('saved-banner-s3').hidden = !savedOnS3; // N-6
  saveCurrentEntry(o);
}

// D-39: the first time an accepted draft reaches S3 one entry is added; each later render (AC-67)
// updates that same entry by session.rti_entry_id (architecture §17.5).
function saveCurrentEntry(o) {
  if (!session.rti_entry_id) session = { ...session, rti_entry_id: crypto.randomUUID() };
  const row = session.path === 'info' ? { label_hi: INFO.caseLabel.hi, label_en: INFO.caseLabel.en } : rowById(session.case_id); // D-63
  const ok = upsertEntry({
    id: session.rti_entry_id,
    created: todayKolkata(new Date()),
    label_hi: row.label_hi,
    label_en: row.label_en,
    public_authority: o.public_authority,
    ministry_department: o.ministry_department,
    hi: o.hi,
    en: o.en,
  });
  $('rti-save-failed').hidden = ok; // 6.2 item 2C; copy and .ics still work (AC-77)
}

const copyTimers = {};

async function copyText(text, msgId) {
  const msg = $(msgId);
  clearTimeout(copyTimers[msgId]);
  try {
    await navigator.clipboard.writeText(text);
    msg.className = 'copy-msg ok';
    msg.replaceChildren(pairEl(S.copied));
    copyTimers[msgId] = setTimeout(() => { msg.replaceChildren(); }, 2000);
  } catch {
    msg.className = 'copy-msg fail';
    msg.replaceChildren(pairEl(S.copyFailed));
  }
}

function startAgain() { // D-22; does not switch back to Wispr Flow (D-23)
  cancelSpeech();
  savedOnS3 = false; // the details themselves are kept (D-40)
  session = newSession(); // also clears the D-44 answer and the D-47 panel; the path is 'stuck' (D-60)
  infoQuestionsCall = null;
  page.panelOpen = false;
  for (const f of document.querySelectorAll('.notices-fold')) f.open = false; // D-70 C: closed again after Start again
  clearTyped();
  renderMain(startView());
  setButton('ready');
}

// ---- S4, my details (D-38, design §6A) ----

const FIELDS = ['name', 'address', 'phone'];
const FIELD_PROMPT = { name: S.promptName, address: S.promptAddress, phone: S.promptMobile };
const FIELD_LABEL = { name: S.labelName, address: S.labelAddress, phone: S.labelMobile };
const FIELD_CLEAN = { name: cleanName, address: cleanAddress, phone: cleanMobile };
const noValues = () => ({ name: null, address: null, phone: null });
// Page memory for the details screen; not part of Session, so "Start again" does not touch it.
const dc = {
  from: 's1', mode: null, field: null, single: false, values: noValues(), transcript: '', confirm: false, saved: false, failed: false,
};
let savedOnS3 = false;

function inCapture() {
  return dc.mode === 'capture' && !$('s4').hidden;
}

function openDetails(from) {
  cancelSpeech();
  Object.assign(dc, {
    from, single: false, values: { ...noValues(), ...(page.details || {}) }, transcript: '', confirm: false, saved: false, failed: false,
  });
  showScreen('s4');
  if (page.details) renderDetailsReview();
  else renderDetailsCapture('name');
}

function showDetailsTranscript() {
  $('d-transcript').hidden = !dc.transcript;
  $('d-transcript').textContent = dc.transcript ? `“${dc.transcript}”` : '';
}

// Only the prompts and the messages are spoken, never a captured value (D-38, AC-68).
function renderDetailsCapture(field, message = null) {
  dc.mode = 'capture';
  dc.field = field;
  $('s4').classList.add('capture');
  $('hold-bar').hidden = false;
  $('d-capture').hidden = false;
  $('d-review').hidden = true;
  $('d-saved').hidden = true;
  $('d-next').hidden = false;
  $('s4').querySelector('[data-pair="detailsEnglishLine"]').after($('lang-group')); // D-59
  $('lang-group').hidden = false;
  fillPair($('d-next'), blocked === 'mic' ? S.nextMic : S.detailsNext, enFirst());
  $('d-prompt').replaceChildren(pairEl(FIELD_PROMPT[field], 'div', enFirst()));
  $('d-prompt').after($('d-transcript'));
  showDetailsTranscript();
  const shown = blocked ? (blocked === 'mic' ? S.micDenied : S.sttNoFallback) : message;
  $('d-message').hidden = !shown;
  $('d-message-text').replaceChildren(...(shown ? [pairEl(shown, 'div', enFirst())] : []));
  $('d-try-again').hidden = !blocked;
  placeControls();
  $('type-box').hidden = false;
  $('d-prompt').scrollIntoView({ block: 'start' });
  if (blocked) {
    cancelSpeech();
    setButton('disabled');
    return;
  }
  const L = speakLang();
  speak(message ? [message[L], FIELD_PROMPT[field][L]] : [FIELD_PROMPT[field][L]], true);
}

function detailsBlocked(kind) { // D-7a, D-7k on S4: the same cards as S1
  blocked = kind;
  renderDetailsCapture(dc.field);
}

function nextField(value) {
  dc.values[dc.field] = value; // the accepted transcript stays shown (AC-62)
  const i = FIELDS.indexOf(dc.field);
  if (dc.single || i === FIELDS.length - 1) renderDetailsReview();
  else renderDetailsCapture(FIELDS[i + 1]);
}

function onDetailsResult(result) {
  if (!inCapture()) return; // he left the screen while it was working
  if (result.kind === 'mic_denied') {
    micGranted = false;
    detailsBlocked('mic');
    return;
  }
  if (result.kind === 'stt_failed') {
    if (page.stt === 'server') { // D-64: stays on the provider
      renderDetailsCapture(dc.field, S.sttSpeakAgain);
    } else if (SR) {
      page.stt = 'chrome';
      renderDetailsCapture(dc.field, S.sttSpeakAgain);
    } else {
      detailsBlocked('wispr');
    }
    return;
  }
  onDetailsTranscript(result.text, result.lang);
}

// Rule-based in both modes (D-38): nothing here calls /api/llm.
function onDetailsTranscript(text, lang) {
  const t = String(text || '').trim();
  dc.transcript = t;
  showDetailsTranscript();
  if (wordCount(t) === 0) { renderDetailsCapture(dc.field, S.notHeard); return; } // D-7b
  if (hasOtherScript(t) || isOtherLanguageTag(lang)) { renderDetailsCapture(dc.field, S.otherLanguage); return; } // D-7f
  if (isDontKnow(t)) { nextField(null); return; } // D-7l skips the field
  const r = FIELD_CLEAN[dc.field](t);
  if (r.value === null) {
    renderDetailsCapture(dc.field, r.reason === 'mobile' ? S.mobileMessage : S.notHeard);
    return;
  }
  nextField(r.value);
}

// The review is not spoken (D-38).
function renderDetailsReview() {
  cancelSpeech();
  dc.mode = 'review';
  dc.field = null;
  $('s4').classList.remove('capture');
  $('hold-bar').hidden = true;
  $('type-box').hidden = true;
  $('d-capture').hidden = true;
  $('lang-group').hidden = true; // D-59: capture only
  $('d-next').hidden = true; // N-4
  $('d-review').hidden = false;
  $('d-saved').hidden = !dc.saved;
  $('d-review').prepend($('d-transcript')); // the last accepted transcript is shown here too (AC-62)
  showDetailsTranscript();
  $('d-fields').replaceChildren(...FIELDS.map((f) => {
    const row = document.createElement('div');
    row.className = 'field-row';
    let value;
    if (dc.values[f] === null) {
      value = pairEl(S.skipped);
      value.classList.add('skipped');
    } else {
      value = document.createElement('p');
      value.className = 'field-value';
      value.textContent = dc.values[f];
    }
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'btn secondary compact';
    fillPair(again, S.speakAgain);
    again.addEventListener('click', () => speakAgainClick(f));
    row.append(pairEl(FIELD_LABEL[f]), value, again);
    return row;
  }));
  $('d-save').disabled = FIELDS.every((f) => dc.values[f] === null); // N-7
  $('d-save-failed').hidden = !dc.failed;
  const del = $('d-delete');
  del.hidden = !page.details;
  del.classList.toggle('confirm', dc.confirm); // N-14
  fillPair(del, dc.confirm ? S.confirmDelete : S.deleteDetails);
  $('d-past-note').hidden = !page.details; // D-38 past-RTIs note (AC-70)
}

function speakAgainClick(field) {
  Object.assign(dc, { confirm: false, saved: false, failed: false, single: true, transcript: '' });
  renderDetailsCapture(field);
}

function saveDetailsClick() {
  if (FIELDS.every((f) => dc.values[f] === null)) return; // AC-62
  const ok = saveDetails(dc.values);
  page.details = { ...dc.values }; // used until reload even when the write failed (AC-71)
  Object.assign(dc, { confirm: false, saved: ok, failed: !ok });
  if (ok && dc.from === 's3') {
    savedOnS3 = true;
    leaveDetails();
    return;
  }
  renderDetailsReview();
}

function deleteDetailsClick() {
  if (!dc.confirm) {
    dc.confirm = true;
    renderDetailsReview();
    return;
  }
  deleteDetails();
  page.details = null;
  Object.assign(dc, { values: noValues(), transcript: '', confirm: false, saved: false, failed: false });
  renderDetailsReview();
}

function leaveDetails() {
  cancelSpeech();
  dc.mode = null;
  if (dc.from === 's3') { // both texts rebuilt and the checks re-run with the current details (AC-67)
    blocked = null;
    const step = frameState.s3 ? frameState.s3.step : 5;
    renderOutput(buildOutput(session, page.details));
    if (step === 6) renderFrame('s3', 6, 'output');
    return;
  }
  renderMain(lastView);
  if (blocked) showBlocked(blocked);
  else setButton('ready');
}

// ---- S5 and S6, My RTIs (D-39, design §6B) ----

const rc = { listConfirm: false, entryConfirm: false, entryId: null };

// The row's three lines (D-39). Stored values are set as text only.
function rtiLines(e, el) {
  const line = (cls) => {
    const span = document.createElement('span');
    span.className = cls;
    return span;
  };
  const l1 = line('line1');
  const both = (hi, en) => (enFirst() ? `${en} / ${hi}` : `${hi} / ${en}`); // D-54
  l1.textContent = `${toDmy(e.created)} · ${both(e.label_hi, e.label_en)}`;
  const l2 = line('line2');
  l2.textContent = e.public_authority;
  const l3 = line('line3');
  const date = document.createElement('strong');
  date.textContent = toDmy(addDays(e.created, 30));
  l3.append(`${both(S.appealReminder.hi, S.appealReminder.en)}: `, date);
  el.replaceChildren(l1, l2, l3);
}

function openList() {
  cancelSpeech();
  rc.listConfirm = false;
  showScreen('s5');
  renderList();
}

// Read from storage each time it is shown; a read failure shows the empty list (N-8).
function renderList() {
  const entries = listEntries();
  $('rti-list').replaceChildren(...entries.map((e) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card rti-row';
    rtiLines(e, b);
    b.addEventListener('click', () => openEntry(e.id));
    return b;
  }));
  $('rti-empty').hidden = entries.length > 0;
  const del = $('rti-delete-all');
  del.hidden = entries.length === 0;
  del.classList.toggle('confirm', rc.listConfirm); // N-14
  fillPair(del, rc.listConfirm ? S.confirmDelete : S.deleteAll);
}

function deleteAllClick() {
  if (!rc.listConfirm) {
    rc.listConfirm = true;
    renderList();
    return;
  }
  rc.listConfirm = false;
  deleteAllEntries();
  renderList();
}

function openEntry(id) {
  rc.listConfirm = false;
  const e = listEntries().find((x) => x.id === id);
  if (!e) { renderList(); return; }
  rc.entryConfirm = false;
  rc.entryId = id;
  showScreen('s6');
  rtiLines(e, $('e-lines'));
  $('e-text-hi').textContent = e.hi;
  $('e-text-en').textContent = e.en;
  for (const msgId of ['e-copy-hi-msg', 'e-copy-en-msg']) { $(msgId).textContent = ''; $(msgId).className = 'copy-msg'; }
  const copy = (text, msgId) => { // exactly the saved text (AC-74)
    rc.entryConfirm = false;
    renderEntryDelete();
    copyText(text, msgId);
  };
  $('e-copy-hi').onclick = () => copy(e.hi, 'e-copy-hi-msg');
  $('e-copy-en').onclick = () => copy(e.en, 'e-copy-en-msg');
  renderEntryDelete();
}

function renderEntryDelete() {
  const del = $('e-delete');
  del.classList.toggle('confirm', rc.entryConfirm); // N-14
  fillPair(del, rc.entryConfirm ? S.confirmDelete : S.deleteRti);
}

function deleteEntryClick() {
  if (!rc.entryConfirm) {
    rc.entryConfirm = true;
    renderEntryDelete();
    return;
  }
  deleteEntry(rc.entryId);
  openList();
}

function leaveList() {
  rc.listConfirm = false;
  renderMain(lastView);
  if (blocked) showBlocked(blocked);
  else setButton('ready');
}

// ---- start ----

// D-42: a tap selects the language for every later recording; saved in this browser if possible.
function chooseLang(lang) {
  if (holding || buttonState === 'listening' || buttonState === 'working') return;
  const wasMissing = setupMissing();
  page.lang = lang;
  saveLang(lang); // on failure it is used for this visit only, with no message
  refreshPairs(); // D-54
  if (inCapture()) { // D-59: chosen on the details screen, which stays shown
    renderChoices();
    updateVoiceNotice();
    renderDetailsCapture(dc.field);
    return;
  }
  setupChanged(wasMissing);
}

// D-44: asked again on every run; never saved.
function chooseNumber(answer) {
  if (holding || buttonState === 'listening' || buttonState === 'working' || session.phase !== 'story') return;
  const wasMissing = setupMissing();
  session = setHasNumber(session, answer);
  setupChanged(wasMissing);
}

// D-60: the path choice, on the main screen at step 1 only; never saved. The D-44 answer is kept (D-67 Q-2).
function choosePath(path) {
  if (holding || buttonState === 'listening' || buttonState === 'working' || session.phase !== 'story') return;
  if ((session.path === 'info') === (path === 'info')) return;
  cancelSpeech();
  session = { ...session, path };
  renderMain(startView(path));
  setButton('ready');
  if (path === 'info') speak([INFO.opening[speakLang()]], true); // D-67 Q-4: spoken once, when chosen
}

function setupChanged(wasMissing) {
  updateVoiceNotice();
  if (blocked) {
    renderChoices();
    renderFrame('s1', frameState.s1.step, frameState.s1.kind);
    placeControls();
  } else {
    renderMain(lastView);
  }
  setButton(buttonState === 'speaking' ? 'speaking' : 'ready');
  // design A-3: when the second answer is given, the next-step line comes to the top
  if (wasMissing && !setupMissing()) $('s1').querySelector('.next-step').scrollIntoView({ block: 'start' });
}

async function init() {
  page.details = loadDetails(); // a read failure counts as no details (architecture §17.3)
  page.lang = loadLang(); // D-42: a read failure counts as no choice
  refreshPairs();
  renderMain(startView());
  setButton('ready');

  try {
    const r = await fetch('/api/config');
    if (r.ok) {
      const c = await r.json();
      page.config = { wispr: c.wispr === true, llm: c.llm === true, stt: c.stt === true, tts: c.tts === true };
    }
  } catch { /* defaults: no keys */ }
  refreshPairs(); // D-64, D-66: the privacy line names the provider when STT is configured
  updateVoiceNotice(); // D-67 Q-16
  page.stt = page.config.stt ? 'server' : (page.config.wispr ? 'wispr' : (SR ? 'chrome' : 'none')); // D-64 order
  if (page.stt === 'none') showBlocked('nostt'); // D-7i, AC-9

  if ('speechSynthesis' in window) {
    decideVoice(false);
    speechSynthesis.addEventListener('voiceschanged', () => decideVoice(false));
    setTimeout(() => decideVoice(true), VOICE_WAIT_MS);
  } else {
    decideVoice(true);
  }

  const hold = $('hold');
  hold.addEventListener('click', onTap);
  hold.addEventListener('contextmenu', (e) => e.preventDefault());
  $('lang-hi').addEventListener('click', () => chooseLang('hi'));
  $('lang-en').addEventListener('click', () => chooseLang('en'));
  $('path-stuck').addEventListener('click', () => choosePath('stuck'));
  $('path-info').addEventListener('click', () => choosePath('info'));
  $('num-yes').addEventListener('click', () => chooseNumber('yes'));
  $('num-no').addEventListener('click', () => chooseNumber('no'));
  $('type-field').addEventListener('input', () => {
    syncControls();
    // §3.11.6 [cut 1]: the first character typed on the read-back shows step 4; it stays until the reply is handled
    if (session.phase === 'readback' && !inCapture() && $('type-field').value && frameState.s1.step !== 4) renderFrame('s1', 4, 'readback');
  });
  $('type-send').addEventListener('click', onTyped);
  $('type-field').addEventListener('focus', () => setTimeout(showPromptAboveBox, 0)); // after the browser's own focus scroll
  $('accept').addEventListener('click', onAccept);
  $('change-office').addEventListener('click', onChangeOffice); // §3.11.6 [cut 2]
  $('panel-toggle').addEventListener('click', () => {
    page.panelOpen = !page.panelOpen;
    renderPanel();
  });
  $('try-again').addEventListener('click', async () => {
    if (blocked === 'wispr') { unblock(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      micGranted = true;
      unblock();
    } catch { /* still denied: M-MIC stays */ }
  });
  $('ics').addEventListener('click', () => renderFrame('s3', 6, 'output')); // D-36 step 6; the download goes ahead
  $('start-again-s2').addEventListener('click', startAgain);
  $('start-again-s3').addEventListener('click', startAgain);
  $('start-again-s1').addEventListener('click', () => { if (!holding && buttonState !== 'working') startAgain(); }); // D-52
  $('my-details').addEventListener('click', () => { if (!holding) openDetails('s1'); });
  $('add-details').addEventListener('click', () => openDetails('s3'));
  $('my-rtis').addEventListener('click', () => { if (!holding) openList(); });
  $('rti-delete-all').addEventListener('click', deleteAllClick);
  $('rti-list-back').addEventListener('click', leaveList);
  $('e-delete').addEventListener('click', deleteEntryClick);
  $('e-back').addEventListener('click', openList);
  $('d-skip').addEventListener('click', () => {
    if (holding || buttonState === 'working') return;
    dc.transcript = '';
    nextField(null);
  });
  $('d-save').addEventListener('click', saveDetailsClick);
  $('d-delete').addEventListener('click', deleteDetailsClick);
  $('d-back').addEventListener('click', () => { if (!holding) leaveDetails(); });
  $('d-try-again').addEventListener('click', async () => {
    if (blocked !== 'wispr') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        micGranted = true;
      } catch { return; } // still denied
    }
    blocked = null;
    renderDetailsCapture(dc.field);
  });
}

init();
