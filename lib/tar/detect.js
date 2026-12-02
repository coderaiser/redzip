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
        return assign(Error(`'${outerPath}' is not a valid bzip2 file`), {
            code: 'TAR_NOT_BZIP2',
            path: outerPath,
        });
    
    if (isGzipError(error))
        return assign(Error(`'${outerPath}' is not a valid gzip file`), {
            code: 'TAR_NOT_GZIP',
            path: outerPath,
        });
    
    if (isTarError(error))
        return assign(Error(`'${outerPath}' does not hold a valid${toTarName({
            gzip,
            bzip2,
        })} archive`), {
            code: 'TAR_NOT_ARCHIVE',
            path: outerPath,
        });
    
    return error;
};
