// Every file in the folder tricks/ is one trick. The page and the tests find them here, in file order.
import { readdirSync } from 'node:fs';

const FOLDER = new URL('../tricks/', import.meta.url);

export const trickFiles = readdirSync(FOLDER).filter((name) => name.endsWith('.js')).sort();

export async function loadTricks() {
  const modules = await Promise.all(trickFiles.map((name) => import(new URL(name, FOLDER))));
  return modules.map((module) => module.default);
}
