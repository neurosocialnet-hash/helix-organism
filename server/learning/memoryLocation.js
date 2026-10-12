import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

export function volumeLabel(filename){
  if(process.platform!=='win32')return '';
  return execFileSync('powershell.exe',['-NoProfile','-Command','[IO.DriveInfo]::new($env:HELIX_CHECK_VOLUME).VolumeLabel'],{
    encoding:'utf8',windowsHide:true,timeout:60000,
    env:{...process.env,HELIX_CHECK_VOLUME:path.parse(path.resolve(filename)).root}
  }).trim();
}

export function resolveHelixMemory(env,dataHome,readLabel=volumeLabel){
  const file=path.resolve(env.HELIX_MEMORY_DB||env.ORGANISM_MEMORY_DB||path.join(dataHome,'memory','organism_memory.sqlite'));
  const label=readLabel(file);
  if(label.toUpperCase()==='HELIXMEMO')throw new Error('MEMORY_OWNER_CONFLICT: HELIXMEMO belongs exclusively to 7BEE');
  return {path:file,label:label||'HELIX LOCAL',available:fs.existsSync(file)};
}
