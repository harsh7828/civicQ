const Complaint = require('../models/Complaint');
const { calculatePriorityScore } = require('../utils/severityCalculator');

async function findDuplicate(newComplaint) {
  try {
    const { coordinates } = newComplaint.location.coordinates || {};
    const lng = newComplaint.location.coordinates.coordinates[0];
    const lat = newComplaint.location.coordinates.coordinates[1];

    if (!lng || !lat) return null;

    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const nearbyComplaints = await Complaint.find({
      'location.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat],
          },
          $maxDistance: 150,
        },
      },
      issueType: newComplaint.issueType,
      status: { $nin: ['verified_resolved', 'rejected'] },
      createdAt: { $gte: fourteenDaysAgo },
      _id: { $ne: newComplaint._id },
    })
      .sort({ reportCount: -1, createdAt: 1 })
      .limit(1);

    if (nearbyComplaints.length > 0) {
      return nearbyComplaints[0];
    }

    return null;
  } catch (error) {
    console.error('Duplicate detection error:', error.message);
    return null;
  }
}

async function mergeDuplicate(originalComplaint, newComplaint) {
  try {
    originalComplaint.duplicateReports.push(newComplaint._id);
    originalComplaint.reportCount += 1;
    originalComplaint.severity = Math.min(10, originalComplaint.severity + 0.5);

    originalComplaint.priorityScore = calculatePriorityScore(originalComplaint);

    originalComplaint.timeline.push({
      action: 'duplicate_reported',
      performedBy: newComplaint.reportedBy,
      timestamp: new Date(),
      note: `Duplicate report #${originalComplaint.reportCount} merged. Complaint ID: ${newComplaint.complaintId}`,
    });

    await originalComplaint.save();

    newComplaint.duplicateOf = originalComplaint._id;
    newComplaint.status = 'rejected';
    newComplaint.timeline.push({
      action: 'marked_duplicate',
      timestamp: new Date(),
      note: `Merged with original complaint: ${originalComplaint.complaintId}`,
    });
    await newComplaint.save();

    return originalComplaint;
  } catch (error) {
    console.error('Merge duplicate error:', error.message);
    return null;
  }
}

module.exports = { findDuplicate, mergeDuplicate };
