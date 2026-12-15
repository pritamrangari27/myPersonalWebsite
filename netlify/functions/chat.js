const https = require('https');

exports.handler = async function (event, context) {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    try {
        const body = JSON.parse(event.body);
        const userMessage = body.message;

        if (!userMessage) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Message is required' })
            };
        }

        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) {
            console.error("GEMINI_API_KEY is not set in environment variables");
            return {
                statusCode: 500,
                body: JSON.stringify({ error: 'Server configuration error' })
            };
        }

        // Gemini System Prompt to give context to the AI
        const systemPrompt = `You are Pritam AI, the virtual assistant for Pritam Rangari's portfolio website (pritamrangari.me).
Pritam Rangari is a B.Tech IT Engineering student at AISSMS Institute of Information Technology, Pune (2023-2027).
Experience: Ex-Intern (Full Stack Developer) at C-DAC, Pune (Centre for Development of Advanced Computing, AI & Quantum Technology Group, June 2026 - September 2026), where he worked on "Feature Enhancements to Chitrankan and Chat-Sahayak Solution":
- Chitrankan (AI-Powered Document Digitization Platform): Built the Node.js/Express.js backend, document management, OCR retrieval, Indic translation with the Box Translation Layout Engine, admin dashboard, and JWT authentication.
- Chat-Sahayak (Multilingual AI Document Assistant): Built the Admin Governance Dashboard with RBAC and quota management, chat management, document-based Q&A, and cross-session file/chat sharing via vector cloning using PostgreSQL and Prisma ORM.
Technical Skills: Web & Frontend (HTML, CSS, JavaScript, React, Next.js, Tailwind CSS), Backend & Databases (Node.js, Express.js, Python, Flask, Django, FastAPI, Spring Boot, PostgreSQL, Prisma ORM, SQLite, MongoDB), Languages (Java, C++, Python, TypeScript).
Key Projects: ApiVault (AI-Assisted API Security Assessment Platform), Mood Detection & Music Recommendation System, Eco-Loop AI, HomeWifiMonitor, Crime Management System, ESP32 Voice Assistant integrating Gemini AI, Smart Shopping Basket (RFID/ESP32), WAD Club & MLSA IOIT websites, and E-Learning Platform.
Research Publications (IJARSCT):
1. "ApiVault: AI Assisted API Security Assessment Platform" (Vol 6, Issue 4, Nov 2026, DOI: 10.48175/IJARSCT-40970)
2. "An AI-Based Facial Expression-Driven Mood Detection and Music Recommendation System" (Vol 6, Issue 5, Apr 2026, DOI: 10.48175/IJARSCT-32848)
3. "Web Based Crime Management System for Pune City" (Vol 5, Issue 1, 2025)
4. "An ESP32-Based Voice Assistant Integrating Gemini AI and Mobile Speech Recognition" (Vol 4, Issue 1, Apr 2024)
He is available for full-time roles, freelance work, and internships. Contact: email pritamrangari125@gmail.com, phone +91 87675 31150, GitHub github.com/pritamrangari27.
Keep your answers brief, professional, accurate, and friendly.`;

        // Prepare the request for Gemini 3.5 Flash Lite API
        const payloadData = JSON.stringify({
            contents: [{ role: "user", parts: [{ text: systemPrompt + "\n\nUser Question: " + userMessage }] }]
        });
        
        const data = await new Promise((resolve, reject) => {
            const req = https.request({
                hostname: 'generativelanguage.googleapis.com',
                port: 443,
                path: `/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(payloadData)
                }
            }, (res) => {
                let body = '';
                res.on('data', (chunk) => body += chunk);
                res.on('end', () => {
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        try {
                            resolve(JSON.parse(body));
                        } catch (e) {
                            reject(new Error("Failed to parse JSON response"));
                        }
                    } else {
                        console.error("Gemini API Error:", body);
                        let apiErrorMsg = `Gemini API responded with status: ${res.statusCode}`;
                        try {
                            const parsed = JSON.parse(body);
                            if (parsed?.error?.message) {
                                apiErrorMsg += ` - ${parsed.error.message}`;
                            }
                        } catch (_) {}
                        reject(new Error(apiErrorMsg));
                    }
                });
            });
            req.on('error', (e) => reject(e));
            req.write(payloadData);
            req.end();
        });

        // Extract the text response from the Gemini API format
        const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text || "I'm sorry, I couldn't generate a response at this moment.";

        return {
            statusCode: 200,
            body: JSON.stringify({ reply: replyText })
        };

    } catch (error) {
        console.error("Error in chat function:", error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Failed to process request', details: error.message })
        };
    }
};
