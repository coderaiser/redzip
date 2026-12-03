import trammel from 'trammel';

export default async (outerPath, innerPath, options) => {
    return await trammel(outerPath, options);
};
