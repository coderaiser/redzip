import {readFile} from 'node:fs/promises';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {FatFsResult} from 'fatfs-wasm';
import {assertFatImage} from './detect.js';
import {mockFatFile} from './fixture/mock.js';

test('redzip: fat: detect: fat image', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const data = new Uint8Array(await readFile(outerPath));
    const [error] = await tryToCatch(assertFatImage, outerPath, data);
    
    restoreFs();
    
    t.notOk(error);
    t.end();
});

test('redzip: fat: detect: not fat', async (t) => {
    const data = new Uint8Array(100_000);
    const [error] = await tryToCatch(assertFatImage, 'a.fat', data);
    
    t.match(error.message, 'does not hold a FAT filesystem');
    t.end();
});

test('redzip: fat: detect: other error rethrown', async (t) => {
    const create = () => ({
        mount: () => {
            throw {
                result: FatFsResult.DISK_ERR,
            };
        },
    });
    
    const [error] = await tryToCatch(assertFatImage, 'a.fat', new Uint8Array(10), {
        create,
    });
    
    t.equal(error.result, FatFsResult.DISK_ERR);
    t.end();
});
