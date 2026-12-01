import {writeFile} from 'node:fs/promises';
import {RarWriter} from '@bitplane/rars';

const writer = new RarWriter({
    version: 'rar50',
    level: 5,
});

writer
    .add('hello.txt', 'hello world')
    .addDirectory('empty-folder')
    .add('nested/words.txt', 'hello\nworld\n');

const bytes = await writer.bytes();

await writeFile(new URL('./fixture.rar', import.meta.url), bytes);
