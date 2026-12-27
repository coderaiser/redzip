import {test} from 'supertape';
import {toFsError} from './index.js';

const isCode = (code) => (t) => {
    const {path, code: result} = toFsError(code, {
        syscall: 'open',
        path: '/a',
    });
    
    const expected = [code, '/a'];
    
    t.deepEqual([result, path], expected);
    t.end();
};

test(`redzip: postgres: to-fs-error: ENOENT`, isCode('ENOENT'));

test(`redzip: postgres: to-fs-error: EINVAL`, isCode('EINVAL'));

test(`redzip: postgres: to-fs-error: EROFS`, isCode('EROFS'));

test(`redzip: postgres: to-fs-error: EPERM`, isCode('EPERM'));

test('redzip: postgres: to-fs-error: detail', (t) => {
    const {message} = toFsError('EINVAL', {
        syscall: 'open',
        path: '/a',
        detail: 'users.email',
    });
    
    const expected = `EINVAL: invalid argument, open '/a': users.email`;
    
    t.equal(message, expected);
    t.end();
});
