import {test} from 'supertape';
import {tryCatch} from 'try-catch';
import {namedParams} from './index.js';

test('redzip: postgres: named-params: one', (t) => {
    const result = namedParams('a = :a', {
        a: 1,
    });
    
    const expected = {
        text: 'a = $1',
        values: [1],
        names: ['a'],
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: named-params: repeated', (t) => {
    const {text} = namedParams(':a, :b, :a', {
        a: 1,
        b: 2,
    });
    
    t.equal(text, '$1, $2, $1');
    t.end();
});

test('redzip: postgres: named-params: unknown', (t) => {
    const [error] = tryCatch(namedParams, ':constructor', {});
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

const untouched = {
    'cast': 'x::text',
    'string': `'it''s :a'`,
    'escape string': `E'\\' :a'`,
    'quoted identifier': '"a "":b"',
    'line comment': '-- :a',
    'block comment': '/* \n :a */',
    'dollar quoted': '$$ :a $$',
    'tagged dollar quoted': '$x$ :a $x$',
};

const isUntouched = (sql) => (t) => {
    const {text} = namedParams(sql, {});
    
    t.equal(text, sql);
    t.end();
};

test(`redzip: postgres: named-params: cast`, isUntouched(untouched.cast));

test(`redzip: postgres: named-params: string`, isUntouched(untouched.string));

test(`redzip: postgres: named-params: escape string`, isUntouched(untouched['escape string']));

test(`redzip: postgres: named-params: quoted identifier`, isUntouched(untouched['quoted identifier']));

test(`redzip: postgres: named-params: line comment`, isUntouched(untouched['line comment']));

test(`redzip: postgres: named-params: block comment`, isUntouched(untouched['block comment']));

test(`redzip: postgres: named-params: dollar quoted`, isUntouched(untouched['dollar quoted']));

test(`redzip: postgres: named-params: tagged dollar quoted`, isUntouched(untouched['tagged dollar quoted']));
