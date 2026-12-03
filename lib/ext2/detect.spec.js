import {test} from 'supertape';
import {wrapMountError} from './detect.js';

test('redzip: ext2: detect: wraps an UNKNOWN mount error into EXT2_NOT_ARCHIVE', (t) => {
    const error = Object.assign(Error('x'), {
        code: 'UNKNOWN',
    });
    
    const result = wrapMountError('/a.ext2', error);
    
    t.equal(result.code, 'EXT2_NOT_ARCHIVE');
    t.end();
});

test('redzip: ext2: detect: wraps an UNKNOWN mount error with the outer path', (t) => {
    const error = Object.assign(Error('x'), {
        code: 'UNKNOWN',
    });
    
    const result = wrapMountError('/a.ext2', error);
    
    t.equal(result.path, '/a.ext2');
    t.end();
});

test('redzip: ext2: detect: wraps an UNKNOWN mount error with a clear message', (t) => {
    const error = Object.assign(Error('x'), {
        code: 'UNKNOWN',
    });
    
    const result = wrapMountError('/a.ext2', error);
    
    t.match(result.message, 'does not hold an ext2, ext3, or ext4 filesystem');
    t.end();
});

test('redzip: ext2: detect: leaves a non-UNKNOWN mount error unchanged', (t) => {
    const error = Object.assign(Error('x'), {
        code: 'ENOENT',
    });
    
    const result = wrapMountError('/a.ext2', error);
    
    t.equal(result, error);
    t.end();
});
