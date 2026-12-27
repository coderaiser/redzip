const ReplaceWithDecodedChar = (a) => DECODED[a];
const ReplaceWithEncodedChar = (a) => ENCODED[a];
const EXTENSION = '.json';

const ENCODED = {
    '%': '%25',
    '/': '%2F',
    ',': '%2C',
};

const DECODED = {
    '%25': '%',
    '%2F': '/',
    '%2C': ',',
};

const encode = (value) => value.replace(/[%/,]/g, ReplaceWithEncodedChar);
const decode = (value) => value.replace(/%(25|2F|2C)/g, ReplaceWithDecodedChar);

export const encodeName = (values) => `${values
    .map(encode)
    .join(',')}${EXTENSION}`;

export const decodeName = (file, count) => {
    if (!file.endsWith(EXTENSION))
        return null;
    
    const parts = file
        .slice(0, -EXTENSION.length)
        .split(',');
    
    if (parts.length !== count)
        return null;
    
    const values = parts.map(decode);
    
    if (encodeName(values) !== file)
        return null;
    
    return values;
};
