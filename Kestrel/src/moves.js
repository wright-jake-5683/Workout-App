// Exercises beyond the starter week, and what the plan builder needs to know about every exercise.

// "3x8-12@90" is 3 sets of 8 to 12 reps with 90 seconds of rest. "2x20-40s@60" is seconds and "1x20m" is minutes.
function parseDose(dose) {
  const [, sets, min, max = min, unit = "", rest = 0] = dose.match(/^(\d+)x(\d+)(?:-(\d+))?([sm])?(?:@(\d+))?$/);
  return { sets: +sets, min: +min, max: +max, unit: { s: "sec", m: "min" }[unit] ?? "reps", rest: +rest };
}

// gear: 0 bodyweight and a pull-up bar, 1 dumbbells and a bench, 2 a full gym.
// level: 1 beginner, 2 intermediate, 3 advanced. impact: running or jumping.
const INFO = {},
  about = (name, area, gear, level, impact = false) => (INFO[name] = { area, gear, level, impact }),
  move = (name, area, gear, level, dose, cue, impact) => {
    about(name, area, gear, level, impact);
    return { name, ...parseDose(dose), cue };
  };

// The starter week's own exercises. They are written out in model.js.
about("Leg press", "squat", 2, 1);
about("Machine chest press", "chest", 2, 1);
about("Seated cable row", "row", 2, 1);
about("Lat pulldown", "lat", 2, 1);
about("Seated leg curl", "glutes", 2, 1);
about("Machine shoulder press", "shoulders", 2, 1);
about("Dumbbell lateral raise", "delts", 1, 1);
about("Dead bug", "core", 0, 1);
about("Incline treadmill walk", "steady", 2, 1);
about("Hip mobility", "drill", 0, 1);
about("Upper back rotations", "drill", 0, 1);
about("Goblet squat", "squat", 1, 1);
about("Incline dumbbell press", "chest", 1, 1);
about("Glute bridge", "glutes", 0, 1);
about("Pallof press", "core", 2, 1);
about("Stationary bike", "steady", 2, 1);
about("Dumbbell Romanian deadlift", "hinge", 1, 1);
about("Farmer\u2019s carry", "carry", 1, 1);
about("Front plank", "core", 0, 1);
about("Brisk walk", "steady", 0, 1);
about("Assisted pull-up", "lat", 2, 1);
about("Cable biceps curl", "biceps", 2, 1);
about("Rope triceps pressdown", "triceps", 2, 1);
about("Incline push-up", "chest", 0, 1);
about("Bird dog", "core", 0, 1);

const MORE_EXERCISES = [
  // Legs
  move("Back squat", "squat", 2, 2, "3x5-8@150", "Set the safety bars first. Rest the bar on your upper back, brace, then sit down between your hips. Keep your whole foot planted and stand up with your chest and hips rising together."),
  move("Front squat", "squat", 2, 3, "3x5-8@150", "Rest the bar on the front of your shoulders with elbows high. Brace, sit straight down and keep your chest tall as you stand."),
  move("Bodyweight squat", "squat", 0, 1, "3x12-20@60", "Stand about shoulder-width apart. Sit back and down as far as is comfortable, keep your heels down, then stand tall."),
  move("Split squat", "squat", 0, 1, "3x8-12@60", "Take a long step and stay there. Lower your back knee toward the floor, then push up through your front foot. Hold a wall if you need to. Count reps per side."),
  move("Bulgarian split squat", "squat", 1, 2, "3x8-12@90", "Rest your back foot on a bench. Lower straight down over your front foot and drive back up. Start without weights. Count reps per side."),
  move("Walking lunge", "squat", 1, 1, "3x8-12@75", "Step forward, lower your back knee toward the floor, then push through your front foot into the next step. Count reps per side."),
  move("Pistol squat to a bench", "squat", 0, 3, "3x4-8@90", "Stand on one leg in front of a bench. Lower slowly until you sit, then stand on the same leg. Use a higher surface if you drop the last few inches. Count reps per side."),
  move("Standing calf raise", "calves", 0, 1, "3x12-20@45", "Stand on the edge of a step and hold something steady. Rise onto your toes, pause, then lower your heels below the step."),
  move("Deadlift", "hinge", 2, 2, "3x4-6@180", "Stand with the bar over mid-foot. Hinge down, brace and pull the slack out of the bar. Push the floor away and keep the bar against your legs. Set it down with control. Ask a coach to check your setup."),
  move("Barbell Romanian deadlift", "hinge", 2, 2, "3x6-10@120", "Start standing with the bar at your thighs. Soften your knees and send your hips back until your hamstrings stretch. Keep your back flat, then drive your hips forward."),
  move("Single-leg Romanian deadlift", "hinge", 1, 2, "3x8-10@75", "Balance on one leg with a slight knee bend. Hinge forward as your other leg reaches back, keeping your hips level. Count reps per side."),
  move("Bodyweight good morning", "hinge", 0, 1, "3x12-15@45", "Put your hands behind your head. With soft knees and a flat back, push your hips back until your hamstrings stretch, then stand tall."),
  move("Single-leg hip hinge", "hinge", 0, 2, "3x8-12@60", "Stand on one leg. Hinge forward and reach your other leg back until your body forms a long line. Return slowly. Count reps per side."),
  move("Nordic curl negative", "hinge", 0, 3, "3x3-6@120", "Kneel on a pad with your ankles held down. Keep a straight line from knees to head and lower as slowly as you can. Catch yourself with your hands and push back up."),
  move("Barbell hip thrust", "glutes", 2, 2, "3x8-12@90", "Rest your upper back on a bench with a padded bar over your hips. Drive through your heels until your hips are level, then lower with control."),
  move("Single-leg glute bridge", "glutes", 0, 2, "3x8-12@60", "Lie on your back with one foot planted and the other leg lifted. Raise your hips without letting them tip. Count reps per side."),
  // Chest, shoulders and arms
  move("Bench press", "chest", 2, 2, "3x5-8@150", "Use a spotter or safety bars. Plant your feet, pull your shoulder blades together, lower the bar to your lower chest and press up."),
  move("Paused bench press", "chest", 2, 3, "3x3-5@150", "Bench as usual but hold the bar still on your chest for one second before pressing. Use a spotter or safety bars."),
  move("Dumbbell bench press", "chest", 1, 1, "3x8-12@90", "Lie on a flat bench with the weights beside your chest. Press up with straight wrists, then lower until you feel a comfortable stretch."),
  move("Push-up", "chest", 0, 2, "3x8-15@75", "Hold a straight line from head to heels. Lower your chest between your hands with elbows angled back, then push the floor away."),
  move("Decline push-up", "chest", 0, 3, "3x8-15@75", "Put your feet on a stable raised surface. Keep your hips in line and lower your chest toward the floor."),
  move("Parallel bar dip", "chest", 2, 2, "3x5-10@120", "Start with straight arms on parallel bars. Lean slightly forward and lower until your upper arms are about level. Press back up. Use assistance if your shoulders pinch."),
  move("Overhead press", "shoulders", 2, 2, "3x5-8@120", "Start with the bar at your collarbones. Squeeze your glutes, press straight up and move your head through once the bar passes. Lower with control."),
  move("Dumbbell shoulder press", "shoulders", 1, 1, "3x8-12@90", "Sit or stand tall with the weights at shoulder height. Press up without arching your back, then lower slowly."),
  move("Plank shoulder tap", "shoulders", 0, 1, "3x8-12@60", "Hold a high plank with feet wide. Lift one hand to the opposite shoulder without letting your hips sway. Use your knees for an easier version. Count reps per side."),
  move("Pike push-up", "shoulders", 0, 2, "3x5-10@90", "From a high plank, walk your feet in and lift your hips. Lower the top of your head toward the floor in front of your hands, then press back."),
  move("Wall handstand hold", "shoulders", 0, 3, "3x20-40s@90", "Face the wall and walk your feet up it. Push tall through your shoulders and keep your ribs in. Walk back down before you tire."),
  move("Dumbbell rear delt raise", "delts", 1, 1, "3x12-15@60", "Hinge forward with a flat back and light weights. Open your arms out to the sides without swinging, then lower slowly."),
  move("Face pull", "delts", 2, 1, "3x12-15@60", "Set a rope at face height. Pull toward your eyes with elbows high and hands apart. Return slowly."),
  move("Prone Y raise", "delts", 0, 1, "3x10-15@45", "Lie face down with arms in a Y and thumbs up. Lift your arms a few inches, pause, then lower."),
  move("Dumbbell curl", "biceps", 1, 1, "3x10-15@60", "Keep your elbows by your ribs. Curl without swinging and lower for a slow count of three."),
  move("Hammer curl", "biceps", 1, 1, "3x10-12@60", "Hold the weights with palms facing in. Curl toward your shoulders and lower under control."),
  move("Overhead dumbbell extension", "triceps", 1, 1, "3x10-15@60", "Hold one dumbbell overhead with both hands. Bend your elbows to lower it behind your head, then straighten your arms."),
  move("Close-hand incline push-up", "triceps", 0, 1, "3x8-12@60", "Place your hands close together on a stable raised surface. Keep your elbows near your ribs as you lower and press."),
  // Back and grip
  move("One-arm dumbbell row", "row", 1, 1, "3x8-12@75", "Support one hand on a bench with a flat back. Pull the weight toward your hip, pause, then lower it fully. Count reps per side."),
  move("Barbell row", "row", 2, 2, "3x6-10@120", "Hinge forward with a flat back. Pull the bar to your lower ribs without jerking, then lower it with control."),
  move("Inverted row", "row", 0, 1, "3x6-12@75", "Hang under a secure bar set at waist height with your body straight. Pull your chest to the bar. Bend your knees to make it easier."),
  move("Foot-assisted pull-up", "lat", 0, 1, "3x5-8@90", "Hold a bar with your feet on a sturdy chair. Use as little help from your legs as you can, then lower for a slow count of three."),
  move("Pull-up", "lat", 0, 2, "3x4-8@120", "Hang with palms facing away. Pull your elbows to your ribs until your chin clears the bar. Lower all the way without swinging."),
  move("Chin-up", "lat", 0, 2, "3x4-8@120", "Hang with palms facing you. Pull your chest toward the bar and lower slowly to straight arms."),
  move("Weighted pull-up", "lat", 2, 3, "3x3-6@150", "Add a small load with a belt or a dumbbell between your feet. Pull until your chin clears the bar and lower with control."),
  move("Dumbbell pullover", "lat", 1, 1, "3x10-12@75", "Lie on a bench holding one dumbbell above your chest. Lower it behind your head with soft elbows until you feel your sides stretch, then bring it back."),
  move("Dead hang", "carry", 0, 1, "3x15-40s@60", "Hang from a bar with your shoulders gently pulled down. Breathe normally and step down before your grip slips."),
  move("Suitcase carry", "carry", 1, 1, "3x20-40s@60", "Carry one weight at your side and walk without leaning. Swap hands halfway through."),
  // Core
  move("Side plank", "core", 0, 1, "2x15-40s@45", "Rest on one forearm with your body in a straight line. Keep your hips high. Bend your knees for an easier version. Time each side."),
  move("Hollow hold", "core", 0, 2, "3x15-30s@60", "Lie on your back and press your lower back into the floor. Lift your shoulders and legs. Bend your knees if your back arches."),
  move("Hanging knee raise", "core", 0, 2, "3x8-12@75", "Hang from a bar and bring your knees toward your chest without swinging. Lower slowly."),
  move("L-sit hold", "core", 0, 3, "4x10-20s@75", "Support yourself on parallel bars or blocks with straight arms. Lift your legs in front of you. Tuck your knees to make it easier."),
  // Power
  move("Kettlebell swing", "power", 1, 2, "4x10-15@75", "Hinge and hike the bell back between your legs, then snap your hips forward so it floats to chest height. Your arms only guide it. A dumbbell held by one end also works."),
  move("Medicine ball slam", "power", 2, 1, "4x6-10@75", "Reach the ball overhead, then throw it down hard just in front of your feet. Bend your knees to pick it up."),
  move("Medicine ball chest pass", "power", 2, 1, "4x6-8@75", "Stand facing a solid wall. Push the ball from your chest as fast as you can and catch it on the way back."),
  move("Pogo hop", "power", 0, 1, "3x15-20@60", "Bounce on the balls of your feet with nearly straight knees. Keep the hops small, quiet and quick.", true),
  move("Squat jump", "power", 0, 1, "3x5-6@90", "Dip into a shallow squat and jump straight up. Land softly with bent knees and reset before each rep.", true),
  move("Skater hop", "power", 0, 1, "3x6-8@75", "Push sideways from one foot and land softly on the other. Hold each landing for a moment. Count reps per side.", true),
  move("Box jump", "power", 0, 2, "4x3-5@120", "Pick a sturdy box you can land on without tucking hard. Jump, land quietly with bent knees, stand up, then step down.", true),
  move("Broad jump", "power", 0, 2, "4x3-5@120", "Swing your arms and jump forward. Land with knees bent and hold the landing for two seconds before the next one.", true),
  move("Split squat jump", "power", 0, 3, "3x4-6@90", "Start in a split squat. Jump and land softly in the same stance. Stop when your landings get loud. Count reps per side.", true),
  move("Plyometric push-up", "power", 0, 3, "3x4-6@90", "Push up hard enough for your hands to leave the floor. Land with soft elbows. Raise your hands on a bench to make it easier."),
  // Conditioning
  move("Walk-run intervals", "interval", 0, 1, "1x20m", "Warm up with 5 minutes of walking. Then alternate 1 minute of easy running with 2 minutes of walking. Finish with a slow walk.", true),
  move("Bike intervals", "interval", 2, 1, "1x20m", "Pedal easily for 5 minutes. Alternate 30 seconds hard with 90 seconds easy, then cool down for the last few minutes."),
  move("Rowing intervals", "interval", 2, 1, "1x20m", "Row easily for 5 minutes. Alternate 1 minute strong with 2 minutes easy. Push with your legs before you pull."),
  move("Hill walk intervals", "interval", 0, 1, "1x20m", "Walk up a hill or stairs at a strong pace for 1 minute, then take 2 minutes to walk back down. Repeat."),
  move("Jump rope", "circuit", 0, 1, "4x30-45s@45", "Turn the rope from your wrists and keep your jumps low. No rope is fine. Copy the motion without one.", true),
  move("Mountain climber", "circuit", 0, 1, "4x20-40s@40", "Hold a high plank and drive your knees toward your chest one at a time. Keep your hips level."),
  move("Shadow boxing", "circuit", 0, 1, "4x40-60s@40", "Keep your hands up and stay light on your feet. Throw quick, relaxed punches and turn your hips."),
  move("Step-up", "circuit", 0, 1, "4x30-45s@40", "Step onto a stable platform with your whole foot, stand tall and step down with control. Switch legs halfway."),
  move("Burpee", "circuit", 0, 2, "4x20-30s@45", "Place your hands down, step or jump back to a plank, return and stand up with a small hop. Stay smooth.", true),
  move("Easy run", "steady", 0, 2, "1x25m", "Run slowly enough to speak in full sentences. Take walking breaks whenever you need them.", true),
  move("Long run", "long", 0, 2, "1x45m", "Keep a very easy pace for the whole distance. Add no more than about 5 minutes a week.", true),
  move("Rowing machine", "steady", 2, 1, "1x20m", "Push with your legs, lean back slightly, then pull the handle to your ribs. Return in the reverse order at an easy pace."),
  // Mobility
  move("Cat-cow", "drill", 0, 1, "2x8-10@15", "On hands and knees, slowly round your back, then let it sink. Move with your breath."),
  move("World\u2019s greatest stretch", "drill", 0, 1, "2x4-6@20", "Step into a long lunge with both hands inside your front foot. Turn your chest and reach one arm to the ceiling. Count reps per side."),
  move("90/90 hip switch", "drill", 0, 1, "2x6-8@20", "Sit with both knees bent at right angles. Keep your heels down and rotate your knees to the other side. Lean on your hands if needed."),
  move("Ankle rocks", "drill", 0, 1, "2x10-12@15", "Half kneel facing a wall. Glide your front knee over your toes without lifting your heel. Count reps per side."),
  move("Thread the needle", "drill", 0, 1, "2x6-8@15", "On hands and knees, slide one arm under your chest until your shoulder rests down. Then reach it to the ceiling. Count reps per side."),
  move("Wall slide", "drill", 0, 1, "2x8-12@20", "Stand with your back and forearms against a wall. Slide your arms up while keeping your ribs down."),
  move("Couch stretch", "hold", 0, 1, "2x30-60s@15", "Kneel with your back foot up against a couch or wall. Squeeze your glute and stay tall. Time each side."),
  move("Deep squat hold", "hold", 0, 1, "3x20-45s@30", "Sit into your lowest comfortable squat with heels down. Hold a door frame for support and gently push your knees out."),
  move("Downward dog", "hold", 0, 1, "2x30-45s@20", "From hands and knees, lift your hips up and back. Bend your knees as much as you need to keep your back long."),
  move("Standing hamstring stretch", "hold", 0, 1, "2x30-45s@15", "Rest one heel on a low step. Keep your back flat and lean forward from your hips. Time each side."),
  move("Figure-four stretch", "hold", 0, 1, "2x30-60s@15", "Lie on your back, cross one ankle over the other knee and draw your legs in. Time each side."),
  move("Child\u2019s pose", "hold", 0, 1, "2x30-60s@15", "Sit your hips back toward your heels and reach your arms forward. Breathe slowly into your back."),
  move("Chair pose", "hold", 0, 1, "3x20-40s@30", "Reach up only as far as your shoulders allow. Keep breathing and use a shallow bend if needed."),
];

// How a lift takes a plan's rep range. "own" always keeps the sets and reps above. "bar" and "big" suit low reps when
// they open a workout, and later in the day "bar" goes back to its own. Everything else stays at moderate reps.
for (const [load, names] of Object.entries({
  own: ["Deadlift", "Paused bench press", "Weighted pull-up"],
  bar: ["Back squat", "Front squat", "Barbell Romanian deadlift", "Bench press", "Overhead press", "Barbell row", "Barbell hip thrust"],
  big: ["Leg press", "Machine chest press", "Dumbbell bench press", "Incline dumbbell press", "Parallel bar dip", "Machine shoulder press", "Dumbbell shoulder press", "Seated cable row", "Lat pulldown", "Dumbbell Romanian deadlift"],
}))
  for (const name of names) INFO[name].load = load;

export { INFO, MORE_EXERCISES, parseDose };
