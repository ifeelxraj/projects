const video=/^[A-Za-z0-9_-]{11}$/;
export function parseTrack(input){
 let u;try{u=new URL(String(input).trim());}catch{throw new Error('Paste a full YouTube or Spotify track link.');}
 if(u.protocol!=='https:'||u.username||u.password||u.port)throw new Error('Use a secure public music link.');
 const parts=u.pathname.split('/').filter(Boolean);let id;
 if(u.hostname==='youtu.be'&&parts.length===1)id=parts[0];
 if(['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)){
 if(u.pathname==='/watch')id=u.searchParams.get('v');else if(['shorts','embed','live'].includes(parts[0])&&parts.length===2)id=parts[1];}
 if(id&&video.test(id))return {provider:'youtube',id,url:`https://www.youtube.com/watch?v=${id}`};
 throw new Error('Use a supported YouTube video or Spotify track link.');
}
