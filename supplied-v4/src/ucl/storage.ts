import { get, set, del } from "idb-keyval";
import { UCLState } from "./types";

const KEY = "adigunfifa2027:ucl";

export const UCLStorage = {
  async save(state: UCLState) {
    await set(KEY, state);
  },
  async load(): Promise<UCLState | undefined> {
    return get<UCLState>(KEY);
  },
  async clear() {
    await del(KEY);
  },
};
