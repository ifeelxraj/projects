import test from 'node:test';import assert from 'node:assert/strict';import {parseTrack} from '../mixtape/mixtape_track.mjs';
const id='abcdefghijk',url='https://youtu.be/'+id;
test('YouTube watch, share and shorts links canonicalize without trackers',()=>{for(const link of [url+'?si=extra','https://m.youtube.com/watch?v='+id,'https://youtube.com/shorts/'+id])assert.deepEqual(parseTrack(link),{provider:'youtube',id,url:'https://www.youtube.com/watch?v='+id});});

test('Spotify track URLs drop language and tracking parameters; albums are not tracks',()=>{const id='a'.repeat(22);assert.equal(parseTrack('https://open.spotify.com/intl-de/track/'+id+'?si=z').url,'https://open.spotify.com/track/'+id);assert.throws(()=>parseTrack('https://open.spotify.com/album/'+id));});

test('media references cannot point players at arbitrary external sites',()=>{for(const s of ['http://youtu.be/'+id,'https://youtu.be.example.org/'+id,'https://person@youtu.be/'+id,'https://youtu.be:444/'+id,'https://youtu.be/short','https://example.com/watch?v='+id])assert.throws(()=>parseTrack(s));});
