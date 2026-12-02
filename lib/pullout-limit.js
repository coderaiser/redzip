import {Readable} from 'node:stream';
import {Buffer} from 'node:buffer';
import {pullout} from 'pullout';
import {tryToCatch} from 'try-to-catch';

const {assign} = Object;

export const DEFAULT_WRITE_LIMIT = 100 * 1024 * 1024;

// 100MB
async function* toBuffers(stream) {
    for await (const chunk of stream)
        yield Buffer.from(chunk);
}

const createEfbig = (outerPath, limit) => {
    const error = Error(`'${outerPath}' is larger than ${limit} bytes and cannot be rewritten`);
    
    return assign(error, {
        code: 'EFBIG',
    });
};

export const pulloutWithLimit = async (outerPath, stream, {limit = DEFAULT_WRITE_LIMIT} = {}) => {
    const [error, buffer] = await tryToCatch(pullout, Readable.from(await toBuffers(stream)), 'buffer', {
        limit,
    });
    
    if (error)
        throw error.code === 'ELIMIT' ? createEfbig(outerPath, limit) : error;
    
    return buffer;
};
