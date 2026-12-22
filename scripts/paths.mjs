export function normalizeBasePath(value='/') {
  if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||/[?#\\]/.test(value))throw new Error('Base path must be a local absolute pathname.');
  const parts=value.split('/').filter(Boolean);
  if(parts.some(part=>part==='.'||part==='..'))throw new Error('Base path cannot contain dot segments.');
  return parts.length?'/'+parts.join('/')+'/':'/';
}
