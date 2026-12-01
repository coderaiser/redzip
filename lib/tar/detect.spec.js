import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {Buffer} from 'node:buffer';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockDir} from '#mock-file';
import {wrapTarError} from './detect.js';
import {listEntries} from './entries.js';

test('redzip: tar: detect: gzip error', (t) => {
    const error = Object.assign(Error('x'), {
        code: 'Z_DATA_ERROR',
    });
    
    const result = wrapTarError('/a.tar.gz', error, {
        gzip: true,
    });
    
    t.equal(result.message, `'/a.tar.gz' is not a valid gzip file`);
    t.end();
});

test('redzip: tar: detect: tar error', (t) => {
    const result = wrapTarError('/a.tar', Error('Unexpected end of data'), {
        gzip: false,
    });
    
    t.equal(result.message, `'/a.tar' does not hold a valid tar archive`);
    t.end();
});

test('redzip: tar: detect: tar.gz error', (t) => {
    const result = wrapTarError('/a.tar.gz', Error('Unexpected end of data'), {
        gzip: true,
    });
    
    t.equal(result.message, `'/a.tar.gz' does not hold a valid tar.gz archive`);
    t.end();
});

test('redzip: tar: detect: other error', (t) => {
    const error = Error('other');
    const result = wrapTarError('/a.tar', error, {});
    
    t.equal(result, error);
    t.end();
});

test('redzip: tar: detect: truncated file', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'a.tar');
    
    await writeFile(outerPath, Buffer.alloc(100));
    const [error] = await tryToCatch(listEntries, outerPath);
    
    restoreFs();
    
    t.match(error.message, 'does not hold a valid tar archive');
    t.end();
});

test('redzip: tar: detect: not gzip', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'a.tar.gz');
    
    await writeFile(outerPath, 'not gzip at all');
    const [error] = await tryToCatch(listEntries, outerPath, {
        gzip: true,
    });
    
    restoreFs();
    
    t.match(error.message, 'is not a valid gzip file');
    t.end();
});
