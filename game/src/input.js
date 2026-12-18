// Ember Tide — keyboard controls, always visible on screen as hints.
// 1-7 play a card · Space end turn · Enter start/rematch · H help ·
// M sound · R restart · 1/2/3 pick difficulty on the title screen.
export function bindKeys(handlers) {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === " ") { event.preventDefault(); handlers.endTurn(); }
    else if (key === "enter") handlers.confirm();
    else if (key === "h") handlers.help();
    else if (key === "m") handlers.mute();
    else if (key === "r") handlers.restart();
    else if (/^[1-7]$/.test(key)) handlers.number(Number(key));
  });
}
