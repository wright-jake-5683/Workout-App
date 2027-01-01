# Kestrel for iPhone

Kestrel includes three beginner gym days, conditioning and recovery days, simple meals, workout timers, a class library, body check-ins and adjustable goals. The starter plan aims at an athletic build inspired by Cal Kestis, and you can create a different one at any time. Estimated dates refer to measurable goals like completed sessions. Your starting point, recovery and training history affect results.

## Daily food and drink diary

Choose **Nutrition**, then **Log day** or **Plan week**.

- **Log day** is one list: breakfast, lunch, dinner, snacks, drinks and water. Planned dishes wait in place with an empty circle. Tap the circle when you eat one, or **Add** beside a meal for anything else. Logging is available through today.
- **Plan week** shows all seven days. Tap a day to open it, then tap a dish to swap it for that date or every week.

**Quick log** is in the header on every page and also has one-tap water.

- Search for an item in Recent, the selected day's plan or Quick picks. Use **+ Food** or **+ Drink** to enter a label. Calories are required, including zero. Blank macros count as zero.
- Set the amount you consumed and the serving size printed on the label in the same unit. For example, for a 375 ml drink with a 250 ml serving size, enter 375 for amount and 250 for serving size. The diary multiplies each label value by 1.5.
- Tap a planned dish to log a partial serving or tap its circle for the planned amount. The meal plan stays separate. An extra serving logged as another item counts again.
- Tap a diary entry to correct or remove it. The Water buttons add plain water. Set an optional water goal under **Targets**. Total beverage volume includes water and other drinks.
- The seven-day food chart is on **Progress** and ends today. Its averages include partial days and exclude missing days and days with only water. Daily totals round after summing all portions.

Quick picks use rounded estimates from the [FDA fruit nutrition poster](https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/raw-fruits-poster-text-version-accessible-version) and [Health Canada food tables](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/nutrient-value-some-common-foods-2008.html). Use packaging for specific brands. Your diary, portions and water goal are included in journal exports.

## Create a workout plan

Tap **New plan** under **Training goals** on Today, or **New workout plan** on Workouts or in Settings. There are four ways to start:

- **Choose your Character** builds a week around a character's physique. Type a name, then adjust the build, up to three areas to emphasize, training days, equipment and experience. About 75 characters are recognised, including nicknames and small typos. For anyone else, pick the closest build and Kestrel still makes the plan. This runs on your device, so it works offline and nothing you type is sent anywhere.
- **Workout Goal** has five goals, each with a version for a slim, medium or larger body type. The larger versions leave out running and jumping.
- **Workout Type** has nine styles: strength training, powerlifting, bodybuilding, calisthenics, plyometrics, HIIT, endurance, mobility and functional fitness.
- **Custom Workout** is a blank week. Name it, describe it, and fill each day from scratch or from a ready-made workout. An unfinished plan is kept until you close the app.

Every plan is shown for review first, and **Edit before starting** opens it in the custom builder. Starting a plan replaces the weekly workouts, and its name, description and phases replace the previous ones in **Training goals**. By default it also starts a new 12-week session goal from today. Your history, meals, classes and any date with its own saved workout stay as they are. **Switch back** on the New workout plan screen returns the last plan and its goal.

To add a character, list it in `src/characters.js`. Exercises are in `src/moves.js`, and the goals, types and plan generator are in `src/plans.js`. Exercises added for these plans have written form cues but no animated demo yet.

## Guided sets and home screen

**Today** has four cards: the droid and week picker, calories in vs. out, the weekly schedule, and training goals with a description of your current plan. Tap a day in the schedule to open its workout. An unfinished workout shows **Resume**.

**Calories out** is an estimate. Resting burn uses your latest weight at about 22 kcal per kg, or the Mifflin-St Jeor formula once you add height, age and sex under **Improve estimate**. Both add 20% for light movement. Training adds an average for each workout type, scaled to the sets or minutes you log. Without a weight it assumes 75 kg and says it is rough.

In the Xcode app, tap **Use Apple Health** on the card to read active and resting energy from your iPhone and Apple Watch. If logged training is higher than Health's active energy, the logged estimate is used, and the two are never added together. Days without Health data use the estimate above. Kestrel only reads from Health, and the readings stay out of the journal and its exports. The Home Screen app can't access Health.

On **Workouts**, tap the ring beside an exercise after each set. It fills one segment at a time and starts the session for you. Tap an exercise for its cues, demo, **Undo last set**, and **Weight and reps**. After the last set, tap **Finish workout**. **Start workout** opens guided sets instead, one at a time. Both record the same workout.

Every training day opens with a **Warm-up**: a few easy minutes and two or three moves for the muscles that day uses. Lifts that need them also list **warm-up sets** under their name. Heavy barbell lifts get two or three, most other lifts one, and light or core work none. Lifts later in the day need fewer. They show a share of your working weight, or the weight itself once you have entered a load today or in an earlier session. Tap one when it's done. Warm-ups are saved with the workout but don't count as sets or earn bolts. To change how many an exercise gets, use **Edit → Warm-up sets**. The rules are in `src/warmup.js`.

The **rest timer** starts whenever you tick a set and stays above the navigation on every page. Add or take off 15 seconds, or skip it. It makes a sound when time is up, and the bell turns that off. To time a rest yourself, open an exercise and tap **Start rest**.

In the Xcode app, you also get a **Rest over** notification if the phone is locked or you're in another app. iOS asks for permission the first time you rest. If you said no, turn it on under **iPhone Settings → Notifications → Kestrel**. It follows silent mode and Focus, and with the bell off it arrives without a sound. The Home Screen app can't do this. It keeps the screen on during a rest where the browser allows it, and if you lock the phone the countdown stays correct but there is no sound.

In guided sets, use the plus and minus buttons or tap a number to type it. The animation is a form guide. It does not count your movements. Tap **All sets & workout notes** to skip ahead, correct entries, write notes, or finish early.

The droid on Today, Workouts and the Hangar is drawn live in code (`src/droid/`), so it isn't a loop. Each time a page opens it arrives a different way, then breathes, looks around, wanders and performs. Every chassis has 50 moves of its own on top of the ones they all share, so Lynx stalks and kneads while Titan stomps. A move doesn't come back until most of the others have played, even after you close the app, and no two performances are quite alike. Workouts leans on exercises. It watches your pointer and reacts when you tap it. If Reduce Motion is on, it holds a still pose.

Each chassis keeps its moves in `src/droid/clips/`. A move is a list of keyframes for each part of the body, and `src/droid/flow.js` runs springs through them so nothing starts or stops dead. `npm test` plays every move and fails if one snaps, puts a hand through the floor, or looks too much like another.

To use your own cover on Today instead, go to **Settings → Home screen video** and choose a short playable video up to 24 MB. A landscape MP4 works well. It loops silently, with a pause button. If Reduce Motion is on, tap play. The video is stored separately in local web storage. It stays out of exported journals and does not sync with your account. Keep your own copy. **Remove cover video** brings the droid back.

## The Hangar

Logging earns **bolts** and **crates**, which you use to customize the droid on Today and Workouts.

- Sets, finished workouts, classes, meals, water and check-ins earn bolts. Water stops paying at your goal and meals pay the same whatever the calories. Unticking an entry takes its bolts back.
- A finished workout or class earns a crate. So does three meals plus your water goal, and logging on five days in a week. Crates hold paint, optics, set-completion sparks or extra bolts. Week and Sector crates have a 12% chance of an accessory, ability or friend instead. There are no duplicates and nothing costs money. **How crates work** lists the odds.
- Every chassis has its own collection. Whatever you buy or find goes to the chassis in use, and it keeps what it's wearing. A new chassis starts with the basics. Switch back and everything is where you left it. Bolts to spend are shared.
- Bolts earned with a chassis move it through its own sectors. Each new sector unlocks a scene and a crate with a guaranteed item. A crate's item goes to the chassis in use when you open it.
- The collection has eight categories: Paint, Optics, Sparks, Scenes, Accessories, Abilities, Friends and Chassis. Paint, optics and sparks cost 180 to 1,800 bolts, accessories, abilities and friends 2,000 to 6,000, and chassis 8,000 to 18,000. A chassis also needs 5,250 to 17,250 bolts earned in total, across every chassis, and is never in a crate. Counting the starter pieces there are 60 paints, 45 optics, 39 sparks, 42 scenes and 8 chassis. Not counting **None**, there are 39 accessories, 27 abilities and 24 friends.
- Tap anything you don't have to preview it on your droid. You can look at everything, but **Buy** only works once you have enough bolts, and scenes unlock by sector.
- To add an item, list it in `src/items.js`. Accessories, abilities, friends and chassis are drawn in the file of the same name in `src/droid/`, spark shapes in `src/sparks.js` and scenes in `src/scene.jsx`. Prices are in `src/game.js`.
- The day count forgives one missed day a week, and rest days count if you log anything.

Saves from before each chassis had its own collection load as usual, and those items stay with the Scout. Existing journals join on first launch with a Welcome crate. Earlier days are not counted. Game progress is included in journal exports.

## Friends

Friends lets people on Kestrel see each other's droids and profiles and send each other messages. It's connected to the Supabase project in `src/backend.js`, and hidden if that file's values are empty. See `docs/supabase-plan.md` for the setup. To try it on this computer first, run `npm run friends:demo` and follow what it prints.

- **Joining** takes an invite code from someone already on Kestrel and an email address, which gets a code to type in. There's no password. Whoever invited you becomes your first friend.
- **Add friend** sends a request to a username, or creates an invite for someone new. Each invite works once, for 7 days, and can be cancelled under **Account**.
- The arrow button beside Settings signs you in or out.
- **Settings → Account** changes your name or username, or deletes the account. Tapping your name on the Friends page opens it too.
- Tap a friend to see their droid, live and dressed as they have it, with their sector, day streak, workouts and bolts earned. These update when they open Kestrel, so a streak that hasn't been updated for a few days is left out.
- Tap the speech bubble to send a message. New ones arrive within a few seconds in an open chat and within about a minute elsewhere. There are no notifications while Kestrel is closed.
- **Remove friend** and **Block** delete the conversation for both of you. Someone you block isn't told, and can't find you.
- Friends see your name, username, droid, sector, day streak, bolts earned and number of workouts. Food, water, weight, measurements, notes and workout details never leave the device. Battles also send how much effort you plan and complete each day, as a single number.
- Signing out or deleting your account leaves your journal alone. The account doesn't back up or sync your journal.

Messages aren't end-to-end encrypted: whoever runs the Supabase project can read them in its database.

## Battle

Battle is a contest between two people over 3 days, a week or a month: whoever earns the most from completed sets wins 300, 800 or 4,000 bolts. It uses the Friends account, and like Friends it needs the Supabase project.

- **New battle** challenges a friend, or finds a random opponent who wants the same length. Random opponents see your name and droid, not your username.
- It starts the day after both sides are in, so each gets the same number of full days. You can have three going at once.
- **Only completed sets score.** Crates, prizes, meals, water, classes, check-ins and the bonuses for finishing an exercise or a workout don't.
- **Sets are weighted by time**, rest included, so a 30-minute walk and a gym session are comparable. The weight lifted isn't used.
- **People are weighted by how much they train.** Each side's sets are multiplied by between 0.4 and 3, based on the effort their own plan holds on those dates, or their last four weeks if that's more. Finishing your plan is worth about the same whatever the plan is. The number is fixed when the battle is agreed. Extra sets count, up to 200 a day.
- After the last day, open Kestrel once to send your final sets. The battle ends when both have, or 12 hours after the day has ended everywhere. A draw splits the prize. Giving up or blocking someone hands them the win at the end, if they've completed a set.
- Collect a prize from **Results**. It can be spent like any bolts but doesn't move your droid's sector.

Scores depend on people logging honestly. The daily limit caps what a false entry can do, but the server can't check that a set really happened.

Effort lives in `src/battle.js`, the screens in `src/battles.jsx`, and the handicap, scores, results and prizes in `supabase/migrations/20270101000000_battles.sql`. Prizes are listed in both places, and `npm test` checks that they match.

## Exercise demos

Finn, Mira, Jules, Tess, Ren and Nia take turns demonstrating the exercises. The selected date and exercise determine which athlete you see across the plan, thumbnails, guided sets and demos. Each exercise gets a different athlete the next day. Tap **Switch athlete** in an open demo to cycle through the cast without changing playback or camera position. This choice lasts until you close the demo.

Open **Workouts → Additional Help → Exercise demos** to search 26 short, rotatable vector animations. Tap **Demo** alongside any built-in movement in a workout plan, during a set or in a completed session. The workout timer keeps running. The demos share the app’s offline files and play locally.

- Drag sideways to rotate or use **Angle** for a preset. Tap **1×** for half speed. Use the slider or tap a numbered instruction to pause at that step. Tap play to continue. The player starts paused when Reduce Motion is enabled.
- In **Edit workout**, expand a movement and choose **Exercise demo**. Leave it on **Match by name**, assign a demo to a custom name, or choose **No demo**.
- In any starter class, tap **View sample movements**. Each preview is an example. Follow the instructor for the actual class. The animated plank illustrates getting into and out of the hold. Use your workout timer for the programmed hold length.
- These are simplified form guides. Practice with a light load and ask a trainer about unfamiliar equipment. Stop if something hurts.

### If you already use Kestrel

Export your journal in Settings before updating. Open the existing Home Screen icon online, allow the new version to download, then fully close all open copies including Safari tabs and reopen that same icon. Look for **Hangar** in the navigation and check for **Offline ready** in Settings. A personal cover stays in place until you remove it. Keep your existing icon and app data.

For an Xcode install, keep your current bundle identifier and team, and run the updated project over the existing app. For a Linux-hosted install, use the new package at the same address and port, then follow the Home Screen steps above. The private web app, Home Screen app and Xcode app have separate journals.

## Start on your iPhone

Use this route for offline training without a Mac. You can skip the ZIP entirely if you only want the Home Screen app.

1. In Safari, open [Kestrel Offline](https://kestrel-training-hq.wildcouch66.chatgpt.site/device/app.html) with internet access. Sign in if prompted. If you arrive at the synced dashboard, use **Settings → Open Kestrel Offline**.
2. Tap **Share → Add to Home Screen**. Enable **Open as Web App** if shown, then tap **Add**. Use the name **Kestrel Offline** if you also keep the synced app on your phone.
3. Launch the new icon while still online. Wait for **Offline ready**. Confirm it in Settings if you dismissed the banner. Always log from this icon. A separate Safari tab can have a different journal.
4. To check the installation, close the app, turn on Airplane Mode with Wi-Fi off, then reopen the icon. Enter a workout or class, wait for **All changes saved** in Settings, close it and reopen it. Check **Progress** for the entry. Reconnect afterward.
5. If the status says **Offline setup incomplete**, keep the journal backed up, reconnect, sign in if needed and tap **Retry**. Do not depend on the cache until you have seen **Offline ready** and tested a relaunch.

## Move your current progress

In [synced Kestrel](https://kestrel-training-hq.wildcouch66.chatgpt.site), select **Settings → Export journal as JSON**. Choose **Save to Files** or look in Downloads. Then launch your chosen offline app, open **Settings → Import journal**, select the JSON file, review the entry count and tap **Import now**. Import replaces the destination journal in full. Export first if you want to keep its previous entries. The source journal stays intact.

The Home Screen edition stores a local browser database on your phone. The Xcode edition stores an app-private file. Each keeps its own history, with no automatic sync between editions. Choose one for daily use. Keep occasional JSON backups somewhere private, particularly before clearing data, reinstalling, switching devices or updating a development build. Anyone with access to a backup can read its contents. iOS may remove website data under storage pressure.

## Plan a class

Choose a day on **Workouts**, then tap **Browse** under **Group classes**, or use **Quick log → Add or log a class**. Select a class and choose **Add to day** or **Replace workout**. The day total updates immediately. You can use just the selected date or repeat on that weekday. On a rest day, adding a class makes it the day's activity. There are no fixed times, instructors, locations or booking links.

| Class | Planned length | Training focus |
| --- | ---: | --- |
| The Ride | 45 min | Stationary cycling with climbs and sprints |
| GladiatorHIIT (HIITZone) | 45 min | Strength and endurance through pushing, pulling, lifting and driving |
| Yoga Body Sculpt | 60 min | Strength-focused vinyasa for glutes, thighs and core |

Tap **Log** to enter actual minutes and notes. You can also log attendance during setup for today or a past date. Logged classes appear in Progress. The original session remains available if you remove its substitute. For a logged class, undo attendance before changing its plan. An existing workout log always stays in place.

Every class counts for **All workouts**. Only GladiatorHIIT counts toward **Strength sessions only** by default. Change **Count toward strength goals** for any class if needed. Use **Custom class** to save another option.

## Install the iOS project from a Mac

The ZIP contains a hybrid iPhone app with a native SwiftUI container. The workout screens, fonts, food photos and offline logic are bundled in the app. A local WKWebView presents the screens. Swift handles journal storage and export. It never needs the hosted site to start. Optional guide links open outside the app.

1. Use a Mac with Xcode 16 or newer that supports your iPhone's installed iOS version. The deployment target is iOS 16.4. Unzip the folder and open **Kestrel.xcodeproj**. Keep the **Kestrel** folder beside the project.
2. In Xcode settings, add your Apple Account. Select the blue **Kestrel** project, the **Kestrel** app target and **Signing & Capabilities**. Leave automatic signing enabled and select your team. If needed, choose a unique bundle identifier. Keep that identifier for future updates.
3. Connect and unlock the phone. Follow any pairing, trust and Developer Mode prompts. Choose the phone as the run destination and press **Command-R**. Wait until Kestrel opens. Under **Settings**, look for **On this iPhone**.
4. You can then disconnect and use the app offline. A free Personal Team provisioning profile expires after seven days. Rebuild and reinstall with the same team and identifier when it expires. Back up regularly and avoid deleting the previous copy first.

This is an unsigned source project. It has no external package downloads. Xcode compilation, signing and physical-device testing remain unverified. The project uses the **Web** folder as a folder reference so relative paths stay intact. The native journal is stored under Application Support in Kestrel/journal.json and uses iOS file protection. Normal system device backup settings can still apply.

The app uses the HealthKit capability, which Apple also allows for free accounts. It is already set in **Kestrel.entitlements**. If signing reports a problem with it, open **Signing & Capabilities** and confirm HealthKit is listed for your team.

## Optional Linux or self-hosted setup

The hosted Home Screen route above works without a Linux server. The same offline files are included for independent use. To run the local version from the extracted folder on Linux using Python 3.9 or newer, run the following command.

```sh
python3 serve.py
```

On the same machine, open [the local app](http://127.0.0.1:8765/app.html). The loopback address always refers to the device running the browser. A server on Linux at this address is accessible to the Linux browser only.

For your own iPhone installation from Linux, serve the contents of **Kestrel/Web** over an HTTPS origin you control and trust on your iPhone. Open **app.html** on the phone and follow the Home Screen steps above. If you already have a trusted certificate, the included server also accepts **--bind**, **--cert**, **--key** and **--port**. Use a private network and connect by the hostname covered by the certificate. Keep private keys and journal backups outside the Web folder. A plain HTTP LAN address does not provide the secure context needed for offline installation.

If you already run a local Python server on the iPhone itself, you can also serve **Kestrel/Web** on its loopback address and open **app.html** in Safari on that same phone. Keep the server running through installation. Use the same origin and port each time. Verify offline readiness and a cold launch before relying on this route.

## Change the app

The screens are built from **src**. Edit there, not in **Kestrel/Web/device.js** or **device.css**, which the build overwrites. The original source was not in the project, so **src** was recovered from the bundled file. Some variable names are still short. You need Node.js 20 or newer.

```sh
npm install
npm run build
npm test
```

The build also updates the offline file list and version so installed copies pick up the change. Restart **serve.py** after adding files. The tests cover the game rules, the workout plans, warm-ups and rest, the calorie estimate, the journal format, clipping in every exercise demo, and the Friends and Battle database rules, which run in a real Postgres inside Node.

The Friends screens are in `src/friends.jsx`, sign-in and requests in `src/social.js`, and what friends can see in `src/card.js`. The rules about who may do what are in `supabase/migrations`.

## Reference

- [Apple's Home Screen app instructions](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27)
- [Apple developer accounts and free provisioning](https://developer.apple.com/help/account/basics/about-your-developer-account/)
- [WebKit storage and eviction](https://webkit.org/blog/14403/updates-to-storage-policy/)
- [Service worker registration requirements](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register)

Third-party notices are in **Kestrel/Web/Notices.txt**. Font licenses are in **Kestrel/Web/fonts**.
