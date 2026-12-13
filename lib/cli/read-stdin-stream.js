import {Readable} from 'node:stream';
import process from 'node:process';
import {readStdin as _readStdin} from 'redstd';

export const readStdinStream = async (overrides = {}) => {
    const {
        readStdin = _readStdin,
        stdin = process.stdin,
    } = overrides;
    
    const data = await readStdin({
        type: 'buffer',
        stdin,
    });
    
    return Readable.from(data);
};
