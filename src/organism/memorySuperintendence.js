const API = "http://127.0.0.1:3001";

export class MemorySuperintendence {
  constructor() {
    this.state = {
      phase: "INITIALISING", lastAttemptAt: null, lastSuccessAt: null,
      lastError: null, receipt: null, consecutiveFailures: 0, inFlight: false
    };
  }

  async record(snapshot, reason = "PERIODIC") {
    if (this.state.inFlight) return this.state.receipt;
    this.state.inFlight = true;
    this.state.phase = "WRITING";
    this.state.lastAttemptAt = new Date().toISOString();
    try {
      const response = await fetch(`${API}/learning/record`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(130000),
        body: JSON.stringify({ ...snapshot, persistence: { reason, attemptedAt: this.state.lastAttemptAt, memoryGeneration:this.memoryGeneration||null } })
      });
      const receipt = await response.json().catch(() => ({}));
      if (!response.ok || !receipt.stored || !receipt.verified) throw new Error(receipt.error || `HTTP ${response.status}`);
      const expected = snapshot.bee?.bees?.length || 0;
      if (expected && receipt.beeCount !== expected) throw new Error(`BEE COUNT MISMATCH ${receipt.beeCount}/${expected}`);
      this.state.phase = "VERIFIED";
      this.state.lastSuccessAt = receipt.recordedAt;
      this.state.lastError = null;
      this.state.consecutiveFailures = 0;
      this.state.receipt = receipt;
      return receipt;
    } catch (error) {
      this.state.phase = "FAILED";
      this.state.lastError = error?.message || String(error);
      this.state.consecutiveFailures += 1;
      throw error;
    } finally {
      this.state.inFlight = false;
    }
  }

  async status() {
    const response = await fetch(`${API}/learning/status`,{signal:AbortSignal.timeout(65000)});
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    return { ...data, client: { ...this.state } };
  }

  snapshot() { return { ...this.state }; }
}
