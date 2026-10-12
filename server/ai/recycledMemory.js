import {fileURLToPath} from 'node:url';
import {runJsonProcess} from '../runJsonProcess.js';
import {memoryTopology} from '../memoryTopology.js';
export async function recycledChatMemory(message){
  const result=await runJsonProcess(process.env.PYTHON||'py',[
    fileURLToPath(new URL('../learning/chat_recycled_memory.py',import.meta.url)),
    memoryTopology.paths.organism,memoryTopology.paths.aerospace
  ],{payload:{message},timeoutMs:5000});
  return {memory:'AEROSPACE TOTAL MEMORY / SUPERMEMORY',...result};
}
