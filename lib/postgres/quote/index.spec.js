import {test} from 'supertape';
import {quote} from './index.js';

test('redzip: postgres: quote: simple', (t) => {
    const result = quote('users');
    const expected = '"users"';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: quote: double quote', (t) => {
    const result = quote('a"b');
    const expected = '"a""b"';
    
    t.equal(result, expected);
    t.end();
});
