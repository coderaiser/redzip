import {join} from 'node:path';
import {writeFile, readFile} from 'node:fs/promises';
import {Buffer} from 'node:buffer';
import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockDir} from '#mock-file';
import {FileDisk, withOpenFile} from './disk.js';

test('redzip: ext2: disk: write then read back at an offset', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const path = join(dir, 'plain.bin');
    
    await writeFile(path, Buffer.alloc(16));
    
    await withOpenFile(path, 'r+', async (handle) => {
        const disk = new FileDisk(handle);
        
        await disk.write(Buffer.from('hi'), 0, 2, 4);
    });
    
    const content = await readFile(path);
    
    restoreFs();
    const result = content
        .slice(4, 6)
        .toString();
    
    const expected = 'hi';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: ext2: disk: read returns the real bytesRead and buffer', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const path = join(dir, 'plain.bin');
    
    await writeFile(path, Buffer.from('hello world'));
    
    const result = await withOpenFile(path, 'r', async (handle) => {
        const disk = new FileDisk(handle);
        const buffer = Buffer.alloc(5);
        
        return await disk.read(buffer, 0, 5, 6);
    });
    
    restoreFs();
    
    t.equal(result.buffer.toString(), 'world');
    t.end();
});

test('redzip: ext2: disk: discard resolves without touching the file', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const path = join(dir, 'plain.bin');
    
    await writeFile(path, Buffer.from('untouched'));
    
    await withOpenFile(path, 'r+', async (handle) => {
        const disk = new FileDisk(handle);
        
        await disk.discard(0, 9);
    });
    
    const content = await readFile(path, 'utf8');
    
    restoreFs();
    
    t.equal(content, 'untouched');
    t.end();
});

test('redzip: ext2: disk: flush does not throw', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const path = join(dir, 'plain.bin');
    
    await writeFile(path, Buffer.from('x'));
    
    const [error] = await tryToCatch(withOpenFile, path, 'r+', async (handle) => {
        const disk = new FileDisk(handle);
        
        await disk.flush();
    });
    
    restoreFs();
    
    t.notOk(error);
    t.end();
});

test('redzip: ext2: disk: withOpenFile propagates a throw from fn', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const path = join(dir, 'plain.bin');
    
    await writeFile(path, Buffer.from('x'));
    
    const [error] = await tryToCatch(
        withOpenFile,
        path,
        'r+',
        stub().rejects(Error('boom')),
    );
    
    restoreFs();
    
    t.equal(error.message, 'boom');
    t.end();
});

test('redzip: ext2: disk: withOpenFile closes the handle even when fn throws', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const path = join(dir, 'plain.bin');
    
    await writeFile(path, Buffer.from('x'));
    
    let handleRef;
    
    await tryToCatch(withOpenFile, path, 'r+', async (handle) => {
        handleRef = handle;
        throw Error('boom');
    });
    
    const [closeError] = await tryToCatch(handleRef.read.bind(handleRef), Buffer.alloc(1), 0, 1, 0);
    
    restoreFs();
    
    t.ok(closeError);
    t.end();
});

test('redzip: ext2: disk: withOpenFile rejects when the path does not exist', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const path = join(dir, 'missing.bin');
    
    const [error] = await tryToCatch(
        withOpenFile,
        path,
        'r',
        stub().resolves(),
    );
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
