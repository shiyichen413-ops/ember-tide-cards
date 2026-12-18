// Ember Tide — floating numbers, ember motes, and screen shakes.
const layer = () => document.getElementById("float-layer");

export function floatNumber(text, colour, nearTop) {
  const el = document.createElement("div");
  el.className = "float-num";
  el.textContent = text;
  el.style.color = colour;
  el.style.left = `${38 + Math.random() * 24}%`;
  el.style.top = nearTop ? "16%" : "58%";
  layer().appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

export function showEvents(events) {
  for (const event of events || []) {
    if (!event.amount) continue;
    const nearTop = event.who !== "You";
    if (event.type === "damage") floatNumber(`-${event.amount}`, "#ff8a94", nearTop);
    if (event.type === "soak") floatNumber(`shield -${event.amount}`, "#cdaef2", nearTop);
    if (event.type === "heal") floatNumber(`+${event.amount} light`, "#7be495", nearTop);
    if (event.type === "shield") floatNumber(`+${event.amount} shield`, "#cdaef2", nearTop);
  }
}

export function shake(el) {
  if (!el) return;
  el.classList.remove("shake");
  void el.offsetWidth; // restart the animation
  el.classList.add("shake");
}

export function seedEmbers() {
  const box = document.getElementById("embers");
  if (!box || box.childElementCount) return;
  for (let i = 0; i < 26; i++) {
    const mote = document.createElement("span");
    mote.style.left = `${(i * 37) % 100}%`;
    mote.style.top = `${55 + ((i * 23) % 42)}%`;
    mote.style.animationDuration = `${6 + (i % 7)}s`;
    mote.style.animationDelay = `${(i % 9) * 0.7}s`;
    box.appendChild(mote);
  }
}
