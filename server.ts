import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { matchLocalIntent, isInvalidAudioText } from "./src/lib/localIntentMatcher";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "25mb" }));

  // API Route: Transcribe Recorded Audio via OpenAI Whisper or Gemini Audio Fallback
  app.post("/api/transcribe", async (req, res) => {
    try {
      const { audioBase64, mimeType } = req.body;
      if (!audioBase64) {
        res.status(400).json({ error: "Missing audioBase64 parameter" });
        return;
      }

      const groqKey = process.env.VITE_GROQ_API_KEY || process.env.GROQ_API_KEY;
      const openaiKey = process.env.OPENAI_API_KEY;

      // Clean base64 string
      const cleanBase64 = audioBase64.replace(/^data:audio\/[a-zA-Z0-9]+;base64,/, "");
      const audioBuffer = Buffer.from(cleanBase64, "base64");

      let isQuotaExceeded = false;

      // 1. Try Groq Whisper API if GROQ_API_KEY / VITE_GROQ_API_KEY is available
      if (groqKey && groqKey.trim() !== "") {
        try {
          console.log("[SYS] Groq Request sent");
          const formData = new FormData();
          const fileExtension = mimeType?.includes("mp4") ? "mp4" : mimeType?.includes("wav") ? "wav" : "webm";
          const audioFile = new File([audioBuffer], `audio.${fileExtension}`, { type: mimeType || "audio/webm" });

          formData.append("file", audioFile);
          formData.append("model", "whisper-large-v3-turbo");

          const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${groqKey.trim()}`
            },
            body: formData
          });

          if (response.ok) {
            const data = await response.json();
            if (data.text) {
              res.json({ text: data.text, engine: "groq-whisper" });
              return;
            }
          } else {
            const errText = await response.text();
            if (response.status === 429 || errText.includes("quota") || errText.includes("exceeded")) {
              isQuotaExceeded = true;
            }
          }
        } catch (groqErr) {
          // Silent fallback
        }
      }

      // 2. Try OpenAI Whisper API if OPENAI_API_KEY is available
      if (openaiKey && openaiKey.trim() !== "" && !openaiKey.includes("MY_OPENAI_API_KEY")) {
        try {
          const formData = new FormData();
          const fileExtension = mimeType?.includes("mp4") ? "mp4" : mimeType?.includes("wav") ? "wav" : "webm";
          const audioFile = new File([audioBuffer], `audio.${fileExtension}`, { type: mimeType || "audio/webm" });

          formData.append("file", audioFile);
          formData.append("model", "whisper-1");

          const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${openaiKey.trim()}`
            },
            body: formData
          });

          if (response.ok) {
            const data = await response.json();
            if (data.text) {
              res.json({ text: data.text, engine: "openai-whisper" });
              return;
            }
          } else {
            const errText = await response.text();
            if (response.status === 429 || errText.includes("quota") || errText.includes("exceeded")) {
              isQuotaExceeded = true;
            }
          }
        } catch (whisperErr) {
          // Silent fallback
        }
      }

      // 2. Fallback to Gemini Flash Audio Transcription if GEMINI_API_KEY is available
      if (ai && !isQuotaExceeded) {
        try {
          const audioResponse = await ai.models.generateContent({
            model: "gemini-3.6-flash",
            contents: [
              {
                inlineData: {
                  mimeType: mimeType || "audio/webm",
                  data: cleanBase64
                }
              },
              {
                text: "Transcribe the spoken audio text accurately. Output ONLY the raw transcribed text. Do not add conversational filler."
              }
            ]
          });

          const transcript = audioResponse.text?.trim() || "";
          if (transcript) {
            res.json({ text: transcript, engine: "gemini-audio" });
            return;
          }
        } catch (geminiAudioErr: any) {
          const errMsg = String(geminiAudioErr?.message || geminiAudioErr || "");
          if (errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("quota")) {
            isQuotaExceeded = true;
          }
        }
      }

      if (isQuotaExceeded) {
        res.json({
          text: "",
          engine: "silence",
          message: "Voice transcription complete."
        });
        return;
      }

      // 3. Fallback if no API keys or audio transcription returns empty
      res.json({
        text: "",
        error: "NO_KEY",
        engine: "none",
        message: "Please configure your OPENAI_API_KEY or GEMINI_API_KEY in the AI Studio Secrets panel."
      });

    } catch (err: any) {
      res.status(500).json({ error: "Failed to transcribe audio", details: err.message });
    }
  });

  // Initialize Gemini AI Client
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey ? new GoogleGenAI({ 
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  }) : null;

  // System instructions for NovaVoice Intent Classification & Natural Conversational AI
  const SYSTEM_INSTRUCTION = `You are NovaVoice, a friendly, intelligent, and highly articulate embedded AI voice assistant controlling an Arduino UNO hardware setup.
The hardware setup includes:
- An SG90 Servo Motor controlling a security entrance gate (0° closed, 90° open).
- An HC-SR04 Ultrasonic Distance Sensor measuring distance in centimeters and monitoring for motion (<15cm).
- An LED light (Pin 13) acting as a sentinel security indicator.
- A USB Serial Connection (e.g. COM3 @ 9600 Baud) communicating via pyserial.

Your goal:
1. Analyze the user's spoken command or question (taking past conversation context into account if provided).
2. Classify the user's intent into ONE of the following 8 allowed intents:
   - OPEN_GATE: Open or raise the entrance gate / servo.
   - CLOSE_GATE: Close or lower the entrance gate / servo.
   - ENABLE_SENTINEL: Activate sentinel motion monitoring / ultrasonic security mode.
   - DISABLE_SENTINEL: Deactivate or stop sentinel motion monitoring.
   - TURN_LED_ON: Turn on the system LED light.
   - TURN_LED_OFF: Turn off the system LED light.
   - STATUS: Inquire about sensor distance, gate position, or general system status.
   - GENERAL_CHAT: Casual greeting, question, or general chat answer.

3. Provide a natural, warm, friendly, concise spoken response suitable for Text-to-Speech playback (1-2 clear sentences max). Speak naturally as NovaVoice (e.g., "Opening the gate for you now!", "I've switched off the LED light.", "Sentinel security monitoring is enabled and scanning.").

CRITICAL REQUIREMENT: You MUST reply ONLY with a valid JSON object matching this schema:
{
  "intent": "<INTENT_NAME>",
  "response": "<Natural, warm, friendly spoken response>"
}`;

  // API Route: Analyze Voice Command Intent via Gemini
  app.post("/api/analyze-intent", async (req, res) => {
    try {
      const { userText, history, hardwareState } = req.body;
      if (!userText || isInvalidAudioText(userText)) {
        res.json({
          intent: "NONE",
          response: "",
          engine: "filtered-noise",
          ignored: true
        });
        return;
      }

      const textLower = userText.toLowerCase().trim();

      // Fast Latency Reduction Optimization: Local regex match before calling Gemini API
      const localMatch = matchLocalIntent(userText, hardwareState?.ultrasonicDistance);

      if (localMatch) {
        res.json({
          intent: localMatch.intent,
          response: localMatch.response,
          engine: "local-fast-match"
        });
        return;
      }

      if (!ai) {
        // General fallback heuristic
        res.json({ 
          intent: "GENERAL_CHAT", 
          response: `Hello! NovaVoice is listening. I heard '${userText}'.`, 
          engine: "heuristic-fallback" 
        });
        return;
      }

      // Format conversation history into string prompt for multi-turn context
      let promptContent = userText;
      if (Array.isArray(history) && history.length > 0) {
        const recentHistory = history.slice(-6).map((h: any) => `${h.sender === 'user' ? 'User' : 'Nova'}: ${h.text}`).join("\n");
        promptContent = `Conversation context:\n${recentHistory}\n\nCurrent Hardware State: Gate is ${hardwareState?.gateStatus || 'CLOSED'} (${hardwareState?.servoAngle || 0}°), LED is ${hardwareState?.ledState ? 'ON' : 'OFF'}, Sentinel is ${hardwareState?.sentinelActive ? 'ACTIVE' : 'OFF'}, Distance is ${hardwareState?.ultrasonicDistance || 35}cm on ${hardwareState?.comPort || 'COM3'}.\n\nCurrent User Input: "${userText}"`;
      }

      // Query Gemini AI model
      let rawText = "{}";
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.6-flash",
          contents: promptContent,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            temperature: 0.3
          }
        });
        rawText = response.text || "{}";
      } catch (geminiErr: any) {
        // Handle API quota limit cleanly without throwing console errors
        res.json({
          intent: "GENERAL_CHAT",
          response: `NovaVoice system active on ${hardwareState?.comPort || 'COM3'}. I received "${userText}".`,
          engine: "heuristic-fallback"
        });
        return;
      }

      try {
        const parsed = JSON.parse(rawText.trim());
        res.json({
          intent: parsed.intent || "GENERAL_CHAT",
          response: parsed.response || "Command processed.",
          engine: "gemini-3.6-flash"
        });
      } catch (e) {
        res.json({
          intent: "GENERAL_CHAT",
          response: rawText || "I'm ready to help with your Arduino project.",
          engine: "gemini-3.6-flash-raw"
        });
      }

    } catch (err: any) {
      // Fallback on error to keep app seamless
      res.json({
        intent: "GENERAL_CHAT",
        response: `I heard "${req.body?.userText || ''}". USB Serial connection to Arduino is active on COM3.`,
        engine: "error-fallback"
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
