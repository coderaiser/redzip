import readStat from './read-stat/index.js';
import read from './read/index.js';
import readSize from './read-size/index.js';
import write from './write/index.js';
import remove from './remove/index.js';
import {list} from './list/index.js';

const createTarBackend = ({gzip, bzip2} = {}) => ({
    list: (outerPath, innerPath) => list(outerPath, innerPath, {
        gzip,
        bzip2,
    }),
    read: (outerPath, innerPath, options) => read(outerPath, innerPath, options, {
        gzip,
        bzip2,
    }),
    readSize: (outerPath, innerPath, options) => readSize(outerPath, innerPath, options, {
        gzip,
        bzip2,
    }),
    readStat: (outerPath, innerPath) => readStat(outerPath, innerPath, {}, {
        gzip,
        bzip2,
    }),
    write: (outerPath, innerPath, stream, options) => write(outerPath, innerPath, stream, options, {
        gzip,
        bzip2,
    }),
    remove: (outerPath, innerPath) => remove(outerPath, innerPath, {}, {
        gzip,
        bzip2,
    }),
});

export const tar = createTarBackend();
export const tarGz = createTarBackend({
    gzip: true,
});
export const tarBzip2 = createTarBackend({
    bzip2: true,
});
