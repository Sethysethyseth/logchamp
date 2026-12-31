# Lock screen card + voice logging - where it stands (Dec 31, 2026)

Status: BUILDING, Dec 31, 2026. An Android test app exists: `phone-lab/` (its README says how to install and test it). Nothing is in the real
app. Replaces `docs/ideas/audio-logging.md` on `claude/bold-curie-s6vatv`.

## What Seth wants (his words, shortened)
- Press a button on the lock screen card or in the app and say "deadlift 315 for 2 rpe 8", or just "315 2 8": the app knows the lift.
- **At least 95% right.** "There has to be some secondary function" that looks over what the listener heard and corrects it. That is
  the second pass, below.
- Card and voice could be something people pay for.
- **No Mac.** GitHub's free Macs build and test the iPhone app; he should never need to own or rent one.
- He said yes to Capacitor and to building the test app.

## Pick up here
1. **Seth installs the test app on his Pixel** and says about 30 sets in his gym, marking each right or wrong. This is the number that
   counts: nobody has measured the phone's own listener yet.
2. Read what he sends. Under 95%: tune `phone-lab/www/understand.js` on the REAL misses. Fails on hearing, not on understanding: try a
   second listener next to the first (measured below, it helps).
3. iPhone next: the card in Swift, built and tested by the `iphone` job in the device lab.
4. When it is good: move the second pass into `client/src/lib`, feed it the real workout, and wrap the real app.
- **More network access was turned down Dec 31** because of the environment he was in (`dl.google.com`, `*.blob.core.windows.net`). Not
  needed: GitHub builds the app, and the lab prints its pictures into the log (`PIC` lines, base64).
- Open: seeing an iPhone LIVE without a Mac. Appetize runs iPhones in a browser; whether it shows the lock screen and this kind of card is
  not confirmed (their site is closed to the cloud session). On his own iPhone would need Apple's developer account.

## The second pass
`phone-lab/www/understand.js`. No AI, no network. It does not trust the words. It lists every set that makes sense right now (today's
lifts, real weights, reps, RPE) and picks the one that SOUNDS most like what was heard, leaning a little to last time's weight and reps.
- It knows how sure it is. Sure: logged, with Undo. Not sure: filled in, waiting for the check. A doubtful set is never saved by itself.
- It takes several guesses at once: phones give up to five.
- Tried on the locked phone in the device lab, handed the words: "Refifting to 8" filled in 315 x 2 @ 8, "Pinch press 1 85 freeze" bench press
  185 x 8, and the clear one was logged by itself. 21 to 498 ms.

100 new made-up sets, 7 computer voices, 3 noise levels, opened once after the logic was frozen (whole set right: lift, weight, reps, RPE):

| Listener | Quiet | Gym noise | Loud gym | Saved by itself | ...of those, right |
|---|---|---|---|---|---|
| Whisper base, words only | 71% | 61% | 34% | | |
| Whisper base + second pass | 94% | 82% | 64% | 59% | 96% |
| Whisper small, words only | 76% | 71% | 49% | | |
| Whisper small + second pass | 96% | 90% | 78% | 64% | 97% |
| Parakeet + second pass | 97% | 86% | 74% | 64% | 95% |
| **Small and Parakeet together + second pass** | **98%** | **92%** | **81%** | 65% | 97% |

"Words only" does not even check the lift name. So: 95% is reached in quiet, not yet in noise. Limits: computer voices, made-up noise, short
clips with the noise right on top of the voice. The phone's own listener, with word hints, is still untested. The two big models are several hundred MB,
too big to put in an app; they stand in for a good listener. Rerun: `docs/ideas/voice-bench/README.md`.

## Two jobs, not one
1. **Hear:** sound to words. This is the hard part.
2. **Understand:** words to a set. No AI needed: a small parser that knows the lift you are on, last time's weight and today's lifts.
   A trial version read "315 2 8", "three fifteen two eight" and "3, 15, 2, 8." all as 315 x 2, RPE 8.

## The first test (words only)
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

## What each phone allows (their docs, read Dec 31)
| | iPhone | Android |
|---|---|---|
| Buttons while locked | No: "On a locked device, buttons and toggles are inactive" until it is unlocked. Face ID often does that as you look at it. | **Yes, tried Dec 31** (Android 16 in the device lab, PIN set, still locked after the taps). Another maker's phone could differ. |
| Mic from the card, app closed | Not proven. One developer's report (iOS 26, error 561015905) has no answer, and going through the app asks for Face ID first. | **Yes, tried Dec 31**: a mic held since the workout started, and a mic asked for at the tap. Android opened it and did not silence it, phone still locked. No voice has gone through it yet: the cloud phone has no working mic (two tries at feeding it sound read zero). |
| Safe version | Tap opens LogChamp already listening. | Same. |
| Telling it what words to expect | `contextualStrings`: up to 100 phrases, one or two words each (iOS 10+). iOS 26 has a newer way (`AnalysisContext`). | `EXTRA_BIASING_STRINGS`, Android 13+, no limit given. |
| Works with no signal | Yes on newer phones; which ones was not found | Asked for with `EXTRA_PREFER_OFFLINE`; depends on the phone and its language pack |
| Card size and drawing | 160 points tall, drawn in Swift | Our own row is a normal notification; the pinned kind bans our own layout |

- Push to talk, never always listening: Google says its listener is not for continuous use, and it drains the battery.
- `client/vercel.json` blocks the mic on the website today.
- Pages: Apple "Adding interactivity to widgets and Live Activities", "contextualStrings", "DictationTranscriber", forum thread 836958. Google
  "Restrictions on starting a foreground service from the background", "Live Updates", `Notification.Action.Builder`, `RecognizerIntent`.

## Seeing it while we build
| | What it shows | Live? | Cost |
|---|---|---|---|
| `client/lock-screen-demo.html` (on `claude/bold-curie-s6vatv`) | the look and the taps, drawn, not a real phone | yes, in a browser | free |
| Device lab (`.github/workflows/device-lab.yml`) | our card on a locked Android, buttons really tapped; an iPhone 17 Pro simulator (by hand) | no: pictures a few minutes after each push | free while the repo is public |
| Android Studio's emulator on Seth's computer, or his Pixel on a cable | the real Android lock screen | yes | free |

A simulator cannot settle Face ID, the mic in a loud gym, or battery: those need a real phone.

## Rules for the design
Show what was heard, log it, one tap to undo. If a number is unsure, fill the row and wait for a tap instead of saving.

## Paying
Other apps already do voice logging: EchoLift $4.99 once, GymNote $2.99 a month or $29.99 for life, Copper $12.99 a month or $39.99 a year
(their store pages, Dec 31). Voice alone is not rare; knowing the lift, last time and the plan is. Not decided.
