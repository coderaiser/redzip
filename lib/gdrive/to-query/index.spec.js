import {test} from 'supertape';
import {toQuery} from './index.js';

test('redzip: gdrive: to-query: parent only', (t) => {
    const result = toQuery({
        parentId: 'root',
    });
    
    const expected = `'root' in parents and trashed = false`;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: gdrive: to-query: with name', (t) => {
    const result = toQuery({
        parentId: 'root',
        name: 'a.txt',
    });
    
    const expected = `'root' in parents and trashed = false and name = 'a.txt'`;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: gdrive: to-query: quote in name', (t) => {
    const result = toQuery({
        parentId: 'root',
        name: `it's.txt`,
    });
    
    const expected = `'root' in parents and trashed = false and name = 'it\\'s.txt'`;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: gdrive: to-query: backslash in name', (t) => {
    const result = toQuery({
        parentId: 'root',
        name: 'a\\b',
    });
    
    const expected = `'root' in parents and trashed = false and name = 'a\\\\b'`;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: gdrive: to-query: backslash and quote in name', (t) => {
    const result = toQuery({
        parentId: 'root',
        name: `\\'`,
    });
    
    const expected = `'root' in parents and trashed = false and name = '\\\\\\''`;
    
    t.equal(result, expected);
    t.end();
});
