# App connections - research and possible roadmap

Researched December 23, 2026 (Seth asked). **Nothing here is approved or built.**
The idea: log in LogChamp and it shows up in your other apps, and the other way round.

How sure: **[official]** = a search result quoting that company's own pages.
**[outside]** = blogs, forums, other developers. Most company sites are blocked from
the cloud, so the pages were read through search only. Re-read the real terms before building.

## What each app allows

| App | LogChamp -> app | App -> LogChamp | Getting access |
|---|---|---|---|
| **Strava** | Yes, with sets, reps and weight (JSON or FIT upload, since May 21, 2026) [official] | Sets cannot be read back [outside] | Developer needs a Strava subscription; up to 10 users on self-service, then a review that can say no [outside] |
| **Garmin** | A *planned* workout to the watch: yes, through the Training API [official]; strength details not confirmed. A *finished* workout: no official way found | Finished activities as FIT files, which hold sets [official for FIT; outside for sets] | Free Starter tier, up to 1,000 users [official]; reopened Oct 21, 2026 [outside]. Sources disagree on how long approval takes |
| **Hevy** | Yes, whole workouts [outside copy of their API file] | Yes, plus a message on each new workout [official] | 10 users at once, then approval. Terms say tracker imports and mirrored sync are "generally less likely" to be approved, and are banned without it [official]. Building needs Hevy Pro |
| **Apple Health** | Workout summary only; no public way to store sets found | Same | Needs a real iPhone app |
| **Health Connect (Android)** | Yes; sets with weight are in the test version of Google's library (1.2.0 alpha, as of Aug 2026) [official] | Yes | Needs a real Android app and a Play Store declaration |
| **Google Health (was Fitbit)** | Works from a website; a strength workout with totals [official]. Sets not confirmed | Yes, sets not confirmed | Google review; details not checked |
| **Strong** | File only | File only | No public API found |

Middlemen that connect many apps at once start around $300-$400 a month (Junction,
Terra) [outside], and Garmin still has to approve you. Not worth it at this size.

## What decides the design

- **Nobody does full two-way sync of sets.** The realistic version: LogChamp is where the
  workout lives. It sends finished workouts out, and pulls in ones logged elsewhere.
- **Duplicates are the hard part.** A watch and LogChamp recording the same session must
  become one workout (match by time), and a workout LogChamp sent out must never come back in.
- **Exercise names need one shared table.** Every app has its own list. Custom lifts need
  a fallback ("other").
- **Garmin guesses the exercise**, and later corrections on the phone are not in the
  file [outside]. Anything pulled in should be reviewed before it counts.
- **Strava data must not reach an AI** [outside, several agree]. So Strava stays one way, out:
  pulled-in Strava data could not be shown to the Claude / ChatGPT connector.
- **Weights:** Strava and Hevy want kg. LogChamp only learns lb or kg for sure with the
  connector branch (`UserPrefs`), so that ships first.
- Expect every company to ask for a privacy policy. Ours (BK0) is still a draft.

## Possible order

1. **Your own data in and out.** Export every workout as a file. Import full history from
   Strong and Hevy: today those files only become a *block*, so someone switching loses
   their history. No permission needed, and the duplicate matching and name table built
   here are reused by everything below.
2. **Strava, out only.** The first real "log it here, it shows up there", sets included.
3. **Garmin.** Apply early, since approval is the unknown. First finished watch workouts
   in, then planned workouts to the watch (block days are a natural fit).
4. **A phone app** (the same site in an app shell), which opens Apple Health and Health
   Connect. The biggest step: store accounts, reviews, upkeep.
Hevy is out as a connection (Seth, Dec 23: same kind of app). Its export file still matters in
step 1, for people switching over. Seth called the rest good; when is still open.

Ask Garmin before step 3: does Starter include strength workouts with exercise, reps and
weight, both to the watch and back? May a finished workout be sent in?

## Questions for Seth

Who it is for (own use, or a selling point); whether a phone app is on the table; which
apps matter most; free or paid.

## Sources

- Strava: https://developers.strava.com/docs/uploads/ ,
  https://developers.strava.com/docs/changelog/ ,
  https://github.com/eschizoid/stride/issues/594 ,
  https://appsforstrava.com/blog/strava-developer-program-changes-2026 ,
  https://sahha.ai/blog/health-api-ai-restrictions/
- Garmin: https://developer.garmin.com/gc-developer-program/overview/ ,
  https://developer.garmin.com/gc-developer-program/enterprise/program-faq/ ,
  https://sahha.ai/blog/garmin-connect-api-reopened-fees/ ,
  https://the5krunner.com/2026/03/24/garmin-connect-plus-strength-apps/ ,
  https://forums.garmin.com/developer/fit-sdk/f/discussion/449359/personal-api-edited-strength-sets-missing-from-activity-fit-file-and-no-per-set-endpoint
- Hevy: https://developers.hevy.com/terms , https://developers.hevy.com/apps ,
  https://github.com/chrisdoc/hevy-mcp/blob/main/openapi-spec.json
- Google: https://developer.android.com/jetpack/androidx/releases/health-connect ,
  https://developers.google.com/health/data-types/workouts
- Apple: https://aifitnessapi.com/healthkit/exercise-and-fitness
- Middlemen: https://aifitnessapi.com/integrate/terra-api ,
  https://www.sahha.ai/compare/junction-alternatives/
