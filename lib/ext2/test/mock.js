import {join} from 'node:path';
import {readFile, writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {mockDir} from '#mock-file';

export const mockExt2File = async (name = 'fixture.ext2') => {
    const {dir, restoreFs} = await mockDir();
    const gz = await readFile(new URL('../fixture/fixture.ext2.gz', import.meta.url));
    const data = gunzipSync(gz);
    const outerPath = join(dir, name);
    
    await writeFile(outerPath, data);
    
    return {
        outerPath,
        restoreFs,
    };
};
