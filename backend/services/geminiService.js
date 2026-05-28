const { getGeminiModel } = require('../config/gemini');
const fs = require('fs');
const path = require('path');

// ─── Image Loader ─────────────────────────────────────────────────────────────
// Accepts either a local disk path OR an http/https URL.
// Returns { mimeType, data } (base64) or null on failure.
async function loadImageAsBase64(imageSource) {
  if (!imageSource) return null;

  // ── Local file path ──────────────────────────────────────────────────────────
  if (!imageSource.startsWith('http')) {
    try {
      if (fs.existsSync(imageSource)) {
        const buffer = fs.readFileSync(imageSource);
        const ext = path.extname(imageSource).toLowerCase().replace('.', '');
        const mimeMap = {
          jpg: 'image/jpeg',
          jpeg: 'image/jpeg',
          png: 'image/png',
          webp: 'image/webp',
        };
        const mimeType = mimeMap[ext] || 'image/jpeg';
        console.log(`[Gemini] Loaded local image: ${imageSource} (${(buffer.length / 1024).toFixed(1)} KB)`);
        return { mimeType, data: buffer.toString('base64') };
      } else {
        console.warn(`[Gemini] Local file not found: ${imageSource}`);
      }
    } catch (err) {
      console.error('[Gemini] Failed to read local file:', err.message);
    }
    return null;
  }

  // ── Remote URL ───────────────────────────────────────────────────────────────
  try {
    const response = await fetch(imageSource, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`HTTP ${response.status} fetching ${imageSource}`);
    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = response.headers.get('content-type')?.split(';')[0] || 'image/jpeg';
    console.log(`[Gemini] Fetched remote image: ${imageSource} (${(arrayBuffer.byteLength / 1024).toFixed(1)} KB)`);
    return { mimeType, data: base64 };
  } catch (err) {
    console.error('[Gemini] Failed to fetch remote image:', err.message);
    return null;
  }
}

// ─── classifyImage ────────────────────────────────────────────────────────────
async function classifyImage(imageSource, description = '') {
  try {
    const model = getGeminiModel();
    const hasImage = Boolean(imageSource);

    const prompt = `You are CIVFIX's AI for analyzing civic infrastructure issues in Indian cities.
${hasImage
  ? `TASK: Carefully examine the image provided. Identify and analyze the civic problem shown.
Image Analysis — look for:
  • Physical damage: cracks, potholes, broken surfaces, collapsed structures
  • Waste/hygiene: garbage piles, sewage, open drains, stagnant water
  • Utilities: broken streetlights, damaged poles, exposed wiring
  • Encroachments or illegal dumping
  • Signs of age: rust, moss, weathering, discoloration
  • Hazard potential: proximity to road, foot traffic, water sources`
  : `TASK: Analyze the civic issue based on the user description only (no image provided).`}
${description ? `User description: "${description}"` : '(No description provided)'}

Respond with ONLY valid JSON — no markdown, no backticks, no extra text:
{
  "category": "<one of: pothole, garbage, water_leak, broken_light, damaged_road, open_drain, encroachment, sewage, tree_fallen, illegal_dumping, footpath_damage, other>",
  "severity": <integer 1-10: 1-3 minor, 4-6 moderate, 7-8 major hazard, 9-10 emergency>,
  "severityReason": "<concise visual evidence for the severity score, max 25 words>",
  "estimatedAge": "<one of: 'Fresh (< 24 hours)', 'Recent (1-7 days)', 'Moderate (1-4 weeks)', 'Old (1-3 months)', 'Chronic (3+ months)', 'Unknown'>",
  "confidence": <float 0.0-1.0 reflecting certainty of analysis>,
  "suggestedDepartment": "<e.g. PWD Roads, Sanitation Dept, Water Works, Electricity Board, Municipal Corporation>",
  "urgencyLevel": "<'critical' for 9-10, 'high' for 7-8, 'medium' for 4-6, 'low' for 1-3>",
  "aiTitle": "<specific, descriptive title under 10 words>",
  "issueDetails": "<2-3 sentences describing what is visible/reported and why it matters>",
  "safetyRisk": "<'immediate' if risk to life/limb, 'moderate' if injury possible, 'low' if nuisance only, 'none'>",
  "affectedArea": "<estimated scope, e.g. '3-meter pothole', 'entire lane blocked', 'single streetlight', '50m stretch of road'>"
}
If the image clearly shows NO civic issue, return: { "error": "No civic issue detected" }`;

    const imageData = await loadImageAsBase64(imageSource);

    let result;
    if (imageData) {
      result = await model.generateContent([
        prompt,
        { inlineData: { mimeType: imageData.mimeType, data: imageData.data } },
      ]);
    } else {
      console.warn('[Gemini] classifyImage: No image available — analyzing description only.');
      result = await model.generateContent([prompt]);
    }

    const rawText = result.response.text();
    console.log('[Gemini] Raw response:', rawText.substring(0, 300));

    const cleaned = rawText
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();

    const parsed = JSON.parse(cleaned);

    if (parsed.error) {
      return {
        category: 'other',
        severity: 3,
        severityReason: 'No specific civic issue detected in image',
        estimatedAge: 'Unknown',
        confidence: 0.2,
        suggestedDepartment: 'General',
        urgencyLevel: 'low',
        aiTitle: description ? description.substring(0, 50) : 'Reported civic issue',
        issueDetails: description || 'No visible civic issue found.',
        safetyRisk: 'none',
        affectedArea: 'Unknown',
      };
    }

    return {
      category:            parsed.category            || 'other',
      severity:            Math.min(10, Math.max(1, parseInt(parsed.severity) || 5)),
      severityReason:      parsed.severityReason      || 'AI analysis completed',
      estimatedAge:        parsed.estimatedAge        || 'Unknown',
      confidence:          Math.min(1, Math.max(0, parseFloat(parsed.confidence) || 0.5)),
      suggestedDepartment: parsed.suggestedDepartment || 'General',
      urgencyLevel:        parsed.urgencyLevel        || 'medium',
      aiTitle:             parsed.aiTitle             || 'Civic issue detected',
      issueDetails:        parsed.issueDetails        || '',
      safetyRisk:          parsed.safetyRisk          || 'low',
      affectedArea:        parsed.affectedArea        || 'Unknown',
    };

  } catch (error) {
    const isQuota   = error.message?.includes('429') || error.message?.includes('quota');
    const isMissing = error.message?.includes('404');

    if (isQuota) {
      console.error('[Gemini] classifyImage: ⚠️  Quota exceeded — try again in a minute.');
    } else if (isMissing) {
      console.error('[Gemini] classifyImage: ❌ Model not found — check GEMINI_MODEL in .env');
    } else {
      console.error('[Gemini] classifyImage error:', error.message);
    }

    return {
      category:            'other',
      severity:            5,
      severityReason:      isQuota ? 'AI quota exceeded — manual review needed' : 'AI unavailable — manual review needed',
      estimatedAge:        'Unknown',
      confidence:          0,
      suggestedDepartment: 'General',
      urgencyLevel:        'medium',
      aiTitle:             description ? description.substring(0, 50) : 'Reported civic issue',
      issueDetails:        description || '',
      safetyRisk:          'low',
      affectedArea:        'Unknown',
    };
  }
}

// ─── verifyResolution ─────────────────────────────────────────────────────────
async function verifyResolution(beforeImageUrl, afterImageUrl) {
  try {
    const model = getGeminiModel();

    const prompt = `You are CIVFIX's AI verification system.
Compare the BEFORE image (first) showing a civic issue with the AFTER image (second) showing the current state.
Determine if the civic issue has been resolved.

Analyze:
  • Has the physical problem been repaired or removed?
  • Are there any remaining traces of the original issue?
  • Does the AFTER image look genuinely fixed vs. just covered up?

Return ONLY valid JSON:
{
  "isResolved": <true or false>,
  "confidence": <float 0.0-1.0>,
  "verdict": "<'fixed', 'partially_fixed', or 'not_fixed'>",
  "explanation": "<what visually changed between before and after, 2-3 sentences>",
  "remainingIssues": "<describe lingering problems, or empty string if fully resolved>"
}`;

    const images = [];
    for (const src of [beforeImageUrl, afterImageUrl]) {
      const imgData = await loadImageAsBase64(src);
      if (imgData) images.push({ inlineData: imgData });
    }

    if (images.length < 2) {
      return {
        isResolved: false,
        confidence: 0,
        verdict: 'not_fixed',
        explanation: 'Insufficient images for verification',
        remainingIssues: 'Could not compare before/after images',
      };
    }

    const result = await model.generateContent([prompt, ...images]);
    const rawText = result.response.text();
    const cleaned = rawText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const parsed = JSON.parse(cleaned);

    return {
      isResolved:      Boolean(parsed.isResolved),
      confidence:      Math.min(1, Math.max(0, parseFloat(parsed.confidence) || 0)),
      verdict:         parsed.verdict         || 'not_fixed',
      explanation:     parsed.explanation     || 'Verification completed',
      remainingIssues: parsed.remainingIssues || '',
    };
  } catch (error) {
    console.error('[Gemini] verifyResolution error:', error.message);
    return {
      isResolved:      false,
      confidence:      0,
      verdict:         'not_fixed',
      explanation:     'AI verification unavailable — manual review needed',
      remainingIssues: 'Verification system error',
    };
  }
}

// ─── analyzeSentiment ─────────────────────────────────────────────────────────
async function analyzeSentiment(description) {
  try {
    const model = getGeminiModel();

    const prompt = `Analyze this civic complaint for urgency, sentiment, and impact.
Text: "${description}"

Return ONLY valid JSON:
{
  "urgency": "<'high', 'medium', or 'low'>",
  "sentiment": "<'angry', 'concerned', 'neutral', or 'appreciative'>",
  "keywords": ["<relevant issue keywords, max 5>"],
  "estimatedImpactedPeople": <integer estimate of how many people are affected>
}`;

    const result = await model.generateContent(prompt);
    const rawText = result.response.text();
    const cleaned = rawText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const parsed = JSON.parse(cleaned);

    return {
      urgency:                  parsed.urgency                  || 'medium',
      sentiment:                parsed.sentiment                || 'neutral',
      keywords:                 Array.isArray(parsed.keywords) ? parsed.keywords : [],
      estimatedImpactedPeople:  parseInt(parsed.estimatedImpactedPeople) || 100,
    };
  } catch (error) {
    console.error('[Gemini] analyzeSentiment error:', error.message);
    return {
      urgency:                 'medium',
      sentiment:               'neutral',
      keywords:                [],
      estimatedImpactedPeople: 100,
    };
  }
}

module.exports = { classifyImage, verifyResolution, analyzeSentiment };
