const { verifyResolution } = require('./geminiService');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const { recalculateTrustScore } = require('../utils/trustScoreCalculator');

async function processVerification(complaintId, afterImageUrl, userId) {
  try {
    const complaint = await Complaint.findById(complaintId);
    if (!complaint) {
      return { success: false, message: 'Complaint not found' };
    }

    // Allow verification for: resolved_pending_verification, verified_resolved (re-verify),
    // or any status where the citizen wants to provide an after-image for proof
    const allowedStatuses = ['resolved_pending_verification', 'verified_resolved', 'in_progress'];
    if (!allowedStatuses.includes(complaint.status)) {
      return { success: false, message: 'Complaint is not in a state that accepts verification uploads' };
    }

    const beforeImageUrl =
      complaint.media.beforeImages.length > 0
        ? complaint.media.beforeImages[0].url
        : null;

    if (!beforeImageUrl) {
      return { success: false, message: 'No before image available for comparison' };
    }

    complaint.media.afterImages.push({
      url: afterImageUrl,
      uploadedAt: new Date(),
    });

    const aiResult = await verifyResolution(beforeImageUrl, afterImageUrl);

    complaint.aiAnalysis.verificationResult = aiResult.verdict;
    complaint.aiAnalysis.verificationConfidence = aiResult.confidence;

    if (aiResult.isResolved && aiResult.confidence > 0.6) {
      complaint.status = 'verified_resolved';
      complaint.verifiedAt = new Date();
      complaint.timeline.push({
        action: 'verified_resolved',
        performedBy: userId,
        timestamp: new Date(),
        note: `AI verification: ${aiResult.explanation}. Confidence: ${(aiResult.confidence * 100).toFixed(0)}%`,
      });

      const reporter = await User.findById(complaint.reportedBy);
      if (reporter) {
        reporter.verifiedReports += 1;
        reporter.trustScore = recalculateTrustScore(reporter);
        await reporter.save();
      }
    } else {
      complaint.timeline.push({
        action: 'verification_failed',
        performedBy: userId,
        timestamp: new Date(),
        note: `AI verdict: ${aiResult.verdict}. ${aiResult.explanation}. ${aiResult.remainingIssues ? 'Remaining: ' + aiResult.remainingIssues : ''}`,
      });
    }

    await complaint.save();

    return {
      success: true,
      isResolved: aiResult.isResolved,
      verdict: aiResult.verdict,
      explanation: aiResult.explanation,
      confidence: aiResult.confidence,
      complaint,
    };
  } catch (error) {
    console.error('Verification processing error:', error.message);
    return { success: false, message: 'Verification processing failed' };
  }
}

module.exports = { processVerification };
