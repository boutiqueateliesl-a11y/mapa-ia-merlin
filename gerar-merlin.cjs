// Gera assets/merlin.svg (mascote provisório em pixel art). Rode: node gerar-merlin.cjs
const fs = require("fs");
const linhas = [
  "........P.......",
  ".......PP.......",
  ".......PPP......",
  "......PPPP......",
  "......PPPPP.....",
  ".....PPPPPP.....",
  "....GGGGGGGG....",
  "..PPPPPPPPPPPP..",
  ".....FFFFFF...G.",
  ".....FDFFDF..GGG",
  ".....FFFFFF...G.",
  "....CCCCCCCC..C.",
  "....CCCCCCCC..C.",
  "...DDCCCCCCDD.C.",
  "...DDDCCCCDDDFC.",
  "...DDDDCCDDDD.C.",
  "...DDDDDDDDDD.C.",
  "...DDDGDDDDDD.C.",
  "..DDDDDDDDDDDDC.",
  "..DDDDDDDDDDDD.."
];
const cor = { P: "#7c4dff", G: "#f5c542", C: "#f6efdc", D: "#14102a", F: "#f6efdc" };
let r = "";
linhas.forEach((l, y) => { if (l.length !== 16) throw new Error("linha " + y); [...l].forEach((c, x) => {
  if (c !== ".") r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${cor[c]}"${c === "F" ? ' opacity=".8"' : ""}/>`; }); });
fs.writeFileSync("assets/merlin.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 20" width="160" height="200" shape-rendering="crispEdges">${r}</svg>\n`);
