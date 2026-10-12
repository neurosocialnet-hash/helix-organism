export function toHelixEconomyState(world={}) {
  return {
    source:"HELIX-ECONOMY-V2.0",
    timestamp:world.timestamp||new Date().toISOString(),
    globalTemperature:Number(world.temperature||0),
    economicRegime:world.regime||"UNKNOWN",
    fx:world.fx||{}, macro:world.macro||{}, markets:world.markets||{},
    regions:world.regions||{}, news:world.news||[]
  };
}
