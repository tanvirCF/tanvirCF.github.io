const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SVG = "http://www.w3.org/2000/svg";

// ---------- The name, drawn as a contribution graph ----------
const LETTERS = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."]
};

function drawWord(word, firstCol) {
  const svg = document.createElementNS(SVG, "svg");
  const cols = word.length * 6 + 3; // five per letter, one between letters, two at each end
  svg.setAttribute("viewBox", `0 0 ${cols * 10} 70`);
  for (let col = 0; col < cols; col++) {
    for (let row = 0; row < 7; row++) {
      const letter = LETTERS[word[Math.floor((col - 2) / 6)]];
      const on = letter?.[row][(col - 2) % 6] === "#";
      const cell = document.createElementNS(SVG, "rect");
      for (const [key, value] of Object.entries({ x: col * 10 + .75, y: row * 10 + .75, width: 8.5, height: 8.5, rx: 1.6 }))
        cell.setAttribute(key, value);
      if (on) {
        cell.setAttribute("class", "on l" + (1 + (col * 7 + row * 5 + col * row) % 3));
        cell.style.setProperty("--col", firstCol + col);
      }
      svg.append(cell);
    }
  }
  return svg;
}
$(".graph").append(drawWord("TANVIR", 0), drawWord("RAHMAN", 39));

// ---------- Sky and clock ----------
const skyButton = $("#next-sky");
const nextPhase = () => PHASES[(PHASES.indexOf(root.dataset.phase) + 1) % PHASES.length];

function showPhase(phase) {
  root.dataset.phase = phase;
  skyButton.textContent = "See " + nextPhase();
  $("meta[name=theme-color]").content = getComputedStyle(root).getPropertyValue("--ground").trim();
}

function tick() {
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" }).format();
  $("#clock").textContent = time.toLowerCase() + " in Dhaka";
}
tick();
setInterval(tick, 10000);

// ---------- The cat ----------
const sky = $(".sky"), actor = $(".actor"), bubble = $(".bubble");
const HOP = 44, HOP_MS = 230, MAX_COMMITS = 12;
const commits = [];
let x = sky.clientWidth * (sky.clientWidth < 760 ? .5 : .3);
let hop = null, eaten = 0, busyUntil = 0, last = 0, frame = 0, restTimer;

const margin = () => actor.offsetWidth * .55;
const clampX = value => Math.max(margin(), Math.min(sky.clientWidth - margin(), value));
const mood = value => actor.dataset.mood = value;

function place(height = 0) {
  actor.style.transform = `translate(${Math.round(x)}px, ${-Math.round(height / 4) * 4}px)`;
  // Keep the bubble on screen when the cat is near an edge.
  const half = bubble.offsetWidth / 2 + 8;
  const nudge = Math.max(half - x, 0) + Math.min(sky.clientWidth - half - x, 0);
  bubble.style.setProperty("--nudge", Math.round(nudge) + "px");
}

function say(text) {
  bubble.textContent = text;
  place();
}

function rest() {
  const asleep = root.dataset.phase === "night";
  mood(asleep ? "asleep" : "awake");
  if (asleep) say(eaten ? "zzz" : "zzz... drop a commit to wake me");
  else say(eaten ? "" : "click the sky. i eat commits.");
}

function restSoon(ms) {
  clearTimeout(restTimer);
  restTimer = setTimeout(rest, ms);
}

function heart() {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 7 6");
  svg.setAttribute("class", "heart");
  svg.innerHTML = '<path d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z"/>';
  actor.append(svg);
  setTimeout(() => svg.remove(), 1000);
}

function crumbs(cx) {
  for (const [dx, dy] of [[-30, -26], [-14, -40], [16, -38], [32, -22]]) {
    const crumb = document.createElement("i");
    crumb.className = "crumb";
    crumb.style.left = cx + "px";
    crumb.style.top = sky.clientHeight - 24 + "px";
    crumb.style.setProperty("--dx", dx + "px");
    crumb.style.setProperty("--dy", dy + "px");
    sky.append(crumb);
    setTimeout(() => crumb.remove(), 500);
  }
}

function dropCommit(cx, cy) {
  if (commits.length >= MAX_COMMITS) return say("one at a time!");
  const el = document.createElement("i");
  el.className = "commit";
  sky.append(el);
  const floor = sky.clientHeight - 18;
  commits.push({ el, x: clampX(cx), y: still ? floor : Math.min(cy, floor), speed: 0 });
  clearTimeout(restTimer);
  mood("awake");
  if (!eaten) say("!");
  wake();
}

function eat(commit) {
  commits.splice(commits.indexOf(commit), 1);
  commit.el.remove();
  eaten++;
  mood("happy");
  crumbs(commit.x);
  heart();
  say(eaten === 1 ? "1 commit. more?" : eaten + " commits. more?");
  busyUntil = performance.now() + 420;
  restSoon(4500);
}

function wake() {
  if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); }
}

function loop(now) {
  const dt = Math.min(now - last, 40) / 1000;
  const floor = sky.clientHeight - 18;
  last = now;

  for (const commit of commits) {
    commit.speed += 1500 * dt;
    commit.y = Math.min(floor, commit.y + commit.speed * dt);
    commit.el.style.transform = `translate(${Math.round(commit.x)}px, ${Math.round(commit.y)}px)`;
  }

  if (hop) {
    const t = Math.min(1, (now - hop.start) / HOP_MS);
    x = hop.from + (hop.to - hop.from) * t;
    place(Math.sin(t * Math.PI) * 20);
    if (t === 1) hop = null;
  } else if (now > busyUntil && commits.length) {
    const target = commits.reduce((a, b) => Math.abs(a.x - x) <= Math.abs(b.x - x) ? a : b);
    const gap = target.x - x;
    if (Math.abs(gap) > 4) {
      if (still) { x = target.x; place(); }
      else {
        mood("awake");
        hop = { start: now, from: x, to: x + Math.sign(gap) * Math.min(HOP, Math.abs(gap)) };
      }
    } else if (target.y >= floor) eat(target);
  }

  frame = commits.length || hop ? requestAnimationFrame(loop) : 0;
}

sky.addEventListener("click", event => {
  if (event.target.closest("button, a")) return;
  const box = sky.getBoundingClientRect();
  dropCommit(event.clientX - box.left, event.clientY - box.top);
});
$(".drop").addEventListener("click", () => {
  sky.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  dropCommit(sky.clientWidth * (.1 + Math.random() * .8), 70);
});
$(".cat").addEventListener("click", () => {
  mood("happy");
  heart();
  say("purrrr");
  restSoon(2200);
});
skyButton.addEventListener("click", () => { showPhase(nextPhase()); if (!commits.length) rest(); });
addEventListener("resize", () => {
  hop = null;
  x = clampX(x);
  for (const commit of commits) commit.x = clampX(commit.x);
  place();
});

showPhase(root.dataset.phase);
if (root.dataset.phase === "night") rest();
else { say("hi, i'm tanvir's cat"); restSoon(3200); }
document.fonts.ready.then(() => place());
