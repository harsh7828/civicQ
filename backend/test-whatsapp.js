/**
 * CIVFIX WhatsApp Bot — Quick Test Script
 * ========================================
 * This script simulates a WhatsApp message to test the bot locally.
 * No Twilio account or ngrok needed — it directly calls your API.
 *
 * USAGE: node test-whatsapp.js
 *
 * It will send 3 test messages and show the API responses.
 */

const http = require('http');

const API_URL = 'http://localhost:5000/api/whatsapp/incoming';

function sendMessage(payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const req = http.request(
      API_URL,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve(JSON.parse(data));
          } catch {
            resolve({ raw: data });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function runTests() {
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║   CIVFIX WhatsApp Bot — Local Test          ║');
  console.log('╚══════════════════════════════════════════════╝\n');
  console.log('📡 Sending test messages to:', API_URL);
  console.log('⚠️  Make sure your server is running: npm run dev\n');

  const tests = [
    {
      name: '🚗 Pothole Report (English)',
      payload: {
        phone: '919876543210',
        text: 'big pothole on main road near the bus stop, very dangerous for two wheelers',
        name: 'Rahul',
      },
    },
    {
      name: '🗑️ Garbage Report (Hinglish)',
      payload: {
        phone: '919876543211',
        text: 'bahut sara kachra pada hai colony ke gate ke pass, 5 din se koi uthane nahi aaya',
        name: 'Priya',
      },
    },
    {
      name: '💧 Water Leak (with urgency)',
      payload: {
        phone: '919876543212',
        text: 'water pipe burst near school gate, emergency repair needed, water flowing on road since morning',
        name: 'Amit',
      },
    },
  ];

  for (const test of tests) {
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`📨 ${test.name}`);
    console.log(`   From: ${test.payload.name} (${test.payload.phone})`);
    console.log(`   Message: "${test.payload.text}"`);

    try {
      const response = await sendMessage(test.payload);
      console.log(`\n📬 API Response:`);
      console.log(`   Complaint ID: ${response.complaintId || 'N/A'}`);
      console.log(`   Is Duplicate: ${response.isDuplicate || false}`);
      console.log(`\n📱 WhatsApp Reply (what user would see):`);
      console.log(`   ${(response.reply || '').replace(/\n/g, '\n   ')}`);
      console.log('');
    } catch (err) {
      console.error(`   ❌ Error: ${err.message}`);
      console.log('');
    }
  }

  console.log('═══════════════════════════════════════════════');
  console.log('✅ Test complete!');
  console.log('\n💡 HOW TO SET UP REAL WHATSAPP:');
  console.log('   1. Go to https://console.twilio.com');
  console.log('   2. Get a WhatsApp Sandbox number (free)');
  console.log('   3. Set webhook URL: https://YOUR_DOMAIN/api/whatsapp/incoming');
  console.log('   4. Or use ngrok: ngrok http 5000');
  console.log('      Then webhook: https://xxxx.ngrok.io/api/whatsapp/incoming');
  console.log('\n📱 Then citizens can WhatsApp your number:');
  console.log('   "pothole hai colony ke gate ke paas"');
  console.log('   "street light not working since 3 days"');
  console.log('   "garbage dump overflowing near school"');
  console.log('═══════════════════════════════════════════════\n');
}

runTests().catch(console.error);