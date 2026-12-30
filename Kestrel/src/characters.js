// The looks the character planner knows. Everything runs offline, so a name has to be listed here to be recognised.
// Anything else can still be used: the person picks the closest build. Keep the list to adult characters.

// split: strength days and other days for each number of training days. other: what the other days hold, in order.
const BUILDS = {
  agile: {
    name: "Lean and agile",
    line: "a lean, quick frame with a strong back and core",
    style: "athletic",
    split: { 3: [3, 0], 4: [3, 1], 5: [3, 2], 6: [4, 2] },
    other: ["interval", "steady"],
    focus: ["back", "core"],
    power: true,
    track: "lift",
  },
  broad: {
    name: "Broad shoulders, narrow waist",
    line: "wide shoulders and a broad back over a tight waist",
    style: "size",
    split: { 3: [3, 0], 4: [4, 0], 5: [4, 1], 6: [5, 1] },
    other: ["steady"],
    focus: ["shoulders", "back"],
    track: "lift",
  },
  powerhouse: {
    name: "Big and powerful",
    line: "size and raw strength from head to toe",
    style: "heavy",
    split: { 3: [3, 0], 4: [4, 0], 5: [4, 1], 6: [5, 1] },
    other: ["steady"],
    focus: ["back", "legs"],
    track: "lift",
  },
  ripped: {
    name: "Ripped and compact",
    line: "hard, defined muscle without much bulk",
    style: "lean",
    split: { 3: [3, 0], 4: [3, 1], 5: [4, 1], 6: [4, 2] },
    other: ["circuit", "steady"],
    focus: ["core", "chest"],
    finisher: true,
    track: "lift",
  },
  balanced: {
    name: "Strong and balanced",
    line: "all-round strength with powerful legs",
    style: "athletic",
    split: { 3: [3, 0], 4: [3, 1], 5: [4, 1], 6: [4, 2] },
    other: ["interval", "mobility"],
    focus: ["glutes", "shoulders"],
    track: "lift",
  },
  acrobat: {
    name: "Flexible and acrobatic",
    line: "bodyweight strength, spring and a wide range of motion",
    style: "athletic",
    split: { 3: [2, 1], 4: [3, 1], 5: [3, 2], 6: [4, 2] },
    other: ["mobility", "interval"],
    focus: ["core", "grip"],
    power: true,
    bodyweight: true,
    track: "skill",
  },
  runner: {
    name: "Built to run",
    line: "a light, tireless frame with strong legs",
    style: "lean",
    split: { 3: [1, 2], 4: [2, 2], 5: [2, 3], 6: [2, 4] },
    other: ["interval", "long", "steady", "mobility"],
    focus: ["legs", "core"],
    run: true,
    track: "cardio",
  },
};

// name, other names, build, areas to emphasise, and a line that finishes "Inspired by <name>: ..."
const CHARACTERS = [
  ["Cal Kestis", "jedi survivor, fallen order", "agile", "back shoulders grip", "a lean climber\u2019s frame with a strong back, shoulders and grip"],
  ["Spider-Man", "peter parker, spiderman", "agile", "back core legs", "wiry, springy strength with a tight core and a strong back"],
  ["Batman", "bruce wayne, dark knight", "broad", "shoulders back core", "heavy shoulders, a thick back and the conditioning to match"],
  ["Superman", "clark kent, man of steel, kal el", "broad", "chest shoulders back", "a broad chest and shoulders with a strong, upright posture"],
  ["Captain America", "steve rogers", "broad", "chest shoulders", "wide shoulders and a big chest that taper to a narrow waist"],
  ["Thor", "thor odinson, god of thunder", "powerhouse", "shoulders arms back", "big arms, rounded shoulders and a powerful back"],
  ["Hulk", "bruce banner", "powerhouse", "back legs arms", "as much size and strength as you can build, starting with your legs and back"],
  ["Wolverine", "logan, weapon x", "ripped", "arms shoulders back", "dense arms and shoulders with very clear definition"],
  ["Deadpool", "wade wilson", "ripped", "core shoulders", "lean, athletic muscle with a defined midsection"],
  ["Iron Man", "tony stark", "balanced", "chest core", "practical, all-round strength with a solid chest and core"],
  ["Black Panther", "tchalla", "agile", "legs core back", "fast, lean and explosive with strong legs"],
  ["Killmonger", "erik killmonger, erik stevens", "broad", "chest shoulders arms", "a full chest, capped shoulders and thick arms"],
  ["Black Widow", "natasha romanoff", "acrobat", "core glutes", "gymnast-style strength with strong hips and core"],
  ["Captain Marvel", "carol danvers", "balanced", "shoulders glutes back", "visible all-round strength with solid shoulders and legs"],
  ["Wonder Woman", "diana prince", "balanced", "shoulders legs glutes", "a warrior\u2019s build with strong legs, shoulders and back"],
  ["Aquaman", "arthur curry", "powerhouse", "back shoulders chest", "a swimmer\u2019s back and shoulders with real mass"],
  ["The Flash", "barry allen, flash", "runner", "legs core", "a light sprinter\u2019s frame with quick, springy legs"],
  ["Green Arrow", "oliver queen, arrow", "ripped", "back shoulders grip", "a lean archer\u2019s back, strong shoulders and grip"],
  ["Nightwing", "dick grayson", "acrobat", "shoulders core back", "an acrobat\u2019s shoulders, core and control"],
  ["Catwoman", "selina kyle", "acrobat", "core glutes legs", "flexible, quiet strength with strong legs"],
  ["Bane", "", "powerhouse", "back shoulders arms", "a huge back, neck and shoulders built on heavy lifts"],
  ["Shang-Chi", "shang chi", "agile", "core legs back", "a martial artist\u2019s lean strength and balance"],
  ["Daredevil", "matt murdock", "ripped", "core shoulders", "a boxer\u2019s conditioning and lean muscle"],
  ["The Punisher", "frank castle, punisher", "powerhouse", "chest back arms", "thick, rugged muscle that is built to work"],
  ["Star-Lord", "peter quill, star lord", "broad", "chest shoulders", "a broad, athletic upper body"],
  ["Drax", "drax the destroyer", "powerhouse", "chest arms back", "a wrestler\u2019s mass through the chest, arms and back"],
  ["Gamora", "", "balanced", "legs core", "lean fighting strength with powerful legs"],
  ["She-Hulk", "jennifer walters, she hulk", "powerhouse", "legs glutes shoulders", "tall, powerful strength led by the legs and shoulders"],
  ["Storm", "ororo munroe", "balanced", "shoulders core", "long, strong lines with good shoulders and posture"],
  ["Lara Croft", "tomb raider", "agile", "back legs grip", "a climber\u2019s back and grip with strong, tireless legs"],
  ["Nathan Drake", "uncharted", "agile", "back grip arms", "climbing strength through the back, arms and grip"],
  ["Kratos", "god of war", "powerhouse", "back shoulders arms", "dense, heavy muscle with a huge back and shoulders"],
  ["Master Chief", "john 117, halo", "powerhouse", "legs back", "a heavy, powerful frame that can carry a load"],
  ["Solid Snake", "snake, metal gear", "ripped", "back core arms", "wiry, durable strength with a strong back"],
  ["Geralt of Rivia", "geralt, witcher, the witcher", "broad", "back shoulders grip", "a swordsman\u2019s shoulders, back and grip"],
  ["Ciri", "cirilla", "agile", "legs core", "quick, light strength with strong legs"],
  ["Samus Aran", "samus, metroid", "balanced", "legs shoulders", "tall, athletic strength with strong legs and shoulders"],
  ["Ryu", "street fighter ryu", "ripped", "shoulders core legs", "a karate fighter\u2019s lean, hard muscle"],
  ["Chun-Li", "chun li", "balanced", "legs glutes core", "very strong legs with a fast, fit upper body"],
  ["Zangief", "", "powerhouse", "back chest legs", "a wrestler\u2019s mass and pulling strength"],
  ["Cloud Strife", "cloud, final fantasy", "agile", "arms shoulders back", "a slim frame with strong arms, shoulders and back"],
  ["Tifa Lockhart", "tifa", "balanced", "core legs shoulders", "a martial artist\u2019s strong core and legs"],
  ["Arthur Morgan", "red dead redemption", "powerhouse", "back grip arms", "broad working strength with a strong back and grip"],
  ["Leon Kennedy", "leon, resident evil", "ripped", "core chest", "trim, athletic muscle"],
  ["Jill Valentine", "jill", "balanced", "core back", "fit, balanced strength with good endurance"],
  ["Aloy", "horizon zero dawn", "agile", "legs back grip", "a hunter\u2019s endurance with a strong climbing back"],
  ["Goku", "son goku, dragon ball, kakarot", "broad", "shoulders chest arms", "thick shoulders, chest and arms with athletic speed"],
  ["Vegeta", "", "ripped", "shoulders chest core", "compact, sharply defined muscle"],
  ["All Might", "my hero academia", "powerhouse", "chest shoulders back", "an enormous chest, shoulders and back"],
  ["Roronoa Zoro", "zoro, one piece", "powerhouse", "back arms chest", "a swordsman\u2019s heavy back, chest and arms"],
  ["Levi Ackerman", "levi, attack on titan", "ripped", "core back legs", "a light, dense frame with a powerful core"],
  ["Toji Fushiguro", "toji, jujutsu kaisen", "broad", "back shoulders core", "a wide back and shoulders with a lean waist"],
  ["Rocky Balboa", "rocky", "ripped", "core shoulders arms", "a boxer\u2019s engine with solid arms, shoulders and core"],
  ["Adonis Creed", "creed", "ripped", "shoulders core chest", "a modern boxer\u2019s lean, full shoulders and chest"],
  ["Ivan Drago", "drago", "broad", "shoulders chest arms", "a tall, wide-shouldered and powerful upper body"],
  ["Rambo", "john rambo", "ripped", "back chest arms", "a dense back, chest and arms with low body fat"],
  ["The Terminator", "terminator, t 800", "powerhouse", "chest arms shoulders", "classic bodybuilding size in the chest, arms and shoulders"],
  ["Sarah Connor", "", "ripped", "arms shoulders back", "lean, hard arms and shoulders built on pull-ups"],
  ["Tyler Durden", "fight club", "ripped", "core chest", "a slim frame with very clear definition"],
  ["John Wick", "", "balanced", "core legs", "practical strength, mobility and stamina"],
  ["James Bond", "bond, 007", "balanced", "chest shoulders", "a fit, solid build with a good chest and shoulders"],
  ["Achilles", "troy", "broad", "shoulders arms legs", "a warrior\u2019s shoulders, arms and legs"],
  ["King Leonidas", "leonidas, 300, spartan", "ripped", "core chest shoulders", "a hard midsection, chest and shoulders"],
  ["Maximus", "gladiator, maximus decimus meridius", "powerhouse", "back shoulders", "sturdy, hard-working strength"],
  ["Conan the Barbarian", "conan", "powerhouse", "chest back arms", "golden-era size in the chest, back and arms"],
  ["Tarzan", "", "acrobat", "back grip core", "pulling strength and grip for a life in the trees"],
  ["Indiana Jones", "indy", "balanced", "back grip", "useful, all-day strength with a good grip"],
  ["Furiosa", "imperator furiosa, mad max", "ripped", "shoulders back arms", "lean, tough strength in the shoulders and arms"],
  ["Trinity", "matrix", "acrobat", "core legs", "sleek, controlled strength and flexibility"],
  ["Neo", "thomas anderson", "agile", "core back", "a slim martial artist\u2019s build"],
  ["Jack Reacher", "reacher", "powerhouse", "chest shoulders arms", "very large, very strong and broad all over"],
  ["Jon Snow", "", "agile", "shoulders back legs", "a compact swordsman\u2019s shoulders, back and legs"],
  ["The Mandalorian", "din djarin, mandalorian", "balanced", "back legs core", "solid strength for carrying armor all day"],
  ["Legolas", "", "runner", "back core", "a light, enduring frame with an archer\u2019s back"],
  ["Aragorn", "strider", "runner", "legs back grip", "a ranger\u2019s endurance with a swordsman\u2019s grip"],
  ["Forrest Gump", "forrest", "runner", "legs core", "a distance runner\u2019s light, steady frame"],
].map(([name, aliases, build, focus, line]) => ({ name, aliases: aliases ? aliases.split(", ") : [], build, focus: focus.split(" "), line }));

const plain = (value) =>
  value
    .normalize("NFD")
    .toLowerCase()
    .replace(/[\u0300-\u036f'\u2019.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/^ ?the /, "")
    .trim();

// Edits needed to turn one name into the other, so small typos still match.
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, n) => n);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
function matchRank(query, name) {
  if (name === query) return 0;
  if (name.startsWith(query)) return 1;
  if (query.length > 1 && (" " + name).includes(" " + query)) return 2;
  const slack = query.length > 7 ? 2 : query.length > 4 ? 1 : 0;
  return slack && distance(query, name) <= slack ? 3 : 9;
}
// Best matches first. `exact` is set when the whole name or an alias was typed.
function searchCharacters(text, limit = 5) {
  const query = plain(text);
  if (!query) return [];
  return CHARACTERS.map((character) => ({
    character,
    rank: Math.min(matchRank(query, plain(character.name)), ...character.aliases.map((alias) => matchRank(query, plain(alias)) + 0.5)),
  }))
    .filter(({ rank }) => rank < 9)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(({ character, rank }) => ({ ...character, exact: rank < 1 }));
}

export { BUILDS, CHARACTERS, searchCharacters };
