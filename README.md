# Gym log

A phone app for logging gym sessions. Plain HTML, CSS and JavaScript: no build step. GitHub Pages publishes whatever is on `main`.

| File | What it does |
|---|---|
| `index.html` | The page itself: the empty boxes the code fills in |
| `css/base.css` | The basics every screen shares: colours, fonts, header, footer, buttons and pop-ups |
| `css/session.css` | Home cards and the workout screen |
| `css/progress-calendar.css` | The Progression and Calendar screens |
| `css/plan-settings.css` | The Plan and Settings screens |
| `css/finish.css` | The design rules (text sizes, corners, flat colour) and the floating footer. Loaded last so it sits on top of the rest |
| `js/exercises.js` | The exercise library and your original plan |
| `js/sideways.js` | Keeps the app upright when the phone is turned sideways |
| `js/state.js` | Small helper functions, plus everything loaded from the phone when the app opens |
| `js/motion.js` | How screens, cards and lists slide when they change |
| `js/training.js` | The training rules: progress, session length, monthly swaps, max tests and setting up a session |
| `js/controls.js` | Shared controls: the sliding tabs, the pull-up sheet and the exercise picker |
| `js/session-cards.js` | Draws one exercise: barbell plates, dumbbell rack and set rows |
| `js/home.js` | The header, the Home screen cards and their charts |
| `js/session.js` | Lays out the workout screen: list view, one-exercise view and the rest bar |
| `js/photos.js` | Session photos |
| `js/finish.js` | Finishing and saving a session |
| `js/session-actions.js` | What happens when you tap or swipe during a session |
| `js/progress.js` | The Progression screen |
| `js/calendar.js` | The Calendar screen |
| `js/plan.js` | The Plan screen |
| `js/backup.js` | The Settings screen: backup, restore and the copy kept on GitHub |
| `js/navigation.js` | Moving between screens: footer, swipes and the stretch when you drag |
| `js/start.js` | Runs last: connects the screen to the code above and opens the app |
| `sw.js` | Saves the app on the phone so it works with no signal |
| `grain.png` | The fine speckle on the weight plates, dumbbells and kettlebells |
| `icon-*.png`, `manifest.json` | Home Screen icon and app name |

## Making a change

1. Edit the file.
2. Raise the number in `const C='gym-log-v…'` at the top of `sw.js`. Without this, phones keep the old version.
3. If you added a file, list it in `FILES` in `sw.js`. A new script also needs a `<script>` line in `index.html`, in the right order.
