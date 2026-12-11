/* navigation without importing the router (the router imports every page, so pages cannot import it) */
type Navigate = (href: string) => void;
let impl: Navigate = href => { location.hash = '#' + href; };
export const setNavigate = (f: Navigate) => { impl = f; };
export const navigate: Navigate = href => impl(href);
