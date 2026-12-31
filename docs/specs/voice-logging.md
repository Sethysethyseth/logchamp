# Voice logging - options (Dec 31, 2026)

Status: BEING DISCUSSED with Seth. Nothing built. Replaces `docs/ideas/audio-logging.md` on `claude/bold-curie-s6vatv`.

Seth: press a button on the lock screen card or in the app and say "deadlift 315 for 2 rpe 8", or just "315 2 8" because the app
knows the lift you are on. Card and voice could be something people pay for.

## Two jobs, not one
1. **Hear:** sound to words. This is the hard part.
2. **Understand:** words to a set. No AI needed: a small parser that knows the lift you are on, last time's weight and today's lifts.
   A trial version read "315 2 8", "three fifteen two eight" and "3, 15, 2, 8." all as 315 x 2, RPE 8.

## What was measured
22 phrases, 4 computer voices, three noise levels (264 clips), small free models on this computer, that parser on top.
"Right" = lift, weight, reps and RPE all correct.

| Model | Size | Quiet | Gym noise | Loud gym |
|---|---|---|---|---|
| Moonshine tiny | 118 MB | 36% | 43% | 27% |
| Moonshine base | 274 MB | 66% | 67% | 38% |
| Whisper base | 160 MB | 76% | 75% | 59% |

They fail on short bursts ("three fifteen, two, eight" became "Re-E1528") and gym words ("deadlift" became "It's lived"), because none can be
told what to expect. Limits: computer voices, made-up noise, no real person, the parser was tuned on the same phrases. Whisper tiny and a
20M Zipformer were only tried in an earlier round. Apple's and Google's own listening could not be tested here. Rerun:
`docs/ideas/voice-bench/` (models from the sherpa-onnx releases on GitHub, `sherpa-onnx<2`).

## Ways to hear
| Way | Cost to run | Good | Bad |
|---|---|---|---|
| A. The phone's own (Apple Speech, Android SpeechRecognizer) | nothing | nothing to download; can be given the words to expect (`contextualStrings`, `EXTRA_BIASING_STRINGS`) | differs by phone; needs the phone app |
| B. A small model inside the app | nothing | same on every phone, works with no signal | the numbers above, and the download |
| C. Online service | about $0.003 a minute or less | strong, some take word hints | needs signal, sound leaves the phone, a bill |
| D. Our own tiny model that knows ~100 gym words | nothing per use, real work once | could be small and good in noise | needs many real recordings |

**Suggested:** A plus our parser, C only as a fallback if a real test shows A is weak, D later if people use it.

## Lock screen rules (read Dec 31)
- **iPhone:** card buttons do nothing until the phone is unlocked (Apple, "Adding interactivity to widgets and Live Activities"). Starting the
  mic from the card with the app closed is not proven: developers report error 561015905. Safe version: the tap opens LogChamp already listening.
- **Android:** Google lists "interacting with a notification" as an allowed way to start the mic from the background, but the same page also says
  otherwise. Must be tried on a phone.
- `client/vercel.json` blocks the mic on the website today.

## Seeing it while we build
| | What it shows | Live? | Cost |
|---|---|---|---|
| `client/lock-screen-demo.html` (on `claude/bold-curie-s6vatv`) | the look and the taps, drawn, not a real phone | yes, in a browser | free |
| Device lab (`.github/workflows/device-lab.yml`) | a real Android lock screen; an iPhone 17 Pro simulator on a Mac | no: pictures and film after each push, a few minutes later | free while the repo is public |
| Android Studio's emulator on Seth's computer, or his Pixel on a cable | the real Android lock screen | yes | free |
| A rented Mac | the real iPhone simulator | yes | not priced |

A simulator cannot settle Face ID, the mic in a loud gym, or battery: those need a real phone.

## Rules for the design
Show what was heard, log it, one tap to undo. If a number is unsure, fill the row and wait for a tap instead of saving.

## Paying
Other apps already do voice logging: EchoLift $4.99 once, GymNote $2.99 a month or $29.99 for life, Copper $12.99 a month or $39.99 a year
(their store pages, Dec 31). Voice alone is not rare; knowing the lift, last time and the plan is. Not decided.

## Next
Seth records about 30 sets in his gym on his phone. That replaces the computer voices, and A can be tried on the same words.
