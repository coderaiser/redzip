import readStat from './read-stat/index.js';
import read from './read/index.js';
import readSize from './read-size/index.js';
import write from './write/index.js';
import remove from './remove/index.js';
import {list} from './list/index.js';

const createTarBackend = ({gzip} = {}) => ({
    list: (outerPath, innerPath) => list(outerPath, innerPath, {
        gzip,
    }),
    read: (outerPath, innerPath, options) => read(outerPath, innerPath, options, {
        gzip,
    }),
    readSize: (outerPath, innerPath, options) => readSize(outerPath, innerPath, options, {
        gzip,
    }),
    readStat: (outerPath, innerPath) => readStat(outerPath, innerPath, {}, {
        gzip,
    }),
    write: (outerPath, innerPath, stream, options) => write(outerPath, innerPath, stream, options, {
        gzip,
    }),
    remove: (outerPath, innerPath) => remove(outerPath, innerPath, {}, {
        gzip,
    }),
});

export const tar = createTarBackend();
export const tarGz = createTarBackend({
    gzip: true,
});
