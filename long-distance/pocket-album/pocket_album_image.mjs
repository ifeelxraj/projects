const PREFIX='data:image/jpeg;base64,';
export function jpegData(url){if(typeof url!=='string'||url.length>290000||!url.startsWith(PREFIX))throw new Error('Expected a resized JPEG keepsake.');const b64=url.slice(PREFIX.length);
 if(b64.length%4||!/^\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(b64))throw new Error('Invalid photo encoding.');const tail=atob(b64.slice(-8));if(!tail.endsWith('\xff\xd9'))throw new Error('Incomplete JPEG keepsake.');return url;}
