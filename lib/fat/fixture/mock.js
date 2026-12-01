import {join} from 'node:path';
import {readFile, writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {mockDir} from '../../../test/mock-file.js';

export const mockFatFile = async () => {
    const {dir, restoreFs} = await mockDir();
    const gz = await readFile(new URL('./fixture.fat.gz', import.meta.url));
    const data = gunzipSync(gz);
    const outerPath = join(dir, 'fixture.fat');
    
    await writeFile(outerPath, data);
    
    return {
        outerPath,
        restoreFs,
    };
};
