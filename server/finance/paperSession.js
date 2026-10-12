export function acceptsPaperSession(expected,payload) {
  return !expected || payload?.paper_session===expected;
}
