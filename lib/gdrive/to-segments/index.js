export const toSegments = (path) => path
    .split('/')
    .filter(Boolean);
