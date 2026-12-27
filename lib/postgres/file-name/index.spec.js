import {test} from 'supertape';
import {encodeName, decodeName} from './index.js';

test('redzip: postgres: file-name: simple', (t) => {
    const result = encodeName(['ivan@example.com']);
    const expected = 'ivan@example.com.json';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: file-name: percent', (t) => {
    const result = encodeName(['a%b']);
    const expected = 'a%25b.json';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: file-name: slash', (t) => {
    const result = encodeName(['a/b']);
    const expected = 'a%2Fb.json';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: file-name: comma', (t) => {
    const result = encodeName(['a,b']);
    const expected = 'a%2Cb.json';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: file-name: composite', (t) => {
    const result = encodeName(['1', '2']);
    const expected = '1,2.json';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: file-name: decode', (t) => {
    const result = decodeName('a%2Cb%2F%25,2.json', 2);
    const expected = ['a,b/%', '2'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: file-name: decode: without .json', (t) => {
    const result = decodeName('a', 1);
    
    t.notOk(result);
    t.end();
});

test('redzip: postgres: file-name: decode: wrong number of parts', (t) => {
    const result = decodeName('1,2.json', 1);
    
    t.notOk(result);
    t.end();
});

test('redzip: postgres: file-name: decode: not canonical', (t) => {
    const result = decodeName('a%zz.json', 1);
    
    t.notOk(result);
    t.end();
});
