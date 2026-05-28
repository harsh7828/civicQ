/**
 * CIVFIX WhatsApp Bot Integration
 * ================================
 * Accepts incoming messages from WhatsApp (via Twilio / WATI / custom webhook).
 * Citizens can send photo + text, and a complaint is auto-registered.
 *
 * Supports two webhook formats:
 * 1. Twilio WhatsApp Business API (recommended)
 * 2. Generic JSON webhook (for WATI, Interakt, etc.)
 *
 * Setup:
 * 1. Create a Twilio account and get a WhatsApp sender number
 * 2. Set webhook URL to: https://your-domain.com/api/whatsapp/incoming
 * 3. Set environment variables: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, WHATSAPP_FROM
 */

const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Department = require('../models/Department');
const { classifyText } = require('../services/classifierService');
const { calculatePriorityScore } = require('../utils/severityCalculator');
const { findDuplicate, mergeDuplicate } = require('../services/duplicateDetector');

// Helper: Find or create user by WhatsApp number
async function findOrCreateWhatsAppUser(phoneNumber, name = 'WhatsApp User') {
  // Normalize phone: remove +, spaces, and +91 prefix
  let normalized = phoneNumber.replace(/[\+\s\-]/g, '');
  if (normalized.startsWith('91') && normalized.length > 10) {
    normalized = normalized.substring(2);
  }

  let user = await User.findOne({ phone: { $regex: normalized } });

  if (!user) {
    user = await User.create({
      name: name || `Citizen ${normalized.slice(-4)}`,
      email: `wa-${normalized}@civiq.in`,
      phone: normalized,
      password: Math.random().toString(36).slice(-16),
      role: 'citizen',
      isVerified: true,
      location: { city: 'Bhopal' },
    });
  }

  return user;
}

// Helper: Generate WhatsApp reply text
function generateReply(complaint, aiResult) {
  const typeLabel = complaint.issueType.replace(/_/g, ' ');
  return `✅ *Complaint Registered!*\n\n` +
    `🆔 *ID:* ${complaint.complaintId}\n` +
    `📋 *Type:* ${typeLabel}\n` +
    `⚠️ *Severity:* ${aiResult.severity}/10\n` +
    `🏢 *Department:* ${aiResult.suggestedDepartment || 'Auto-assigned'}\n` +
    `⏱ *Est. Resolution:* ${getEstimate(aiResult.severity)}\n\n` +
    `_Track your complaint:_ https://civiq.in/complaint/${complaint._id}\n` +
    `_Powered by CIVFIX_ 🛡️`;
}

function getEstimate(severity) {
  if (severity >= 8) return '24-48 hours (urgent)';
  if (severity >= 6) return '2-4 days';
  return '5-7 days';
}

// Helper: Get user-friendly error message
function getErrorMessage(error) {
  if (error.message?.includes('duplicate')) return 'This issue has already been reported nearby. Your report has been merged.';
  if (error.message?.includes('validation')) return 'Please provide a clearer description of the issue.';
  return 'Sorry, we couldn\'t process your complaint. Please try again.';
}

/**
 * POST /api/whatsapp/incoming
 *
 * Twilio Format (multipart/form-data or x-www-form-urlencoded):
 *   - Body: The text message
 *   - From: sender's WhatsApp number (e.g., whatsapp:+919876543210)
 *   - MediaUrl0: URL of attached image (optional)
 *   - NumMedia: number of media attachments
 *
 * Generic JSON Format:
 *   { "phone": "919876543210", "text": "garbage pile near school", "name": "Rahul" }
 */
router.post('/incoming', async (req, res) => {
  try {
    let phoneNumber, messageText, imageUrl, userName;

    // ── Detect format ──────────────────────────────────────────────────
    if (req.body.From && req.body.From.includes('whatsapp:')) {
      // Twilio format
      phoneNumber = req.body.From.replace('whatsapp:', '');
      messageText = req.body.Body || '';
      userName = req.body.ProfileName || 'WhatsApp User';

      // Check for attached image
      const numMedia = parseInt(req.body.NumMedia) || 0;
      if (numMedia > 0 && req.body.MediaUrl0) {
        imageUrl = req.body.MediaUrl0;
      }
    } else if (req.body.phone && req.body.text) {
      // Generic JSON format
      phoneNumber = req.body.phone;
      messageText = req.body.text;
      imageUrl = req.body.imageUrl || '';
      userName = req.body.name || 'WhatsApp User';
    } else {
      // Unknown format — try best effort
      phoneNumber = req.body.From || req.body.phone || '';
      messageText = req.body.Body || req.body.text || '';
      imageUrl = req.body.MediaUrl0 || req.body.imageUrl || '';
      userName = req.body.ProfileName || req.body.name || 'WhatsApp User';
    }

    if (!phoneNumber || !messageText) {
      return res.json({
        reply: 'Please send a description of the civic issue. Example: "Large pothole on MG Road near the bus stop"',
      });
    }

    // ── Find or create user ──────────────────────────────────────────────
    const user = await findOrCreateWhatsAppUser(phoneNumber, userName);

    // ── Classify with our offline keyword classifier ─────────────────────
    const aiResult = classifyText(messageText, null);

    // ── Match department ──────────────────────────────────────────────────
    let matchedDept = null;
    if (aiResult.suggestedDepartment) {
      matchedDept = await Department.findOne({
        handlesIssueTypes: aiResult.category,
      });
    }

    // ── Create complaint ──────────────────────────────────────────────────
    const complaint = new Complaint({
      title: aiResult.aiTitle || messageText.substring(0, 80),
      description: messageText,
      issueType: aiResult.category,
      category: aiResult.category,
      severity: aiResult.severity,
      status: 'pending',
      media: {
        beforeImages: imageUrl ? [{ url: imageUrl, publicId: `wa-${Date.now()}`, uploadedAt: new Date() }] : [],
        afterImages: [],
        videos: [],
      },
      location: {
        address: '',
        ward: '',
        city: 'Bhopal',
        coordinates: {
          type: 'Point',
          coordinates: [77.4126, 23.2599],
        },
      },
      aiAnalysis: {
        detectedCategory: aiResult.category,
        confidenceScore: aiResult.confidence,
        severityReason: aiResult.severityReason,
        estimatedAge: aiResult.estimatedAge,
        analyzedAt: new Date(),
      },
      reportedBy: user._id,
      assignedTo: matchedDept ? matchedDept._id : undefined,
      citizenTrustScoreAtReport: user.trustScore,
      timeline: [
        {
          action: 'reported',
          performedBy: user._id,
          timestamp: new Date(),
          note: `Complaint submitted via WhatsApp by ${userName}`,
        },
        {
          action: 'ai_analyzed',
          timestamp: new Date(),
          note: `AI (keyword) classified as ${aiResult.category} with severity ${aiResult.severity}/10`,
        },
      ],
    });

    complaint.priorityScore = calculatePriorityScore(complaint);
    await complaint.save();

    // ── Check for duplicates ─────────────────────────────────────────────
    const duplicate = await findDuplicate(complaint);
    if (duplicate) {
      await mergeDuplicate(duplicate, complaint);
    }

    // ── Update user stats ────────────────────────────────────────────────
    user.totalReports += 1;
    await user.save({ validateBeforeSave: false });

    // ── Emit real-time event ──────────────────────────────────────────────
    if (req.app.get('io')) {
      req.app.get('io').emit('complaint:new', {
        complaint: duplicate || complaint,
        isDuplicate: !!duplicate,
        source: 'whatsapp',
      });
    }

    // ── Log ───────────────────────────────────────────────────────────────
    console.log(`[WhatsApp] Complaint ${complaint.complaintId} from ${userName} (${phoneNumber})`);

    // ── Return WhatsApp reply ─────────────────────────────────────────────
    const replyText = duplicate
      ? `🔗 *Duplicate merged!*\n\nYour report matches an existing issue nearby. It has been merged with:\n🆔 *${duplicate.complaintId}*\n\nMore reports = faster resolution!\n\n_Track it:_ https://civiq.in/complaint/${duplicate._id}`
      : generateReply(complaint, aiResult);

    res.json({ reply: replyText, complaintId: complaint.complaintId, isDuplicate: !!duplicate });

  } catch (error) {
    console.error('[WhatsApp] Error:', error.message);
    res.json({ reply: getErrorMessage(error) });
  }
});

/**
 * GET /api/whatsapp/status
 * Health check for WhatsApp bot integration.
 */
router.get('/status', (req, res) => {
  res.json({
    success: true,
    active: true,
    service: 'CIVFIX WhatsApp Bot',
    version: '1.0.0',
    supportedFormats: ['Twilio', 'Generic JSON'],
    webhookUrl: '/api/whatsapp/incoming',
  });
});

module.exports = router;