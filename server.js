const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const multer = require("multer");
const path = require("path");
const { GoogleGenAI } = require("@google/genai");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const publicDirectory = path.join(__dirname, "public");

app.use(cors());
app.use(express.json());
app.use(express.static(publicDirectory));

const upload = multer({
storage: multer.memoryStorage(),
limits: {
fileSize: 4 * 1024 * 1024
}
});

const ai = process.env.GEMINI_API_KEY
   ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
   : null;

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Server Health Check
app.get("/api/health", (req, res) => {
res.json({
message: "MediNexa AI server is running!"
});
});

// AI Health Assistant
app.post("/api/chat", async (req, res) => {
try {
const { question } = req.body || {};

    if (typeof question !== "string" || !question.trim()) {
        return res.status(400).json({
            error: "Please enter a question."
        });
    }

    if (!ai) {
        return res.status(503).json({
            error: "AI service is not configured. Set GEMINI_API_KEY in the deployment environment."
        });
    }

    const response = await ai.models.generateContent({
        model: MODEL,
        contents: `You are MediNexa AI, an educational health information assistant.

Explain health topics in simple language.
Do not diagnose diseases or prescribe medicines.
Never recommend changing prescribed medication.
Encourage users to consult qualified healthcare professionals.

User question: ${question}`
});

    res.json({
        answer: response.text
    });

} catch (error) {
    console.error("Gemini Error:", error);

    res.status(500).json({
        error: "AI service is temporarily unavailable."
    });
}

});

// Medical Report Analyzer
app.post(
"/api/analyze-report",
upload.single("report"),
async (req, res) => {
try {
if (!req.file) {
return res.status(400).json({
error: "Please upload a medical report."
});
}

if (!ai) {
    return res.status(503).json({
        error: "AI service is not configured. Set GEMINI_API_KEY in the deployment environment."
    });
}

        const allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png"
        ];

        if (!allowedTypes.includes(req.file.mimetype)) {
            return res.status(400).json({
                error: "Only PDF, JPG and PNG files are allowed."
            });
        }

        const response = await ai.models.generateContent({
            model: MODEL,
            contents: [
                {
                    inlineData: {
                        mimeType: req.file.mimetype,
                        data: req.file.buffer.toString("base64")
                    }
                },
                {
                    text: `Explain this medical report in simple language.

Identify values outside the laboratory reference ranges, if visible.
Explain medical terms.
Do not diagnose diseases or prescribe treatment.
Mention that a qualified healthcare professional must interpret the results.`
}
]
});

        res.json({
            analysis: response.text
        });

    } catch (error) {
        console.error("Report Error:", error);

        res.status(500).json({
            error: "Could not analyze the report."
        });
    }
}

);

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`MediNexa AI running at http://localhost:${PORT}`);
    });
}

module.exports = app;