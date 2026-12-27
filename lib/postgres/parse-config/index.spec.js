import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {parseConfig} from './index.js';

const {stringify} = JSON;
const url = 'postgres://localhost/app';

const parse = async (data) => {
    const readFile = async () => data;
    
    return await tryToCatch(parseConfig, '/work.postgres', {
        readFile,
    });
};

test('redzip: postgres: parse-config: minimum', async (t) => {
    const [, result] = await parse(stringify({
        url,
    }));
    
    const expected = {
        url,
        schema: 'public',
        limit: 100,
        readonly: false,
        names: {},
        dirs: {},
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: parse-config: all keys', async (t) => {
    const config = {
        url,
        schema: 'app',
        limit: 5,
        readonly: true,
        names: {
            users: 'email',
        },
        dirs: {
            posts: {
                name: 'id',
                read: 'SELECT 1',
                create: 'a',
                write: 'b',
                remove: 'c',
            },
        },
    };
    
    const [, result] = await parse(stringify(config));
    
    t.deepEqual(result, config);
    t.end();
});

test('redzip: postgres: parse-config: from disk', async (t) => {
    const path = new URL('../fixture/work.postgres', import.meta.url).pathname;
    const {limit} = await parseConfig(path);
    
    t.equal(limit, 2);
    t.end();
});

const invalid = {
    'invalid JSON': '{',
    'not an object': '[]',
    'null': 'null',
    'absent url': '{}',
    'empty url': stringify({
        url: '',
    }),
    'schema not a string': stringify({
        url,
        schema: 1,
    }),
    'limit of 0': stringify({
        url,
        limit: 0,
    }),
    'limit not integer': stringify({
        url,
        limit: 1.5,
    }),
    'readonly not a boolean': stringify({
        url,
        readonly: 'true',
    }),
    'names not an object': stringify({
        url,
        names: [],
    }),
    'name not a string': stringify({
        url,
        names: {
            a: 1,
        },
    }),
    'dirs not an object': stringify({
        url,
        dirs: 1,
    }),
    'dirs item not an object': stringify({
        url,
        dirs: {
            a: null,
        },
    }),
    'dirs item without name': stringify({
        url,
        dirs: {
            a: {
                read: 'x',
            },
        },
    }),
    'dirs item without read': stringify({
        url,
        dirs: {
            a: {
                name: 'x',
            },
        },
    }),
    'dirs item write not a string': stringify({
        url,
        dirs: {
            a: {
                name: 'x',
                read: 'y',
                write: 1,
            },
        },
    }),
};

const isInvalid = (data) => async (t) => {
    const [error] = await parse(data);
    
    t.equal(error.code, 'EINVAL');
    t.end();
};

test(`redzip: postgres: parse-config: invalid JSON`, isInvalid(invalid['invalid JSON']));

test(`redzip: postgres: parse-config: not an object`, isInvalid(invalid['not an object']));

test(`redzip: postgres: parse-config: null`, isInvalid(invalid['null']));

test(`redzip: postgres: parse-config: absent url`, isInvalid(invalid['absent url']));

test(`redzip: postgres: parse-config: empty url`, isInvalid(invalid['empty url']));

test(`redzip: postgres: parse-config: schema not a string`, isInvalid(invalid['schema not a string']));

test(`redzip: postgres: parse-config: limit of 0`, isInvalid(invalid['limit of 0']));

test(`redzip: postgres: parse-config: limit not integer`, isInvalid(invalid['limit not integer']));

test(`redzip: postgres: parse-config: readonly not a boolean`, isInvalid(invalid['readonly not a boolean']));

test(`redzip: postgres: parse-config: names not an object`, isInvalid(invalid['names not an object']));

test(`redzip: postgres: parse-config: name not a string`, isInvalid(invalid['name not a string']));

test(`redzip: postgres: parse-config: dirs not an object`, isInvalid(invalid['dirs not an object']));

test(`redzip: postgres: parse-config: dirs item not an object`, isInvalid(invalid['dirs item not an object']));

test(`redzip: postgres: parse-config: dirs item without name`, isInvalid(invalid['dirs item without name']));

test(`redzip: postgres: parse-config: dirs item without read`, isInvalid(invalid['dirs item without read']));

test(`redzip: postgres: parse-config: dirs item write not a string`, isInvalid(invalid['dirs item write not a string']));
