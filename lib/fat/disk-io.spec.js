import {
    readFile,
    stat,
    writeFile,
} from 'node:fs/promises';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {FatFsResult} from 'fatfs-wasm';
import {loadDisk, saveDisk} from './disk-io.js';
import {mockFatFile} from './fixture/mock.js';

test('redzip: fat: disk-io: loadDisk', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const {disk} = await loadDisk(outerPath);
    const dir = disk.openDir('/');
    
    dir.close();
    restoreFs();
    
    t.pass('opened');
    t.end();
});

test('redzip: fat: disk-io: loadDisk: not fat', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await writeFile(outerPath, 'hello');
    const [error] = await tryToCatch(loadDisk, outerPath);
    
    restoreFs();
    
    t.equal(error.result, FatFsResult.NO_FILESYSTEM);
    t.end();
});

test('redzip: fat: disk-io: saveDisk', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const {size} = await stat(outerPath);
    const data = new Uint8Array(await readFile(outerPath));
    
    await saveDisk(outerPath, data);
    
    const {length} = await readFile(outerPath);
    
    restoreFs();
    
    t.equal(length, size);
    t.end();
});
