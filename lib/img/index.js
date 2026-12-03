import {tryToCatch} from 'try-to-catch';
import * as fat from '../fat/index.js';
import * as ext2 from '../ext2/index.js';

const isNotFat = (error) => error.message.includes('does not hold a FAT filesystem');

const dispatch = (name) => async (...args) => {
    const [error, result] = await tryToCatch(fat[name], ...args);
    
    if (!error)
        return result;
    
    if (!isNotFat(error))
        throw error;
    
    return ext2[name](...args);
};

export const readStat = dispatch('readStat');
export const list = dispatch('list');
export const read = dispatch('read');
export const readSize = dispatch('readSize');
export const write = dispatch('write');
export const remove = dispatch('remove');
