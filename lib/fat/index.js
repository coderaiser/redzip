import readFat from './read/index.js';
import readSizeFat from './read-size/index.js';
import readStatFat from './read-stat/index.js';
import writeFat from './write/index.js';
import removeFat from './remove/index.js';

export {list} from './list/index.js';

export const read = readFat;
export const readSize = readSizeFat;
export const readStat = readStatFat;
export const write = writeFat;
export const remove = removeFat;
