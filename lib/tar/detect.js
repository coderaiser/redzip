const isGzipError = (error) => error.code === 'Z_DATA_ERROR';
const isTarError = (error) => error.message.includes('Unexpected end of data');

export const wrapTarError = (outerPath, error, {gzip}) => {
    if (isGzipError(error))
        return Error(`'${outerPath}' is not a valid gzip file`);
    
    if (isTarError(error))
        return Error(`'${outerPath}' does not hold a valid${gzip ? ' tar.gz' : ' tar'} archive`);
    
    return error;
};
