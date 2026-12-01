import {join} from 'node:path';
import {copyFile} from 'node:fs/promises';
import {mockDir} from '../../../test/mock-file.js';

const toMocker = (name) => async () => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, name);
    
    await copyFile(new URL(`./${name}`, import.meta.url), outerPath);
    
    return {
        outerPath,
        restoreFs,
    };
};

export const mockTarFile = toMocker('fixture.tar');
export const mockTarGzFile = toMocker('fixture.tar.gz');
