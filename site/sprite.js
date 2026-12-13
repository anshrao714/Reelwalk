// Original pixel sprite. The palette swaps preserve highlights and shadows.
const outfits = [
  ["Marigold", "#ffb015", "#ffdf50", "#d86622"],
  ["Lagoon", "#2bdccf", "#a5fff3", "#1279ac"],
  ["Berry", "#fa5285", "#ffb3bd", "#ae3176"],
  ["Iris", "#a382ff", "#e7cbff", "#6e4ac5"],
  ["Cloud", "#f6f4ff", "#fff", "#a4b2e4"],
  ["Lime", "#9ee344", "#e2ff8c", "#42984d"],
];
const skinTones = [
  ["#ffcf98", "#df875c"],
  ["#d68a5e", "#ac5438"],
  ["#915035", "#5b2a27"],
  ["#ffe1bd", "#ec9e84"],
];
const hairTones = [
  ["#312141", "#493357", "#725082"],
  ["#713435", "#a44832", "#dc7544"],
  ["#d08028", "#ffc055", "#fff4a3"],
  ["#8fa3cc", "#d8deff", "#fff"],
];
const head = [
  "       ####       ",
  "    ###hHHh###    ",
  "   #HhHHHHHhhh#   ",
  "  #hHHLLHHHLHHh#  ",
  "  #HHHHHHHHHHhh#  ",
  " #hHHHHhHHhHHHhh# ",
  " #hHHhhfhHHhhHhh# ",
  "  #hhfsffhhffsh#  ",
  "  #hf##ffff##fh#  ",
  " #ssf##ffff##fss# ",
  "  #sfffsfffsffs#  ",
  "   ##ffffffff##   ",
  "   #A##ssss##A#   ",
];
const rearHair = [
  "  #hHHHHHHHHHhh#  ",
  "  #hhhhHHHHhhhh#  ",
  " #shhhhhhhhhhhhs# ",
  "  #shhhhhhhhhhs#  ",
  "   ##hhhhhhhh##   ",
  "   #AA#######A#   ",
];
function sprite(look, dir = "down", frame = 0) {
  const [, a, A, b] = outfits[look.outfit],
    [f, s] = skinTones[look.skin],
    [h, H, L] = hairTones[look.hair];
  const colors = {
    "#": "#120e29",
    a,
    A,
    b,
    f,
    s,
    h,
    H,
    L,
    p: "#313059",
    t: "#4d4b80",
    w: "#fef4de",
  };
  let face = head.slice();
  if (dir === "up") face.splice(7, 6, ...rearHair);
  if (dir === "left" || dir === "right")
    face.splice(
      6,
      6,
      " #hHHhhHHHHHHHhh# ",
      "  #hhsssHHHHHhh#  ",
      "  #f##fffhhhHhh#  ",
      "  #f##fffshshhh#  ",
      "  #ffffffffffh#   ",
      "   #ffffffff##    ",
    );
  let rows = [
    ...face,
    ...(dir === "up"
      ? [
          "   #aAAAaaAAAa#   ",
          "  #AabaaaaaabaA#  ",
          "  #aaabbbbbbaaa#  ",
          "  #ba#aaaaaa#ab#  ",
          "  #fs#aAAAaa#sf#  ",
          "   ##bbbbbbbb##   ",
        ]
      : [
          "   #aAbbaabbAa#   ",
          "  #AaaAabbaAaaA#  ",
          "  #aaaawaaawaaa#  ",
          "  #ba#aaaaaa#ab#  ",
          "  #fs#aabbaa#sf#  ",
          "   ##bbbbbbbb##   ",
        ]),
    ...(frame === 0
      ? [
          "     #ttpppp#     ",
          "     #pp##pp#     ",
          "    #wwp##pww#    ",
          "    ####  ####    ",
        ]
      : [
          "    #ptpppppp#    ",
          "   #ppp##pppp#    ",
          "   #ww#  #ppww#   ",
          "    ##    #####   ",
        ]),
  ];
  let paths = {};
  rows.forEach((line, y) =>
    [...line].forEach((c, x) => {
      if (!colors[c]) return;
      if ((dir === "left") !== (y > 17 && frame === 2)) x = 17 - x;
      (paths[c] ??= []).push("M" + x + " " + y + "h1v1h-1z");
    }),
  );
  return (
    '<svg aria-hidden="true" viewBox="0 0 18 23" shape-rendering="crispEdges">' +
    Object.keys(paths)
      .map(
        (c) => '<path fill="' + colors[c] + '" d="' + paths[c].join("") + '"/>',
      )
      .join("") +
    "</svg>"
  );
}
