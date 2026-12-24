let audioContext: AudioContext | null = null
let alertVoice: SpeechSynthesisVoice | null = null
let voicesRequested = false

const FEMALE_VOICE_HINTS = [
  'female',
  'woman',
  'zira',
  'hazel',
  'susan',
  'heera',
  'samantha',
  'victoria',
  'karen',
  'moira',
  'tessa',
  'fiona',
  'veena',
  'raveena',
  'linda',
  'anna',
  'eva',
  'aria',
  'jenny',
  'sonia',
  'libby',
  'natasha',
  'catherine',
  'serena',
  'kate',
  'kathy',
  'nicky',
  'allison',
  'ava',
  'zoe',
  'martha',
  'salli',
  'joanna',
  'kendra',
  'kimberly',
  'ivy',
  'nicole',
  'emma',
  'amy',
  'olivia',
  'siri female',
  'google uk english female',
  'google us english',
]

const MALE_VOICE_HINTS = [
  ' male',
  'david',
  'mark',
  'george',
  'james',
  'daniel',
  'alex',
  'fred',
  'thomas',
  'ravi',
  'richard',
  'aaron',
  'arthur',
  'gordon',
  'jacques',
  'google uk english male',
]

function getAudioContext(): AudioContext | null {
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!audioContext || audioContext.state === 'closed') audioContext = new Ctor()
  return audioContext
}

function voiceLabel(voice: SpeechSynthesisVoice): string {
  return `${voice.name} ${voice.voiceURI}`.toLowerCase()
}

function isFemaleVoice(voice: SpeechSynthesisVoice): boolean {
  const label = voiceLabel(voice)
  return FEMALE_VOICE_HINTS.some((hint) => label.includes(hint))
}

function isMaleVoice(voice: SpeechSynthesisVoice): boolean {
  if (isFemaleVoice(voice)) return false
  const label = voiceLabel(voice)
  return MALE_VOICE_HINTS.some((hint) => label.includes(hint))
}

function scoreVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase().replace('_', '-')
  const preferred = navigator.language.toLowerCase().replace('_', '-')
  let score = 0
  if (isFemaleVoice(voice)) score += 100
  if (isMaleVoice(voice)) score -= 100
  if (lang === preferred) score += 20
  else if (lang.slice(0, 2) === preferred.slice(0, 2)) score += 10
  if (voice.localService) score += 5
  return score
}

function pickFemaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const ranked = [...voices].sort((left, right) => scoreVoice(right) - scoreVoice(left))
  const female = ranked.find((voice) => isFemaleVoice(voice) && !isMaleVoice(voice))
  return female ?? ranked.find((voice) => !isMaleVoice(voice)) ?? null
}

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!('speechSynthesis' in window)) return Promise.resolve([])
  const existing = window.speechSynthesis.getVoices()
  if (existing.length) return Promise.resolve(existing)

  return new Promise((resolve) => {
    const finish = () => {
      window.clearTimeout(timeout)
      window.speechSynthesis.removeEventListener('voiceschanged', finish)
      resolve(window.speechSynthesis.getVoices())
    }
    const timeout = window.setTimeout(finish, 1500)
    window.speechSynthesis.addEventListener('voiceschanged', finish)
  })
}

async function ensureAlertVoice(): Promise<SpeechSynthesisVoice | null> {
  if (alertVoice) return alertVoice
  const voices = await loadVoices()
  alertVoice = pickFemaleVoice(voices)
  return alertVoice
}

function applyAlertVoice(utterance: SpeechSynthesisUtterance, voice: SpeechSynthesisVoice | null) {
  if (voice) {
    try {
      utterance.voice = voice
      utterance.lang = voice.lang
      utterance.pitch = 1
      return
    } catch {
      // Safari can reject a stale voice object; fall through to pitch.
    }
  }
  utterance.lang = navigator.language || 'en-US'
  utterance.pitch = 1.2
}

function unlockWebAudio(context: AudioContext) {
  const buffer = context.createBuffer(1, 1, context.sampleRate || 22050)
  const source = context.createBufferSource()
  source.buffer = buffer
  source.connect(context.destination)
  source.start(0)
}

function speakNow(utterance: SpeechSynthesisUtterance) {
  const synth = window.speechSynthesis
  if (synth.speaking || synth.pending) synth.cancel()
  synth.resume()
  synth.speak(utterance)
}

export function prepareAlerts() {
  if (voicesRequested || !('speechSynthesis' in window)) return
  voicesRequested = true
  void ensureAlertVoice()
  window.speechSynthesis.addEventListener('voiceschanged', () => {
    alertVoice = pickFemaleVoice(window.speechSynthesis.getVoices())
  })
}

export function unlockAudio() {
  const context = getAudioContext()
  if (context) {
    if (context.state === 'suspended') void context.resume()
    try {
      unlockWebAudio(context)
    } catch {
      // Some browsers throw if a source node is started twice; the context is still usable.
    }
  }

  if (!('speechSynthesis' in window)) return
  prepareAlerts()
  const warmUp = new SpeechSynthesisUtterance(' ')
  warmUp.volume = 0
  applyAlertVoice(warmUp, alertVoice)
  speakNow(warmUp)
}

export async function resumeAlerts() {
  const context = getAudioContext()
  if (context?.state === 'suspended') await context.resume()
  if ('speechSynthesis' in window) window.speechSynthesis.resume()
}

export async function playBeep() {
  const context = getAudioContext()
  if (!context) return
  if (context.state === 'suspended') await context.resume()

  const now = context.currentTime
  for (let index = 0; index < 3; index += 1) {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = index === 2 ? 988 : 784
    gain.gain.setValueAtTime(0.0001, now + index * 0.22)
    gain.gain.exponentialRampToValueAtTime(0.18, now + index * 0.22 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.22 + 0.18)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(now + index * 0.22)
    oscillator.stop(now + index * 0.22 + 0.2)
  }

  await new Promise((resolve) => window.setTimeout(resolve, 700))
}

export function vibrateAlert() {
  try {
    navigator.vibrate?.([180, 80, 180, 80, 280])
  } catch {
    // Vibration is optional and blocked on some phones.
  }
}

export async function speakAlert(message: string) {
  if (!('speechSynthesis' in window)) return
  const voice = await ensureAlertVoice()
  await resumeAlerts()
  const utterance = new SpeechSynthesisUtterance(message)
  utterance.rate = 1
  utterance.volume = 1
  applyAlertVoice(utterance, voice)

  await new Promise<void>((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      resolve()
    }
    utterance.onend = finish
    utterance.onerror = finish
    window.setTimeout(finish, 4000)
    window.setTimeout(() => speakNow(utterance), 40)
  })
}
