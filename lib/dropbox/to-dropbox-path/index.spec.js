import {test} from 'supertape';
import {toDropboxPath} from './index.js';

test('redzip: dropbox: to-dropbox-path: root', (t) => {
    const result = toDropboxPath('/');
    const expected = '/';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: dropbox: to-dropbox-path: trailing slash', (t) => {
    const result = toDropboxPath('/a/');
    const expected = '/a';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: dropbox: to-dropbox-path: no trailing slash', (t) => {
    const result = toDropboxPath('/a');
    const expected = '/a';
    
    t.equal(result, expected);
    t.end();
});
