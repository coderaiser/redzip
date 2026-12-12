import {test} from 'supertape';
import {toSegments} from './index.js';

test('redzip: gdrive: to-segments: root', (t) => {
    const result = toSegments('/');
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: to-segments: one segment', (t) => {
    const result = toSegments('/a');
    const expected = ['a'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: to-segments: trailing slash', (t) => {
    const result = toSegments('/a/b/');
    const expected = ['a', 'b'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: to-segments: no leading slash', (t) => {
    const result = toSegments('a/b');
    const expected = ['a', 'b'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: to-segments: double slash', (t) => {
    const result = toSegments('//a');
    const expected = ['a'];
    
    t.deepEqual(result, expected);
    t.end();
});
