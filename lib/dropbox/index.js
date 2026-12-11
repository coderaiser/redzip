import readDropbox from './read/index.js';
import readSizeDropbox from './read-size/index.js';
import readStatDropbox from './read-stat/index.js';
import writeDropbox from './write/index.js';
import removeDropbox from './remove/index.js';

export {list} from './list/index.js';

export const read = async (outerPath, innerPath, options, overrides) => {
    return await readDropbox(outerPath, innerPath, options, overrides);
};

export const readSize = async (outerPath, innerPath, options, overrides) => {
    return await readSizeDropbox(outerPath, innerPath, options, overrides);
};

export const readStat = readStatDropbox;

export const write = async (outerPath, innerPath, stream, options, overrides) => {
    return await writeDropbox(outerPath, innerPath, stream, options, overrides);
};

export const remove = removeDropbox;
