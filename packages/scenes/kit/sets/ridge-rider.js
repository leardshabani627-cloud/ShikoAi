// A lone rider on a ridge above the world, seen from behind: the hook and the closing shot. The hero is the set.
import { ease } from "../assets/vendor/mf-three.js";
import { V, CLIFF } from "../engine/world.js";
import { heroAt } from "../engine/actors.js";

const FACING = -Math.PI / 2 + 0.45;

export default {
  stage(t, u, shot) {
    heroAt(CLIFF(), FACING, t, 0, shot.options.flag || "red-eagle");
    return { birds: shot.actors.includes("birds"), focus: CLIFF() };
  },
  cameras: {
    "push-in": (u) => { const c = CLIFF(); return { pos: V(-80.5 - 3 * u, c.y - 1.4 + 0.2 * u, 163 - 1.5 * u), look: c.clone().add(V(0, 3.9, 0)) }; },
    "crane-out": (u) => { const c = CLIFF(), k = ease.inOutSine(u); return { pos: V(-81 + 18 * k, c.y - 1.2 + 9 * k, 163 + 9 * k), look: c.clone().add(V(-5 * k, 2.3 + 1.5 * k, 0)) }; },
    "orbit-back": (u) => {
      const c = CLIFF(), a = 1.2 + (u - 0.5) * 0.7, R = 13;
      return { pos: V(c.x + Math.sin(a) * R, c.y + 0.6, c.z + Math.cos(a) * R), look: c.clone().add(V(0, 3.4, 0)) };
    },
  },
};
