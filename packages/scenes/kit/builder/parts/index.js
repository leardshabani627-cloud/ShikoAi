// Every part Gemini can build a place from, by the name in kit-manifest.json (`parts`).
// A part is (item, ctx) → THREE.Object3D, base at y = 0, front toward +z; userData.backdrop = not a camera target.
import * as city from "./city.js";
import * as flags from "./flags.js";
import * as landmarks from "./landmarks.js";
import * as nature from "./nature.js";
import * as people from "./people.js";
import * as space from "./space.js";
import * as sport from "./sport-data.js";
import * as vehicles from "./vehicles.js";

export const PARTS = {
  building: city.building,
  skyscraper: city.skyscraper,
  house: city.house,
  tower: city.tower,
  road: city.road,
  "lamp-post": city.lampPost,
  sign: city.sign,
  bridge: city.bridge,
  dome: landmarks.dome,
  column: landmarks.column,
  temple: landmarks.temple,
  arch: landmarks.arch,
  pyramid: landmarks.pyramid,
  monument: landmarks.monument,
  statue: landmarks.statue,
  castle: landmarks.castle,
  car: vehicles.car,
  bus: vehicles.bus,
  tram: vehicles.tram,
  plane: vehicles.plane,
  ship: vehicles.ship,
  boat: vehicles.boat,
  rocket: space.rocket,
  satellite: space.satellite,
  planet: space.planet,
  moon: space.moon,
  stars: space.stars,
  "tree-pine": nature.treePine,
  "tree-leafy": nature.treeLeafy,
  palm: nature.palm,
  rock: nature.rock,
  mountains: nature.mountains,
  river: nature.river,
  person: people.person,
  crowd: people.crowd,
  rider: people.rider,
  tent: people.tent,
  fire: people.fire,
  stadium: sport.stadium,
  goal: sport.goal,
  ball: sport.ball,
  desk: sport.desk,
  screen: sport.screen,
  book: sport.book,
  globe: sport.globe,
  "chart-bars": sport.chartBars,
  flag: flags.flag,
  "flag-albania": flags.flagAlbania,
  "flag-kosovo": flags.flagKosovo,
};
