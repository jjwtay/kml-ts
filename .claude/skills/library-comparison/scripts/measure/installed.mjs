/** Whether a package is installed for this run. An import alone also finds those of the repository. */
import { existsSync } from "node:fs";

export const isInstalled = (name) => existsSync(`node_modules/${name}`);
