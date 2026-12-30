import { EXERCISES } from "../model.js";

function defineDemo(e, a, t, l, [o, s, u], ...n) {
  const r =
    EXERCISES.find((d) => d.name === a)?.cue ??
    "Reach up only as far as your shoulders allow. Keep breathing and use a shallow bend if needed.";
  return {
    id: e,
    name: a,
    category: t,
    seconds: l,
    steps: n,
    view: {
      center: [0, 0, 0],
      span: o,
      yaw: s,
      elevation: u,
    },
    cue: r,
  };
}
const DEMOS = [
    defineDemo(
      "legPress",
      "Leg press",
      "Legs",
      4.6,
      [1.784, 17, 11],
      "Sit with your back on the pad and both feet flat on the plate.",
      "Press through your whole foot. Stop just before your knees lock.",
      "Bend your knees slowly. Keep your hips on the seat.",
    ),
    defineDemo(
      "chestPress",
      "Machine chest press",
      "Upper body",
      4.2,
      [1.79, 15, 11],
      "Adjust the seat so the handles line up with mid-chest.",
      "Press forward with straight wrists and your shoulders against the pad.",
      "Bend your elbows slowly until the handles return beside your chest.",
    ),
    defineDemo(
      "pulldown",
      "Lat pulldown",
      "Upper body",
      4.6,
      [2.326, 54, 7],
      "Secure your thighs. Hold the bar a little wider than your shoulders.",
      "Draw your elbows down to bring the bar toward your upper chest.",
      "Let your arms straighten slowly. Keep your torso steady.",
    ),
    defineDemo(
      "legCurl",
      "Seated leg curl",
      "Legs",
      4.4,
      [1.88, 16, 12],
      "Align your knees with the pivot. Set the roller just above your heels.",
      "Bend your knees to pull the roller under the seat. Keep your hips down.",
      "Ease your legs forward without letting the weights drop.",
    ),
    defineDemo(
      "lateralRaise",
      "Dumbbell lateral raise",
      "Upper body",
      4.2,
      [2.12, 73, 6],
      "Stand tall with light weights and a slight bend in your elbows.",
      "Raise your arms out and slightly forward to shoulder height.",
      "Lower slowly with your shoulders relaxed.",
    ),
    defineDemo(
      "deadBug",
      "Dead bug",
      "Core",
      8,
      [1.94, 21, 23],
      "Lie on your back with hands above shoulders and knees above hips.",
      "Reach one arm overhead as you extend the opposite leg. Keep your lower back still.",
      "Bring both limbs back to the middle. Switch sides.",
    ),
    defineDemo(
      "treadmill",
      "Incline treadmill walk",
      "Cardio",
      2.3,
      [2.38, 18, 9],
      "Clip on the safety key. Start slow on a flat belt.",
      "Take short, even steps. Add a little incline when you feel steady.",
      "Let your arms swing. Slow the belt before stepping off.",
    ),
    defineDemo(
      "hipMobility",
      "Hip mobility",
      "Mobility",
      7.4,
      [2.18, 32, 10],
      "Hold a stable support. Stand tall over one foot.",
      "Raise your other knee and slowly open it to the side.",
      "Guide your foot back down. Repeat on the other side.",
    ),
    defineDemo(
      "openBook",
      "Upper back rotations",
      "Mobility",
      5.6,
      [1.99, -25, 55],
      "Lie on your side with knees stacked and arms reaching forward.",
      "Open the top arm across your body. Follow it with your gaze and keep your knees together.",
      "Bring your hands together again. Switch sides halfway through.",
    ),
    defineDemo(
      "seatedRow",
      "Seated cable row",
      "Upper body",
      4.4,
      [1.844, 14, 12],
      "Brace your feet and sit tall with arms extended.",
      "Pull the handle to your lower ribs. Keep your elbows close.",
      "Straighten your arms without letting your torso tip forward.",
    ),
    defineDemo(
      "shoulderPress",
      "Machine shoulder press",
      "Upper body",
      4.2,
      [2.1, 56, 8],
      "Set the handles just above your shoulders. Plant your feet.",
      "Press up smoothly while keeping your back against the pad.",
      "Lower the handles slowly to a comfortable depth.",
    ),
    defineDemo(
      "squat",
      "Goblet squat",
      "Legs",
      4.8,
      [2.054, 24, 7],
      "Hold one dumbbell close to your chest. Stand about shoulder-width apart.",
      "Sit back and down. Keep your heels planted and knees in line with your toes.",
      "Push through both feet and stand tall.",
    ),
    defineDemo(
      "inclinePress",
      "Incline dumbbell press",
      "Upper body",
      4.4,
      [1.96, 26, 14],
      "Set the bench to a low incline. Hold the weights beside your upper chest.",
      "Press the weights up over your chest, keeping your wrists straight.",
      "Lower slowly with your elbows angled slightly toward your ribs.",
    ),
    defineDemo(
      "bridge",
      "Glute bridge",
      "Legs",
      4.6,
      [1.81, 12, 16],
      "Lie on your back, bend your knees and plant your feet.",
      "Squeeze your glutes and lift your hips until shoulders, hips and knees line up.",
      "Keep your ribs down as you lower your hips to the mat.",
    ),
    defineDemo(
      "pallof",
      "Pallof press",
      "Core",
      4.8,
      [2.19, 44, 14],
      "Stand sideways to a chest-high cable. Hold the handle at your chest.",
      "Press straight ahead. Resist the pull to the side.",
      "Bring your hands back in. Turn around for the other side.",
    ),
    defineDemo(
      "bikeRide",
      "Stationary bike",
      "Cardio",
      2.5,
      [2.27, 11, 9],
      "Set the saddle so your knee stays slightly bent at the bottom.",
      "Push the pedal forward and down with your hips steady.",
      "Keep the pedals turning smoothly. Relax your grip.",
    ),
    defineDemo(
      "hinge",
      "Dumbbell Romanian deadlift",
      "Legs",
      5,
      [2.07, 19, 6],
      "Stand with the weights against your thighs and knees slightly bent.",
      "Send your hips back. Keep the weights close and stop before your back rounds.",
      "Drive your hips forward to stand tall without leaning back.",
    ),
    defineDemo(
      "carry",
      "Farmer\u2019s carry",
      "Core",
      2.6,
      [2.13, 46, 7],
      "Stand tall with a light weight in each hand and a clear path.",
      "Take short steps. Keep your shoulders level and weights by your sides.",
      "Keep walking evenly. Bend your hips and knees to set the weights down.",
    ),
    defineDemo(
      "plank",
      "Front plank",
      "Core",
      5.6,
      [1.99, 12, 15],
      "Rest on your forearms with elbows under shoulders. Tuck your toes.",
      "Brace and lift. Hold a straight line from shoulders to heels while breathing.",
      "Lower gently to rest. Use your knees for an easier version.",
    ),
    defineDemo(
      "walk",
      "Brisk walk",
      "Cardio",
      2.2,
      [2.1, 21, 7],
      "Stand tall and look ahead. Begin at an easy pace.",
      "Take a comfortable step and swing the opposite arm forward.",
      "Roll through your foot. Find a steady pace where you can still talk.",
    ),
    defineDemo(
      "assistedPullup",
      "Assisted pull-up",
      "Upper body",
      4.8,
      [2.58, 72, 7],
      "Select enough assistance. Grip the handles and settle onto the knee pad.",
      "Draw your elbows toward your ribs. Rise without kicking or craning your neck.",
      "Lower yourself slowly as the pad moves down with you.",
    ),
    defineDemo(
      "curl",
      "Cable biceps curl",
      "Upper body",
      4.2,
      [2.1, 21, 8],
      "Face the low pulley. Grip the bar with palms up.",
      "Bend your elbows to bring the bar toward your shoulders. Keep upper arms still.",
      "Slowly straighten your arms without swinging.",
    ),
    defineDemo(
      "pressdown",
      "Rope triceps pressdown",
      "Upper body",
      4.2,
      [2.28, 26, 9],
      "Face a high pulley. Hold both rope ends with elbows close to your sides.",
      "Straighten your elbows and separate the rope ends beside your thighs.",
      "Bend your elbows slowly. Keep your upper arms still.",
    ),
    defineDemo(
      "pushUp",
      "Incline push-up",
      "Upper body",
      4.4,
      [1.88, 15, 12],
      "Plant your hands on a stable raised surface. Step back into a straight line.",
      "Bend your elbows diagonally back and lower your chest toward your hands.",
      "Push the surface away. Lift your hips and chest together.",
    ),
    defineDemo(
      "birdDog",
      "Bird dog",
      "Core",
      8,
      [2.09, 19, 19],
      "Start with hands under shoulders and knees under hips.",
      "Reach one arm forward and the opposite leg back. Keep your hips level.",
      "Return your hand and knee to the mat. Switch sides.",
    ),
    defineDemo(
      "chair",
      "Chair pose",
      "Mobility",
      5.4,
      [2.48, 52, 8],
      "Stand tall with your feet apart. Reach your arms up comfortably.",
      "Sit your hips back and bend your knees. Keep your heels grounded.",
      "Press through your feet to stand. Relax your shoulders.",
    ),
  ],
  normalizeName = (e) =>
    e
      .trim()
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[\s-]+/g, " ");
function demoForMove(e) {
  return e.demo ? DEMOS.find((a) => a.id === e.demo) : DEMOS.find((a) => normalizeName(a.name) === normalizeName(e.name));
}
function demosForClass(e) {
  return (
    Object.entries({
      "The Ride": ["bikeRide"],
      "GladiatorHIIT (HIITZone)": ["squat", "pushUp", "seatedRow"],
      "Yoga Body Sculpt": ["chair", "bridge"],
    }).find(([l]) => normalizeName(l) === normalizeName(e))?.[1] ?? []
  ).map((l) => DEMOS.find((o) => o.id === l));
}
function isTwoSided(e) {
  return ["deadBug", "birdDog", "hipMobility"].includes(e);
}
function stepAt(e, a) {
  const t = isTwoSided(e) ? (2 * a) % 1 : a;
  return t < 0.074 || t > 0.968 ? 0 : t < (e === "plank" ? 0.765 : 0.55) ? 1 : 2;
}
function stepPhase(e, a) {
  return [0, 0.482, e === "plank" ? 0.91 : 0.785][a] / (isTwoSided(e) ? 2 : 1);
}

export { DEMOS, demoForMove, demosForClass, stepPhase, stepAt };
