import {Buffer} from 'node:buffer';
import {writeFile} from 'node:fs/promises';
import {test} from 'supertape';
import {mount, umount} from 'ext2fs';
import {tryToCatch} from 'try-to-catch';
import {FileDisk, withOpenFile} from './disk.js';
import {mockExt2File} from './test/mock.js';

test('redzip: ext2: disk: mounts a real ext2 image through ext2fs', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const names = await withOpenFile(outerPath, 'r+', async (handle) => {
        const disk = new FileDisk(handle);
        const fs = await mount(disk, 0);
        const [error, names] = await tryToCatch(() => fs.promises.readdir('/'));
        
        await umount(fs);
        
        if (error)
            throw error;
        
        return names;
    });
    
    restoreFs();
    
    const expected = ['lost+found'];
    
    t.deepEqual(names, expected);
    t.end();
});

test('redzip: ext2: disk: write/read/mkdir/unlink round-trip through ext2fs', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const roundTrip = async (fs) => {
        await fs.promises.writeFile('/hello.txt', 'hello world\n');
        await fs.promises.mkdir('/sub');
        await fs.promises.writeFile('/sub/nested.txt', 'nested\n');
        
        const content = await fs.promises.readFile('/hello.txt', 'utf8');
        
        await fs.promises.unlink('/hello.txt');
        
        return {
            content,
            afterUnlink: await fs.promises.readdir('/'),
            nested: await fs.promises.readdir('/sub'),
        };
    };
    
    const result = await withOpenFile(outerPath, 'r+', async (handle) => {
        const disk = new FileDisk(handle);
        const fs = await mount(disk, 0);
        const [error, inner] = await tryToCatch(roundTrip, fs);
        
        await umount(fs);
        
        if (error)
            throw error;
        
        return inner;
    });
    
    restoreFs();
    
    const expected = {
        content: 'hello world\n',
        afterUnlink: ['lost+found', 'sub'],
        nested: ['nested.txt'],
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: ext2: disk: mounting a non-ext2 file throws with code UNKNOWN', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await writeFile(outerPath, Buffer.alloc(131_072));
    
    const [error] = await withOpenFile(outerPath, 'r+', async (handle) => {
        const disk = new FileDisk(handle);
        
        return await tryToCatch(mount, disk, 0);
    });
    
    restoreFs();
    
    t.equal(error.code, 'UNKNOWN');
    t.end();
});
