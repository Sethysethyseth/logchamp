/* Draws the steps of the way into a hall off the main thread (arenaEngine.js
 * asks for them once it has settled), so neither the page nor the camera waits. */
import { drawHall } from "./halls.js";

self.onmessage = ({ data: { name, steps, facts } }) => {
  for (let k = 0; k < steps; k += 1) {
    const { w, h, data } = drawHall(name, { ...facts, push: k / steps });
    self.postMessage({ k, pic: { w, h, data } }, [data.buffer]);
  }
};
