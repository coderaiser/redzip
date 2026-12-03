import {join} from 'node:path';
import {readFile, writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {mockDir} from '../../../test/mock-file.js';

const mockFat = async (name) => {
    const {dir, restoreFs} = await mockDir();
    const gz = await readFile(new URL('../fixture/fixture.fat.gz', import.meta.url));
    const data = gunzipSync(gz);
    const outerPath = join(dir, name);
    
    await writeFile(outerPath, data);
    
    return {
        outerPath,
        restoreFs,
    };
};

export const mockFatFile = () => mockFat('fixture.fat');
export const mockImgFile = () => mockFat('fixture.img');
