import assert from 'node:assert/strict';
import {EconomyService} from '../server/plugins/economyRoutes.js';
const service=Object.create(EconomyService.prototype);let reads=0,schedules=0;
service.store=async()=>{if(++reads===1)throw Error('subprocess-timeout');return {config:{enabled:true}};};
service.schedule=()=>schedules++;
service.ready=service.initialize();await assert.rejects(service.ready,/subprocess-timeout/);assert.equal(service.ready,null);
const a=service.ensureReady(),b=service.ensureReady();assert.equal(a,b);await a;
assert.equal(reads,2);assert.equal(schedules,1);assert.equal(service.config.enabled,true);
console.log('PASS Economy initialization recovers after transient storage failure; single-flight retry');
