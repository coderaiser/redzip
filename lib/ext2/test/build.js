import {execFileSync} from 'node:child_process';
import {writeFileSync, readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Buffer} from 'node:buffer';

const SIZE = 131_072;
const path = new URL('./fixture.ext2', import.meta.url);

writeFileSync(path, Buffer.alloc(SIZE));
execFileSync('mke2fs', [
    '-F',
    '-q',
    '-t',
    'ext2',
    '-b',
    '1024',
    '-N',
    '16',
    path.pathname,
]);

const gz = gzipSync(readFileSync(path));

writeFileSync(new URL('../fixture/fixture.ext2.gz', import.meta.url), gz);
