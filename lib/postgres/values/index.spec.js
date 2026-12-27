import {Buffer} from 'node:buffer';
import pg from 'pg';
import {test} from 'supertape';
import {tryCatch} from 'try-catch';
import {
    types,
    toJson,
    fromJson,
    toName,
} from './index.js';

const parse = (id, value) => types.getTypeParser(id, 'text')(value);

const isText = (id) => (t) => {
    const result = parse(id, '2020-01-01 10:00:00.123456');
    const expected = '2020-01-01 10:00:00.123456';
    
    t.equal(result, expected);
    t.end();
};

test(`redzip: postgres: values: keep text: 1082`, isText(1082));

test(`redzip: postgres: values: keep text: 1083`, isText(1083));

test(`redzip: postgres: values: keep text: 1266`, isText(1266));

test(`redzip: postgres: values: keep text: 1114`, isText(1114));

test(`redzip: postgres: values: keep text: 1184`, isText(1184));

test(`redzip: postgres: values: keep text: 1186`, isText(1186));

const isTextArray = (id) => (t) => {
    const result = parse(id, '{1.50}');
    const expected = ['1.50'];
    
    t.deepEqual(result, expected);
    t.end();
};

test(`redzip: postgres: values: keep array text: 1182`, isTextArray(1182));

test(`redzip: postgres: values: keep array text: 1183`, isTextArray(1183));

test(`redzip: postgres: values: keep array text: 1270`, isTextArray(1270));

test(`redzip: postgres: values: keep array text: 1115`, isTextArray(1115));

test(`redzip: postgres: values: keep array text: 1185`, isTextArray(1185));

test(`redzip: postgres: values: keep array text: 1187`, isTextArray(1187));

test(`redzip: postgres: values: keep array text: 1231`, isTextArray(1231));

test('redzip: postgres: values: bigint is a string', (t) => {
    const result = parse(20, '9007199254740993');
    const expected = '9007199254740993';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: values: numeric is a string', (t) => {
    const result = parse(1700, '1.50');
    const expected = '1.50';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: values: global parsers are not changed', (t) => {
    const result = pg.types.getTypeParser(1082, 'text')('2020-01-01');
    
    t.notEqual(result, '2020-01-01');
    t.end();
});

test('redzip: postgres: values: toJson: bytea', (t) => {
    const result = toJson(Buffer.from('hi'), 17);
    const expected = 'aGk=';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: values: toJson: bytea array', (t) => {
    const result = toJson([
        Buffer.from('hi'),
        null,
    ], 1001);
    
    const expected = [
        'aGk=',
        null,
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: values: toJson: NULL', (t) => {
    const result = toJson(null, 17);
    
    t.notOk(result);
    t.end();
});

test('redzip: postgres: values: toJson: nested json', (t) => {
    const result = toJson({a: [1]}, 3802);
    const expected = {
        a: [1],
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: values: fromJson: bytea', (t) => {
    const result = fromJson('aGk=', 17);
    const expected = Buffer.from('hi');
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: values: fromJson: bytea array', (t) => {
    const result = fromJson(['aGk=', null], 1001);
    const expected = [
        Buffer.from('hi'),
        null,
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: values: fromJson: bytea not base64', (t) => {
    const [error] = tryCatch(fromJson, '!!', 17);
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: postgres: values: fromJson: bytea not a string', (t) => {
    const [error] = tryCatch(fromJson, 1, 17);
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: postgres: values: fromJson: json', (t) => {
    const result = fromJson([1], 114);
    const expected = '[1]';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: values: fromJson: jsonb string', (t) => {
    const result = fromJson('a', 3802);
    const expected = '"a"';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: values: fromJson: NULL', (t) => {
    const result = fromJson(null, 3802);
    
    t.notOk(result);
    t.end();
});

test('redzip: postgres: values: fromJson: other', (t) => {
    const result = fromJson('a', 25);
    const expected = 'a';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: values: toName: string', (t) => {
    const result = toName('a');
    const expected = 'a';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: values: toName: number', (t) => {
    const result = toName(5);
    const expected = '5';
    
    t.equal(result, expected);
    t.end();
});
