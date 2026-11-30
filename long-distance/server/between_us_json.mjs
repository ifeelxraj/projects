export class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
export function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));}
export function fail(status,message){throw new HttpError(status,message);}
