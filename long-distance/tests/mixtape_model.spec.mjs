import test from 'node:test';import assert from 'node:assert/strict';import {parseTrack} from '../mixtape/mixtape_track.mjs';
const id='abcdefghijk',url='https://youtu.be/'+id;
test('YouTube watch, share and shorts links canonicalize without trackers',()=>{for(const link of [url+'?si=extra','https://m.youtube.com/watch?v='+id,'https://youtube.com/shorts/'+id])assert.deepEqual(parseTrack(link),{provider:'youtube',id,url:'https://www.youtube.com/watch?v='+id});});
