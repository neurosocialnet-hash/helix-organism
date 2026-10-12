// A PAPER experimental score is not a calibrated outcome probability.
export function proposalConfidence(opportunity, technical, snapshot){
 const environmentalConfidence=Number(opportunity?.confidence);
 const technicalConfidence=Number(technical?.confidence);
 const memory=snapshot.confidenceCalibration;
 const experimental=snapshot.executionMode==='PAPER'&&(snapshot.state?.strategyOperationMode==='STRATEGY_DEVS_ECONOMY'||memory?.status!=='CALIBRATED'&&memory?.experimentalPaper?.enabled===true);
 const useTechnical=experimental&&technical?.ready===true&&Number.isFinite(technicalConfidence)&&technicalConfidence>=0&&technicalConfidence<=1;
 return {confidence:useTechnical?technicalConfidence:Math.max(0,Math.min(1,environmentalConfidence||0)),environmentalConfidence:Number.isFinite(environmentalConfidence)?environmentalConfidence:null,technicalConfidence:Number.isFinite(technicalConfidence)?technicalConfidence:null,confidenceBasis:useTechnical?'TECHNICAL_SIGNAL_STRENGTH_NOT_PROBABILITY':'ENVIRONMENTAL_SCORE',confidenceValidated:false};
}
