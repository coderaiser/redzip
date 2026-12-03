import readLocal from './read/index.js';
import readSizeLocal from './read-size/index.js';
import readStatLocal from './read-stat/index.js';
import writeLocal from './write/index.js';
import removeLocal from './remove/index.js';

export {list} from './list/index.js';

export const read = readLocal;
export const readSize = readSizeLocal;
export const readStat = readStatLocal;
export const write = writeLocal;
export const remove = removeLocal;
