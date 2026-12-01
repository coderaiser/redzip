import {join} from 'node:path';
import {copyFile} from 'node:fs/promises';
import {mockDir} from '../../../test/mock-file.js';

export const mockRarFile = async () => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'fixture.rar');
    
    await copyFile(new URL('./fixture.rar', import.meta.url), outerPath);
    
    return {
        outerPath,
        restoreFs,
    };
};
