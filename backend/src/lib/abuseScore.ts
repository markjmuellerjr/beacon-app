type AbuseScoreInput = {
  summary: string;
  mediaCount: number;
};

export function computeAbuseScore(input: AbuseScoreInput) {
  let score = 0;

  if (input.summary.length < 10) score += 10;
  if (input.summary.length > 160) score += 20;
  if (input.mediaCount === 0) score += 15;

  const lower = input.summary.toLowerCase();
  if (/(spam|test|asdf)/.test(lower)) score += 40;

  return Math.min(score, 100);
}
