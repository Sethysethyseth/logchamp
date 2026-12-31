/**
 * Release notes for the What's New modal (latest release, once per device)
 * and the Profile > What's new archive page (all releases).
 *
 * Newest release FIRST. Publishing a release = prepend an entry here and
 * commit; the changed `id` is what re-triggers the modal on every device.
 * `id` must be unique and stable (date-based slug by convention). `date`
 * is the release date as YYYY-MM-DD (rendered via formatReleaseDate).
 *
 * Copy is display-layer: say "LogChamp" in text. Identifiers/keys keep the
 * workoutdb- prefix (rename boundary - see AGENTS.md). Keep copy
 * non-technical - user-facing outcomes, no internal metric names.
 * Plain language only: what changed for the person using the app.
 *
 * Shape:
 * - `sections: [{ heading, items }]` is the concise layer. Five bullets
 *   or fewer across the whole release (count every item, not every
 *   heading). The modal and the first view of a release show only this.
 * - `details` is optional:
 *   `[{ heading, body: string[], where?: string }]`. `body` holds short
 *   paragraphs. `where` is a plain tap path such as "Profile, then
 *   Training". Releases without `details` render exactly as the concise
 *   layer alone.
 * - `action` is optional: `{ label: string, to: string }` - an in-app
 *   route shown as a link under the concise sections (modal and archive).
 *   Releases without it render exactly as they did before.
 * - `hello` is optional: a message that goes above the bullets in the pop-up
 *   (UpdateHello.jsx). With it, the sunshine is in the top left of every page
 *   and opens the rating (SlopSun.jsx).
 *
 * The modal + archive page are PROD-ONLY (gated via isProdEnv); publishing
 * a release still just means prepend an entry here and merge to main.
 * Staging can preview the page and the Profile card with ?preview=1
 * (see isWhatsNewPreview), and open the card from there. The pop-up never
 * opens by itself off prod.
 */
export const RELEASES = [
  {
    id: "2026-12-drop-sets",
    date: "2026-12-31",
    title: "Drop sets",
    action: { label: "See it on Analytics", to: "/analytics" },
    // Claude's words this time; Seth handed it over (Dec 31).
    hello:
      "yo, drop sets are in. turn them on up top in your next workout, burn yourself out, and let me know what you think via lebron",
    sections: [
      {
        heading: "Drop sets",
        items: [
          "Turn on Drop sets at the top of a workout and every exercise gets a Drop set button.",
          "Drops add to your sets and pounds for the week. They never count as a record or make a lift look like it's slipping.",
          "Tap a lift, then Drop sets under its graph, to see each drop get stronger.",
        ],
      },
      {
        heading: "Analytics",
        items: [
          "2, 4, 8 and 12 weeks are always right there to tap, and the graphs draw in every time you switch.",
          "Tap the last point on a graph and you can read the whole label now.",
        ],
      },
    ],
    details: [
      {
        heading: "Logging a drop set",
        body: [
          "Log your set, tap Drop set, then add each drop. The weights fill in for you and you can change them. Rest starts when you tap End.",
          "Drop sets are off until you turn them on. They aren't in block days, timed sets or the Table layout yet.",
        ],
        where: "In a workout, the row of options at the top",
      },
      {
        heading: "What a drop counts as",
        body: [
          "Each drop is one more set for the week, so a set with two drops is three sets. The bars under a lift show drops in a paler color.",
          "Your top set, records and rep maxes only look at the set you started with.",
        ],
        where: "Analytics, then tap a lift",
      },
    ],
  },
  {
    id: "2026-12-five-tabs",
    date: "2026-12-29",
    title: "Sneaky little second update",
    action: { label: "See it on Analytics", to: "/analytics" },
    // Seth's own words, exactly as he typed them. Don't tidy.
    hello:
      "uh ohhh, sneaky little second update in the pocket. HUGE UPDATE, nah just kidding, just fixed the ui a bit and added some new models. let me know what you think if you have time via lebron",
    sections: [
      {
        heading: "Five tabs",
        items: [
          "Blocks have their own tab: what's up next, and how you're doing against the plan.",
          "Workouts holds your History and your Saved workouts together.",
          "Analytics is down to two: Lifts and Muscles. Tap a lift and it opens right there.",
        ],
      },
      {
        heading: "Looks",
        items: [
          "39 new gear models, like the pec deck, belt squat and trap bar.",
          "LogChamp has its own app icon now.",
        ],
      },
    ],
    details: [
      {
        heading: "Where things went",
        body: [
          "History and Library are now one tab, Workouts. Your custom exercises are under Saved.",
          "Strength and Exercises are now one list called Lifts. Block progress moved from Analytics to the Blocks tab. How each lift went against the plan is under Saved.",
          "Your old links still work.",
        ],
      },
      {
        heading: "Inside a lift",
        body: [
          "Graph is your top set, with your sets each week right under it. Tap a week to see both.",
          "Records has your heaviest, your most reps, and every time you beat your heaviest. Tap one to put it back on the bar.",
          "Rep maxes is about what you could lift for 1 to 15 reps, plus your 1RM guess over time.",
          "Records now only count what you really lifted, not a 1RM guess, so you may see fewer than before. And one rep counts as exactly what you lifted, so some 1RM guesses come down a little.",
        ],
        where: "Analytics, then tap a lift",
      },
      {
        heading: "Left and right",
        body: [
          "Log a lift by side and Graph can show left against right, with the difference in percent.",
          "Records and Rep maxes are kept for each side on its own.",
          "Logging left and right is steadier too: pairs stay together, and a side you delete stays deleted.",
        ],
        where: "Analytics, then tap a one-arm or one-leg lift",
      },
      {
        heading: "Block progress",
        body: [
          "See the whole block as one graph: you, the plan, and our guess for the weeks ahead. Under it, every lift is marked ahead, on plan or behind. Tap one to see it week by week.",
        ],
        where: "Blocks, then Progress",
      },
      {
        heading: "This week on Home",
        body: [
          "The days you trained light up. Tap a day or a number to see what's behind it.",
          "Beat last time, Highlights and Recent start out hidden, unless you set up Home yourself before. You can turn them on.",
        ],
        where: "Home, then Edit Home",
      },
      {
        heading: "The new gear",
        body: [
          "Many lifts now stand on the right machine instead of the closest one we had. Tap the gear on a lift to see it do a rep.",
          "The new models are there for your own exercises too.",
        ],
      },
      {
        heading: "Your own exercises",
        body: [
          "If you add an exercise LogChamp already has under another name, it shows you that one to use instead, so your sets stay together. The ones you already made are left alone.",
        ],
      },
      {
        heading: "Getting the new icon",
        body: [
          "If LogChamp is already on your home screen, you may still see the old icon. Some Android phones change it by themselves after a while.",
          "On an iPhone you have to remove LogChamp and add it again. Finish any workout first: removing it can sign you out and reset things kept only on that phone, like your theme. Workouts saved to your account are safe.",
        ],
      },
    ],
  },
  {
    id: "2026-12-arena-floor",
    date: "2026-12-27",
    title: "Your lifts, on the arena floor",
    tagline: "Every tab is a room in the arena now, starting at the login screen.",
    action: { label: "See it on Analytics", to: "/analytics" },
    // Seth's own words, exactly as he typed them. Don't tidy.
    hello:
      "new update brothaa, got some stuff and would love your critiques, ive temporarily placed a lebron james in the top left of the screen, please press this guy, and you can leave a rating 1-10 where 1 is straight slop, and 10 is fucking wicked. Feel free to leave any critiques, or if you have any ideas brother let it rip. Thanks beast 8)",
    // Not shown any more: the sunshine took over from the tour (Dec 26). Goes when the tour's files go.
    tour: {
      title: "Ayo new update",
      lines: [
        "New stuff and I want your help. Gimme like a min of your time and tell me if any of this new shit is over the top slop.",
        "(If you don't help me this will disappear, but it will haunt the corner of your screen somewhere, probably, maybe.)",
      ],
      stops: [
        {
          id: "flow",
          title: "New arena",
          arenaOnly: true,
          beats: [
            { to: "/", arena: true, line: "Every tab is a room. Tap through them." },
            { to: "/sessions", arena: true, line: "Every workout adds to the crowd." },
          ],
        },
        {
          id: "analytics",
          title: "New analytics",
          beats: [
            { to: "/analytics?view=strength&scope=regular", view: true, line: "What you gained on each lift." },
            { to: "/analytics?view=exercises&scope=regular", view: true, line: "Every lift, best gains first." },
            { to: "/analytics?view=muscles&scope=regular", view: true, line: "What you hit, what you skipped." },
          ],
        },
        {
          id: "blocks",
          title: "Blocks page",
          blocksOnly: true,
          beats: [
            {
              to: "/analytics?scope=blocks",
              line: "You vs the plan.",
            },
          ],
        },
        {
          id: "search",
          title: "Better search",
          beats: [
            { to: "/templates", tryIt: "search", line: "Typos work. 66 new lifts." },
          ],
        },
        {
          id: "ai",
          title: "Bring your own AI",
          beats: [
            {
              to: "/profile/ai",
              line: "Coach chat is out. Claude or ChatGPT is in.",
            },
          ],
        },
        {
          id: "arrange",
          title: "Edit your screens",
          beats: [{ to: "/", edit: true, line: "Drag it, hide it." }],
        },
      ],
    },
    sections: [
      {
        heading: "The Arena",
        items: [
          "Go from Home to Analytics and the view moves down to the platform. Your lift's own gear stands there, loaded to your top set.",
          "History, Library and Profile are parts of the arena too: the stands your workouts fill, the weight room, and your locker room.",
          "Logging in walks you down into the arena, through a city built from gym gear.",
        ],
      },
      {
        heading: "Analytics",
        items: [
          "Strength comes first. Tap a lift for its graph, with one green number: what you gained at the same effort.",
          "Strength, Exercises, Muscles and Execution stay at the top as you scroll, so the other three are always one tap away.",
          "Blocks have their own page. Switch between Regular, Blocks and Everything at the top, and see each lift against its plan with a forecast for the weeks ahead.",
        ],
      },
      {
        heading: "Home",
        items: [
          "Beat last time names your next lifts and the one-more-rep target for each.",
          "Hold a card on Home or Analytics to move it or hide it.",
        ],
      },
      {
        heading: "Also changed",
        items: [
          "Exercise search puts the everyday lift first, learns the ones you log, forgives typos, and knows gym names and muscles (try \"abs\").",
          "66 more exercises, like Bulgarian split squat, belt squat, assisted pull-up, weighted dip, single-leg RDL and tibialis raise.",
          "Adding your own exercise is one screen now, and it fills in the muscles and the gear for you when it knows the movement.",
          "The coach chat is gone. In AI access, connect Claude, ChatGPT or any AI that supports MCP, and ask it about your training.",
        ],
      },
    ],
    details: [
      {
        heading: "The platform on Analytics",
        body: [
          "Strength and Exercises put the lift you picked on the platform. Drag sideways on it to turn it around, or tap it to see it do a rep. Leg press, hack squat, leg extension, leg curl, Smith, cable and press machine lifts each stand on their own machine. Muscles shows the figure on a lit screen, brighter where you trained more. Execution shows a stack of plates for each planned lift.",
          "If you pick a lift while scrolled down, its gear waits and lands when you scroll back up.",
          "Open a lift under Exercises and tap a rep max, such as 3RM or 5RM. The bar is loaded with that weight, plate for plate, and the scoreboard says the same number.",
        ],
        where: "Analytics, any tab, with Arena on",
      },
      {
        heading: "Rooms for History, Library and Profile",
        body: [
          "Each is its own part of the arena: History is the stands, Library the weight room under them, Profile the locker room. History's seats are your last 11 weeks: a row for each week, a section for each day. Every workout lights up its section, and the one you open gets on its feet. The rest of the crowd grows with every workout you finish, up to a full house at 1,000, and each week of your first ten in a row adds something to the place. Change tab and the lights go down on one room and come up on the next. Library's board follows your block. In Profile, your first workout puts a crown in your locker, and your 100th and 1,000th each hang a banner.",
        ],
        where: "The top of each tab, with Arena on. Scroll up past the top for the full view",
      },
      {
        heading: "This week and Beat last time",
        body: [
          "This week is your last seven days: a strip, Workouts, and PRs, with a link to Analytics. Beat last time shows up to three lifts: last time's top set and the one-more-rep target. On a block day it follows what is up next; otherwise it uses your top lifts.",
        ],
        where: "Home",
      },
      {
        heading: "Arrange Home and Analytics",
        body: [
          "Press and hold a card on Home, or tap Edit Home at the bottom, then drag it anywhere. Drop it on the left or right half of another card to put them side by side. Drag a card to the bar at the bottom, or tap its minus, to hide it. It leaves a thin strip in its place; tap that to bring it back. Undo and Reset are in the same bar.",
          "Analytics works the same way: hold a card's title, or tap Edit Analytics at the bottom. Both layouts are saved on this device.",
        ],
        where: "Home or Analytics, then Edit at the bottom",
      },
      {
        heading: "Left and right sets",
        body: [
          "The X on a left or right set now deletes only that side, not both. The side that stays keeps its place.",
        ],
        where: "Any lift you log with L/R on",
      },
      {
        heading: "One answer first, the rest when you pull up",
        body: [
          "With the arena open, each tab starts with what you came for: the lift on the platform and what it gained, your last workout, the block you are on, or the settings you change most. Pull the page up and it opens into everything else.",
          "Swipe between tabs and the page stays where you left it. Your week streak is in History too, and a workout counts for the day you did it, even if you finish or fix it later.",
        ],
        where: "Any tab on a phone, with Arena on",
      },
      {
        heading: "The way in",
        body: [
          "While LogChamp loads you can throw the crown around. When it is ready, the crown lands on the scoreboard and the app opens from there. Tap to skip.",
        ],
        where: "Opening the app, or logging in",
      },
      {
        heading: "Library and History",
        body: [
          "History shows each workout's top lift with a picture of its gear. In Library, your own exercises get a picture too.",
          "Sharing programs is put away until it is ready. Your programs are all still there.",
        ],
        where: "History; Library",
      },
      {
        heading: "Regular, Blocks, Everything",
        body: [
          "Regular leaves block workouts out, so a deload or a peak week doesn't bend your usual trends. It tells you how many it left out. Everything counts them all, and Blocks shows one block at a time. LogChamp opens on the one you tapped last. Home, records and last time's numbers still count every workout. If you have never started a block, nothing changes.",
          "A block has two pages. Lifts shows whether each lift is ahead or behind the plan. On the graph, dashes are the plan, the solid line is what you lifted, and the shaded part is where the lift is heading. After two weeks of logging the forecast starts, and it keeps score of its own past calls.",
          "Days is the board: every planned day, filled in as you train. Tap a day to see what you logged.",
        ],
        where: "Analytics, then Blocks",
      },
      {
        heading: "One green number per lift",
        body: [
          "The number beside a lift is what you gained at the same effort across the weeks you picked. Without enough RIR or RPE logged, it compares your first and last top set instead, and says so.",
          "The graphs are wider, and the lift you tap gets a large one at the top.",
        ],
        where: "Analytics, then Strength",
      },
      {
        heading: "Exercises",
        body: [
          "The list is sorted by gain. Open a lift and its estimated 1RM history comes first, followed by weight targets, records, top sets and weekly volume.",
        ],
        where: "Analytics, then Exercises, then a lift",
      },
      {
        heading: "Muscles, week by week",
        body: [
          "Tap a muscle to open its weeks and see when you last trained it. Tapping it on the figure does the same. A muscle you trained this morning now says today.",
        ],
        where: "Analytics, then Muscles",
      },
      {
        heading: "Use your own AI",
        body: [
          "AI access now starts with connecting your own AI to LogChamp: Claude, ChatGPT, Grok, or any other that can connect to an MCP server. Once connected, it can read your training, check how a block is going against its plan, and draft a block you review here. Messages you can send it are ready to copy.",
          "It can also correct a set you typed wrong, if you turn that on. It shows you the change first, and AI access keeps a list with an Undo for each one.",
          "The coach chat has left the app, and so have its saved chats in History. If you have any, you can delete them at the bottom of AI access. Have AI fix this file is still here when you import a block.",
        ],
        where: "Profile, then AI access",
      },
      {
        heading: "Profile, sorted",
        body: [
          "Settings are in three groups: App, Account and Help. Layout is one page now, for both Home and Analytics.",
        ],
        where: "Profile, then Layout",
      },
      {
        heading: "New best",
        body: [
          "Your latest record from the last seven days, with its gear on the arena floor. Drag it to turn it. The card is hidden until you add it.",
        ],
        where: "Home, then Edit Home, then New best, then Show",
      },
    ],
  },
  {
    id: "2026-11-arena",
    date: "2026-11-16",
    title: "A new look: the Arena",
    tagline: "The feel is the same. It just looks better.",
    action: { label: "Change the look in Appearance", to: "/profile/appearance" },
    sections: [
      {
        heading: "The Arena",
        items: [
          "LogChamp now opens in the Arena: a pixel gym at the top of every screen. Each tab is a place in it.",
          "Everything works the way it did. Your workouts, numbers and settings are right where you left them.",
          "Prefer the old look? Go to Profile, then Appearance, and pick Classic under Look. Switch back any time.",
        ],
      },
      {
        heading: "Also new",
        items: [
          "Analytics cards rise in, numbers roll up and charts draw. Tap an exercise to open its details under it.",
          "The coach keeps working while you do something else, tells you when it has answered, and chats are saved in History.",
        ],
      },
    ],
    details: [
      {
        heading: "Switching back to Classic",
        body: [
          "Classic is the look from before this update, and it still comes in Light, Dark and System. Pick Classic under Look and the Arena steps aside. Pick Arena to bring it back. The Arena has its own lighting, so it has no light or dark setting.",
          "Nothing is lost either way: your workouts, numbers and settings stay put. The choice is per device.",
        ],
        where: "Profile, then Appearance",
      },
      {
        heading: "The places",
        body: [
          "Each tab is a place in the gym. Home is the platform. Analytics is the scoreboard. History is the home crowd. Library is the playbook. The coach is coach's corner. Profile is the locker room. Boards show your own numbers for that place.",
        ],
        where: "Any tab, at the top of the screen",
      },
      {
        heading: "Scrolling and the full view",
        body: [
          "As you scroll, the room folds to a scoreboard strip or a thin rail. Drag sideways to move between tabs. Keep scrolling up past the top of a page and it opens into the full view. Scroll down and the page comes back. Pinch to look closer and drag around.",
        ],
        where: "Any tab with the arena at the top",
      },
      {
        heading: "Logging in the Arena",
        body: [
          "A live workout starts with one row: the name, Setup, and X to discard. Under that, chips for RIR or RPE, Exercise notes, Repeat last, and Timer. The scoreboard strip is the workout's clock and rest timer. Finish workout sits at the end of the page.",
        ],
        where: "Any live workout",
      },
      {
        heading: "Motion everywhere else",
        body: [
          "Moving between tabs slides pages in tab order. A finished workout in History grows into its summary. On Analytics, cards rise in, numbers roll up, and charts draw. Tap an exercise to open its details right under it.",
        ],
        where: "Bottom tabs, History, Analytics",
      },
      {
        heading: "Coach",
        body: [
          "Ask a question and go do something else: the coach keeps working, and a bar tells you when it has answered. Saved chats live in History next to your workouts. On a phone, the question box sits right above the keyboard.",
        ],
        where: "Home, Ask the coach, or History, then Coach",
      },
      {
        heading: "Small things",
        body: [
          "Swipe the workout bar or the coach bar sideways to clear it off the screen. Your workout stays on Home and the coach's answer still arrives. Logging on a phone keeps what you type, without bumps or lost numbers.",
        ],
        where: "The bars at the bottom of any page, and any live workout",
      },
    ],
  },
  {
    id: "2026-10-quality-of-life",
    date: "2026-10-09",
    title: "Logging setup, rest, and a coach page",
    tagline: "Set up logging once, rest between sets, and pick up old chats.",
    sections: [
      {
        heading: "Logging",
        items: [
          "Units, effort, notes, repeat last, and the rest timer live under Training. A bar on each workout switches the common ones in one tap.",
          "With Repeat last time's numbers on, empty sets show your last weight and reps. Tap the set number to log them.",
          "A rest timer starts when you log a set. Add or take away 15 seconds, or skip it.",
        ],
      },
      {
        heading: "Finishing",
        items: [
          "You can finish when some sets have no effort, after a short warning. Discard a mistaken workout from Home.",
        ],
      },
      {
        heading: "Coach",
        items: [
          "The coach has its own page, including how-to help with AI access off. Chats are saved under Library, then Coach.",
        ],
      },
    ],
    details: [
      {
        heading: "Logging setup in one place",
        body: [
          "Weight unit, effort scale, exercise notes, and set notes moved out of the workout screen. The bar at the top of a live workout switches RIR or RPE, exercise notes, and Repeat last in one tap. Edit on that bar, or Profile, then Training, has the rest.",
        ],
        where: "The bar at the top of a live workout, or Profile, then Training",
      },
      {
        heading: "Repeat last time's numbers",
        body: [
          "Turn this on under Training. Every empty set shows what you lifted last time, in grey. Tap the set number to log those numbers, or type your own. Last time's RPE or RIR shows in grey as a reminder, but you always enter today's yourself, and nothing is saved until you log it. On a block day the plan still comes first. Last time only fills a weight the plan left blank.",
        ],
        where: "Profile, then Training, then Repeat last time's numbers",
      },
      {
        heading: "Rest timer",
        body: [
          "After you log a set, a timer sits just above Finish workout. The default is two minutes. Change it under Training, Duration. A block's own rest time wins for that exercise. Use -15s, +15s, or Skip. It keeps counting if you leave and come back, and phones that support it give a short buzz when rest is over.",
        ],
        where: "Any live workout, just above Finish workout",
      },
      {
        heading: "More room while you log",
        body: [
          "Only the exercise name stays pinned while you scroll a workout, and once you log a set the Finish button drops its instructions, so your sets get more of the screen. Remove an exercise from the ... next to its name. Add RIR takes you to the first set that needs it and highlights each one. With Repeat last time's numbers on, the set number you can tap is outlined.",
        ],
        where: "Any live workout",
      },
      {
        heading: "Finish with effort missing",
        body: [
          "Finish workout no longer stops you when a logged set has no RIR or RPE. You get a short warning that those sets will not count toward effort stats, then Finish anyway or go back and add them. The warning names how many sets are missing.",
        ],
        where: "Finish workout, on a live workout",
      },
      {
        heading: "Discard from Home",
        body: [
          "The x on a live workout still throws it away. You can also discard from the In progress card on Home, or from the In progress bar, after a confirm. A notice on Home tells you it's gone. Those confirms now appear inside the app.",
        ],
        where: "Home, the x on the In progress card",
      },
      {
        heading: "A page for the coach",
        body: [
          "Open the coach from the chat bubble at the top of Home, labeled Ask the coach, or from Profile, then Coach. You can ask how to use LogChamp even with AI access off. In that case the coach sees only your question, never your training. With AI access on, ask about your training there too. The first answer shows progress while it thinks.",
        ],
        where: "Home, Ask the coach, or Profile, then Coach",
      },
      {
        heading: "Saved coach conversations",
        body: [
          "Coach conversations are saved to your account. Library has a Coach tab. Open one to pick up where you left off. Delete removes one conversation. Delete all conversations clears the list.",
        ],
        where: "Library, then Coach",
      },
      {
        heading: "Move exercises in the builder",
        body: [
          "In the block builder, press and hold an exercise, then drag it to a new spot in the day. While you move it, the day shrinks to one line per exercise so the list is easier to scan.",
        ],
        where: "Library, then Blocks, then edit a block",
      },
      {
        heading: "Edit exercises you created",
        body: [
          "Library, then Exercises, then tap an exercise you added. Edit exercise lets you rename it or change which muscles it works, then Save changes. Past workouts pick up the new name.",
        ],
        where: "Library, then Exercises, then tap an exercise",
      },
      {
        heading: "A clearer block builder",
        body: [
          "Long block names sit on their own line. Per side shows on the card for one-sided lifts. For any other lift, open Reps / Time and turn on Per side (left and right). Before you type in Add exercise, Recent lists lifts you logged lately.",
        ],
        where: "Library, then Blocks, then edit a block",
      },
      {
        heading: "Importing a long history",
        body: [
          "Turning workout history into a block no longer fails when you have more than seven different workouts. LogChamp keeps your seven most-logged and names the ones it skipped. A very large paste gets a clear message that it is too large, and asks you to send less.",
        ],
        where: "Library, then Import",
      },
      {
        heading: "Your own coach key",
        body: [
          "If you use your own Anthropic key for the coach, LogChamp now saves it encrypted on our server, so you only enter it once. You'll see its last four characters, and Remove key takes it away any time.",
        ],
        where: "Profile, then AI access",
      },
      {
        heading: "Easier release notes",
        body: [
          "Each update leads with a short summary. See the details opens the full guide to what changed and where to find it. Profile also has a card for the latest update, with See what's new.",
        ],
        where: "Profile, the latest update card",
      },
      {
        heading: "Smoother on a phone",
        body: [
          "The In progress bar fits on a phone and just says Resume. Logging setup fits on one screen, and switches that are off are easy to see. The coach page scrolls as one, and new answers come into view on their own. Deleting a saved conversation is one tap, with a confirm. The Strength view on Analytics no longer slides sideways, and saving your own key on AI access works on a small screen.",
        ],
        where: "Home, Analytics, the coach page, and Profile, then AI access",
      },
      {
        heading: "Clearer colors and counts",
        body: [
          "On the Crimson palette, good results show in green. On a computer, the In progress bar lines up with the page. Execution shows whole numbers, such as 3 x 8.",
        ],
        where: "Analytics, then Execution, or Profile, then Appearance, then Crimson",
      },
    ],
  },
  {
    id: "2026-10-blocks-and-coach",
    date: "2026-10-07",
    title: "Training blocks, and a coach",
    tagline: "Build a multi-week plan, log it day by day, and ask about your numbers.",
    sections: [
      {
        heading: "Blocks",
        items: [
          "Build a block of weeks and days, with sets, reps, weight, rest, and effort. Start it from Library and log one day at a time.",
          "On a block day the plan shows as grey hints. Tap the set number to log that set as planned.",
          "Starting a different block pauses the one you are on. Resume or Start over from Library. End block finishes the run.",
        ],
      },
      {
        heading: "Coach and library",
        items: [
          "Ask about your numbers on Analytics, or debrief a finished workout. The coach stays on training and has a weekly limit.",
          "Import a spreadsheet, a file, or old-app history, or have the coach draft a block. Library leads with your blocks.",
        ],
      },
    ],
    details: [
      {
        heading: "Build a training block",
        body: [
          "A block is weeks of planned workouts. From Library, tap New block, then add weeks, days, and exercises. Each exercise can set reps, weight, rest, timed sets, and an effort target. Save it to your library when you are ready.",
        ],
        where: "Library, then Blocks, then New block",
      },
      {
        heading: "Run, pause, or end a block",
        body: [
          "Start a block from its Library card. Home shows the running block under Start a workout. Starting a different block pauses the one you are on, and you can pick it up later. A paused block shows Paused. Resume continues where you left off. Start over begins at the first day. End block, under Block options, ends the run.",
        ],
        where: "Library, then Blocks",
      },
      {
        heading: "Log a block day",
        body: [
          "Open the day and log it like any workout. Each planned set is its own row, with the plan shown as grey hints. Tap the set number to log that set as planned. The header shows the block name and which week you are on.",
        ],
        where: "Home, the running block, then the day",
      },
      {
        heading: "Import a block",
        body: [
          "Library, then Import. Paste a spreadsheet, choose a file, bring in an Old app export, or paste a plan written in sentences under Any AI. If the file will not import, Have AI fix this file can try again. You can also turn recent workout history into a block you can edit.",
        ],
        where: "Library, then Import",
      },
      {
        heading: "Draft a block with the coach",
        body: [
          "In the block builder, Draft with the coach writes a block from a description you give it. Review the draft, then save it to your library when it looks right.",
        ],
        where: "Library, then Blocks, then New block, then Draft with the coach",
      },
      {
        heading: "Ask about your numbers",
        body: [
          "On Analytics, Ask about these numbers explains the window you are looking at. On a finished workout, Debrief this workout walks through what you did. The coach stays on training. You get seven questions a week, and the coach says how many are left.",
        ],
        where: "Analytics, Ask about these numbers, or a finished workout, Debrief this workout",
      },
      {
        heading: "Your own color palette",
        body: [
          "Under Appearance, Accent color, you can describe a look in your own words. The whole app takes it on: surfaces, accent, and the scene. This needs AI access on.",
        ],
        where: "Profile, then Appearance",
      },
      {
        heading: "Library leads with your blocks",
        body: [
          "Library opens on your blocks. New block and Import sit at the top. A running block is first, and a paused one shows Paused with Resume. Yours and Community are still there, with Workouts and Exercises beside Blocks.",
        ],
        where: "Library",
      },
      {
        heading: "Add an exercise to your library",
        body: [
          "If a lift is not in the catalog, search for it in the block builder or while logging, then Add to your library. Name it, pick at least one Main muscle, then Add exercise. It shows up under Library, then Exercises.",
        ],
        where: "Block builder search, then Add to your library",
      },
      {
        heading: "Reorder days and weeks",
        body: [
          "In the block builder, press and hold a day or a week, then drag it into a new order.",
        ],
        where: "Library, then Blocks, then edit a block",
      },
      {
        heading: "Log left and right",
        body: [
          "On an exercise card in the builder, Per side marks the lift as one side at a time, so you log left and right.",
        ],
        where: "Block builder, exercise card, Per side",
      },
      {
        heading: "Discard a mistaken workout",
        body: [
          "The x at the top of a live workout throws it away. Use it when you started by mistake. Finished workouts stay in History.",
        ],
        where: "The x at the top of a live workout",
      },
    ],
  },
  {
    id: "2026-08-ai-assistant",
    date: "2026-08-05",
    title: "Ask your AI assistant about your training",
    sections: [
      {
        heading: "AI access",
        items: [
          "You can now connect LogChamp to Claude and ask about your own training - what's moving, what's stalled, how hard you've actually been working. Only your computed summary is shared, never your individual sets, and it stays off until you turn it on. Find it under Profile, then AI access.",
        ],
      },
    ],
  },
  {
    id: "2026-07-exercises-tab",
    date: "2026-07-10",
    title: "Every exercise, in one place",
    tagline: "Look up any lift and see how it's really going.",
    sections: [
      {
        heading: "New Exercises tab",
        items: [
          "Search any exercise you've logged and open its own page.",
          "Working-weight targets for any rep goal - what to load for a heavy triple, a set of eight, and everything between.",
          "Your best sets, week-by-week volume, and how your strength is trending, together in one view.",
        ],
      },
      {
        heading: "Sharper analytics",
        items: [
          "Strength now leads with your progress on each lift's top set, session over session.",
          "Volume by muscle reads at a glance with a new color-graded heatmap.",
          "Your headline numbers highlight what actually moved - your biggest set and your biggest gain.",
        ],
      },
    ],
  },
  {
    id: "2026-07-logging-analytics",
    date: "2026-07-05",
    title: "Analytics, logging, and a new look",
    tagline: "The biggest LogChamp update yet.",
    sections: [
      {
        heading: "Analytics",
        items: [
          "Weekly report on Home - your last 7 days vs the week before, right on login.",
          "Volume by muscle now has Bars, Trend, and Table views with weekly sparklines.",
          "Strength trends show per-session estimated-1RM sparklines for every exercise.",
          "Execution cards lead with the concrete comparison - planned vs what you did - plus a plain-language verdict.",
          "Muscle balance shows a shaded balanced zone so you can see push/pull drift at a glance.",
        ],
      },
      {
        heading: "Logging",
        items: [
          "Unilateral logging - exercises done one side at a time log as Left/Right pairs, and the right side picks up the left side's weight automatically.",
          "Every exercise now shows whether analytics is tracking it - and if it isn't, you can add it to your library with the muscles it works.",
        ],
      },
      {
        heading: "Navigation",
        items: [
          "Bottom tab bar on mobile - Home, Analytics, History, Library, and Profile within thumb reach.",
          "Profile is now a hub: your stats up top, Appearance / Security / Feedback tucked into sub-pages.",
          "Analytics is organized into Muscles, Strength, and Execution views you can deep-link to.",
        ],
      },
      {
        heading: "Look & feel",
        items: [
          "Five palettes - Champ, Iron, Chill, Forest, and Crimson - each with its own scene.",
          "Loading screens that breathe instead of blank screens that stall.",
        ],
      },
    ],
  },
];

export const LATEST_RELEASE = RELEASES[0] ?? null;

/** "2026-07-05" -> "July 5, 2026" (parsed as local time, not UTC). */
export function formatReleaseDate(date) {
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(date ?? "");
  return d.toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
