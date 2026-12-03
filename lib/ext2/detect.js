const {assign} = Object;

export const isNotExt2 = (error) => error && error.code === 'UNKNOWN';

export const wrapMountError = (outerPath, error) => {
    if (!isNotExt2(error))
        return error;
    
    return assign(Error(`'${outerPath}' does not hold an ext2, ext3, or ext4 filesystem`), {
        code: 'EXT2_NOT_ARCHIVE',
        path: outerPath,
    });
};
