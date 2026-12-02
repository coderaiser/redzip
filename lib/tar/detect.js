const {assign} = Object;

const isBzip2Error = (error) => Boolean(error.bzip2);
const isGzipError = (error) => error.code === 'Z_DATA_ERROR';
const isTarError = (error) => error.message.includes('Unexpected end of data');

const toTarName = ({gzip, bzip2}) => {
    if (gzip)
        return ' tar.gz';
    
    if (bzip2)
        return ' tar.bz2';
    
    return ' tar';
};

export const tagBzip2Error = (stream) => {
    stream.on('error', (error) => assign(error, {
        bzip2: true,
    }));
    
    return stream;
};

export const wrapTarError = (outerPath, error, {gzip, bzip2} = {}) => {
    if (isBzip2Error(error))
        return Error(`'${outerPath}' is not a valid bzip2 file`);
    
    if (isGzipError(error))
        return Error(`'${outerPath}' is not a valid gzip file`);
    
    if (isTarError(error))
        return Error(`'${outerPath}' does not hold a valid${toTarName({
            gzip,
            bzip2,
        })} archive`);
    
    return error;
};
