import fs from 'node:fs';import path from 'node:path';
const config=process.env.HELIX_MEMORY_TOPOLOGY||path.join(process.env.LOCALAPPDATA,'DNA-Market-Helix','state','memory_topology.json');
if(!fs.existsSync(config))throw Error('MEMORY_TOPOLOGY_MISSING: no fallback database may be created');
export const memoryTopology=JSON.parse(fs.readFileSync(config,'utf8').replace(/^\uFEFF/,''));
const keys={organism:['HELIX_MEMORY_DB','ORGANISM_MEMORY_DB'],gamedevs:['GAMEDEVS_MEMORY_DB'],economy:['ECONOMY_MEMORY_DB'],finance:['HELIX_FINANCE_DB'],universal:['UNIVERSAL_MEMORY_DB'],aerospace:['AEROSPACE_MEMORY_DB'],sevenbee:['SEVENBEE_MEMORY_DB']};
for(const [role,names] of Object.entries(keys)){const file=memoryTopology.paths[role];if(!file||!fs.existsSync(file)||fs.statSync(file).size<4096)throw Error('MEMORY_OFFLINE: '+role+' / no empty fallback');for(const name of names)process.env[name]=file;}
process.env.HELIX_MEMORY_TOPOLOGY=config;process.env.SEVENBEE_MASTER_MEMORY_DB=memoryTopology.paths.organism;
process.env.ORGANISM_MEMORY_LABEL='D: OPERATIVE MEMORY';
