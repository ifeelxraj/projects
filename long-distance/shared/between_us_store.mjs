export function shelf(storage,key,validate){
 const address='between-us:'+key+':v1';return {
  read(fallback){const raw=storage.getItem(address);if(raw===null)return fallback;try{const obj=JSON.parse(raw);if(obj.version!==1)throw 0;return validate(obj.value);}catch{throw new Error('Saved data could not be read. It has not been overwritten.');}},
  write(value){const clean=validate(value);try{storage.setItem(address,JSON.stringify({version:1,value:clean}));}catch{throw new Error('This device could not save the change. Storage may be full or unavailable.');}return clean;},
  clear(){storage.removeItem(address);}
 };}
