export const MAX_SECONDS=86400;
export function position(state,now){return Math.min(MAX_SECONDS,Math.max(0,state.seconds+(state.playing?Math.max(0,now-state.stamp)/1000:0)));}
export function playback(state,kind,value,now){const seconds=position(state,now);
 if(kind==='play'||kind==='pause')return {seconds,stamp:now,playing:kind==='play'};
 if(kind==='seek'&&Number.isFinite(value)&&value>=0&&value<=MAX_SECONDS)return {seconds:value,stamp:now,playing:state.playing};
 throw new Error('Invalid playback change.');}
