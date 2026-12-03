import {Readable} from 'node:stream';
import {join} from 'node:path';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockExt2File} from '../test/mock.js';
import write from '../write/index.js';
import readStat from '../read-stat/index.js';
import {list} from '../list/index.js';
import remove from './index.js';

test('redzip: ext2: remove: a file', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/a.txt', Readable.from('a'));
    await remove(outerPath, '/a.txt');
    const [error] = await tryToCatch(readStat, outerPath, '/a.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: ext2: remove: a missing path throws ENOENT', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const [error] = await tryToCatch(remove, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: ext2: remove: a non-empty directory', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/dir/a.txt', Readable.from('a'));
    await remove(outerPath, '/dir');
    const result = await list(outerPath, '/');
    
    restoreFs();
    
    const expected = [
        join(outerPath, 'lost+found'),
    ];
    
    t.deepEqual(result, expected);
    t.end();
});
