import {dirname} from 'node:path';
import {createWriteStream} from 'node:fs';
import {createGunzip} from 'node:zlib';
import {mkdir, utimes} from 'node:fs/promises';
import {tryToCatch} from 'try-to-catch';
import {pipe} from 'pipe-io';
import readStat from '../read-stat/index.js';

const maybeSetDate = async (path, date) => {
    if (!date)
        return;
    
    await tryToCatch(utimes, path, date, date);
};

const keepParentDate = (fn) => async (outerPath, innerPath, readStream, options = {}) => {
    const {date} = options;
    const dirPath = dirname(outerPath);
    
    await mkdir(dirPath, {
        recursive: true,
    });
    
    const {date: dirDate} = await readStat(dirPath);
    
    await fn(outerPath, innerPath, readStream, options);
    
    await Promise.all([
        maybeSetDate(outerPath, date),
        maybeSetDate(dirPath, dirDate),
    ]);
};

export default keepParentDate(async (outerPath, innerPath, readStream, options) => {
    const {unzip, mode} = options;
    
    if (!readStream) {
        await mkdir(outerPath, {
            mode,
            recursive: true,
        });
        return;
    }
    
    const writeStream = createWriteStream(outerPath, {
        mode,
    });
    
    if (unzip)
        return await pipe([readStream, createGunzip(), writeStream]);
    
    await pipe([readStream, writeStream]);
});
