/**
 * Asks Cloudinary for a copy sized for a `width` px wide slot (2x for sharp screens).
 * The logo, for example, is a 6 MB original. Other hosts are returned unchanged.
 */
export const resizeImage = (url: string, width: number): string =>
  url.includes('res.cloudinary.com')
    ? url.replace(/\/(v\d+)\//, `/c_limit,w_${width * 2},f_auto,q_auto/$1/`)
    : url;
