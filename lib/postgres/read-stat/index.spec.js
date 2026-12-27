import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {
    begin,
    relations,
    primaryKey,
    count,
    rows,
    row,
    setup,
} from '../fixture/results.js';
import {readStat} from './index.js';

const directory = [
    begin,
    relations,
    primaryKey,
    count(3),
    rows(row(1)),
];

const paths = {
    '/': [
        [begin, relations],
        'dir',
        'work.postgres',
        0,
    ],
    '/users': [
        directory,
        'dir',
        'users',
        55,
    ],
    '/users/offset': [
        [
            begin,
            relations,
            primaryKey,
            count(3),
        ],
        'dir',
        'offset',
        0,
    ],
    '/users/offset/2/': [
        directory,
        'dir',
        '2',
        55,
    ],
    '/users/1.json': [
        [
            begin,
            relations,
            primaryKey,
            rows(row(1)),
        ],
        'file',
        '1.json',
        55,
    ],
};

const isStat = (path) => async (t) => {
    const [
        results,
        type,
        name,
        size,
    ] = paths[path];
    
    const {overrides} = setup(results);
    const result = await readStat('/work.postgres', path, overrides);
    
    const expected = {
        type,
        name,
        size,
        date: 0,
        owner: 0,
        mode: type === 'dir' ? 0o755 : 0o644,
    };
    
    t.deepEqual(result, expected);
    t.end();
};

test(`redzip: postgres: read-stat: /`, isStat('/'));

test(`redzip: postgres: read-stat: /users`, isStat('/users'));

test(`redzip: postgres: read-stat: /users/offset`, isStat('/users/offset'));

test(`redzip: postgres: read-stat: /users/offset/2/`, isStat('/users/offset/2/'));

test(`redzip: postgres: read-stat: /users/1.json`, isStat('/users/1.json'));

test('redzip: postgres: read-stat: ENOENT', async (t) => {
    const {overrides} = setup([begin, relations]);
    const [error] = await tryToCatch(readStat, '/work.postgres', '/nothing', overrides);
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
