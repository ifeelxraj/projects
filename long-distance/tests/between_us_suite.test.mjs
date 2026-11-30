// One test worker keeps the suite fast; specs use only Node's standard library.
import {readdir} from 'node:fs/promises';
for(const name of (await readdir(new URL('./',import.meta.url))).sort()){
  if(name.endsWith('.spec.mjs')) await import(new URL(name,import.meta.url));
}
