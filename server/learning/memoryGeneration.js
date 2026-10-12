export function acceptsMemoryGeneration(expected,payload) {
  return !expected || payload?.persistence?.memoryGeneration===expected;
}
