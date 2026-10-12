export const MICRO_STRATEGY_ID='MICRO_EMA_FRACTIONAL_5M';
export const MICRO_SOURCES=Object.freeze([
 {project:'backtesting.py',url:'https://github.com/kernc/backtesting.py/blob/ca2e2611621e472542ba90f7243a1fa06a7d7108/backtesting/lib.py',basis:'FractionalBacktest: fractional units; concept adapted, source not executed'},
 {project:'Freqtrade',url:'https://github.com/freqtrade/freqtrade/blob/develop/docs/strategy-callbacks.md',basis:'custom_stake_amount: bound stake to capital and minimum/maximum; concept adapted, source not executed',retrieved:'2026-10-07'}
]);
export function microInvestmentSize({equity,cash,price,stopDistance,feeRate=0,spreadBps=0,slippageBps=0,minimumNotional=.01,maximumNotional=Infinity}){
 const values=[equity,cash,price,stopDistance,feeRate,spreadBps,slippageBps,minimumNotional];
 if(values.some(v=>!Number.isFinite(v)||v<0)||!(Number.isFinite(maximumNotional)||maximumNotional===Infinity)||maximumNotional<0||equity<=0||price<=0||stopDistance<=0)return {ready:false,reason:'MICRO_INVALID_SIZING_INPUT',notional:0,quantity:0};
 const costFraction=2*(feeRate+(spreadBps+slippageBps)/10000),riskFraction=stopDistance/price+costFraction;
 const notional=Math.min(equity*.001,equity*.0001/riskFraction,cash/(1+feeRate+(spreadBps+slippageBps)/10000),maximumNotional);
 if(!Number.isFinite(riskFraction)||!Number.isFinite(costFraction)||!Number.isFinite(notional)||!Number.isFinite(notional/price))return {ready:false,reason:'MICRO_INVALID_SIZING_INPUT',notional:0,quantity:0};
 if(notional<minimumNotional||notional<=0||notional/price<=0)return {ready:false,reason:'MICRO_BELOW_MINIMUM_NOTIONAL',notional:0,quantity:0};
 return {ready:true,reason:'MICRO_FRACTIONAL_PAPER',notional,quantity:notional/price,maxLossBudget:equity*.0001,costFraction,riskFraction,scope:'PAPER_ONLY',confidenceValidated:false};
}
export function configureMicroCohort(policy,limit=12){let count=policy.bees.filter(b=>b.strategyProfile?.assignmentSource==='MICRO_PAPER_COHORT').length;for(const b of policy.bees){if(count>=limit)break;if(!['SCOUT','ANALYST','HARVESTER','WARRIOR'].includes(b.role)||b.strategyProfile?.assignmentLocked||b.transactionCount>0||Object.values(b.positions||{}).some(q=>Number(q)>0))continue;Object.assign(b.strategyProfile,{activeStrategyId:MICRO_STRATEGY_ID,activeVersion:'1.0.0',activeParameters:{maxPositionPct:.001,maxDrawdownPct:.035},assignmentLocked:true,assignmentSource:'MICRO_PAPER_COHORT',validationStatus:'EXPERIMENTAL_FRACTIONAL_PAPER'});b.strategy='MICRO EMA / FRACTIONAL';count++;}return count;}
