export function classifyRegime(worldState={}) {
  const t=Number(worldState.temperature||0);
  const news=(worldState.news||[]).length;
  if (t >= 0.65) return "HIGH-TEMPERATURE";
  if (t <= -0.35) return "RISK-OFF";
  if (news > 100) return "EVENT-DENSE";
  return "NORMAL";
}
export function applyRegime(worldState){
  return {...worldState, regime:classifyRegime(worldState)};
}
