// Sets the time of day in Dhaka before first paint. ?sky=dusk (or dawn, day, night) overrides it.
const PHASES = ["dawn", "day", "dusk", "night"];

function dhakaPhase() {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Dhaka" }).format());
  return hour < 5 ? "night" : hour < 8 ? "dawn" : hour < 17 ? "day" : hour < 19 ? "dusk" : "night";
}

const askedSky = new URLSearchParams(location.search).get("sky");
document.documentElement.dataset.phase = PHASES.includes(askedSky) ? askedSky : dhakaPhase();
