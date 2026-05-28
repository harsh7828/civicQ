function calculatePriorityScore(complaint) {
  const severityWeight = (complaint.severity || 5) * 10;
  const reportWeight = Math.min(30, (complaint.reportCount || 1) * 5);
  const upvoteWeight = Math.min(20, (complaint.upvotes?.length || 0) * 2);
  const trustWeight = Math.min(10, ((complaint.citizenTrustScoreAtReport || 50) / 100) * 10);
  const ageInDays =
    (Date.now() - new Date(complaint.createdAt || Date.now()).getTime()) /
    (1000 * 60 * 60 * 24);
  const ageWeight = Math.min(20, ageInDays * 2);

  return Math.round(severityWeight + reportWeight + upvoteWeight + trustWeight + ageWeight);
}

function getSeverityLabel(severity) {
  if (severity <= 3) return 'low';
  if (severity <= 5) return 'medium';
  if (severity <= 7) return 'high';
  return 'critical';
}

function getSeverityColor(severity) {
  if (severity <= 3) return '#718096';
  if (severity <= 5) return '#C47F00';
  if (severity <= 7) return '#E07818';
  if (severity <= 9) return '#D12B2B';
  return '#7A1515';
}

module.exports = { calculatePriorityScore, getSeverityLabel, getSeverityColor };
