import OpenAI from "openai";
import { env } from "../config/env.js";

const TOPIC_CONCEPTS = {
  "Generative AI": ["prompt design", "RAG", "tokens", "evaluation", "safety"],
  JavaScript: ["closures", "async flow", "prototypes", "DOM", "performance"],
  MongoDB: ["schema design", "indexes", "aggregation", "transactions", "replication"]
};

function normalizeTopic(topic) {
  return topic?.trim() || "General Software Engineering";
}

function fallbackQuestions(topic, difficulty) {
  const concepts = TOPIC_CONCEPTS[topic] ?? [
    "fundamentals",
    "trade-offs",
    "debugging",
    "architecture",
    "best practices"
  ];

  return concepts.slice(0, 5).map((concept, index) => ({
    prompt: `(${difficulty}) In ${topic}, how would you explain ${concept}, and what practical example would you use?`
  }));
}

function fallbackGuidance(topic, question) {
  return [
    `Start by defining the core concept in your own words for ${topic}.`,
    "Mention a real use case, then describe one trade-off or failure mode.",
    "Close with how you would validate, test, or monitor your approach.",
    `For this question, pay special attention to: ${question.replace(/[?!.]+$/, "").slice(0, 90)}.`
  ].join("\n");
}

function fallbackGrade({ answer }) {
  const len = answer.trim().length;
  const score = len > 500 ? 7 : len > 200 ? 6 : len > 60 ? 5 : 4;
  return {
    score,
    summary:
      "Offline rubric only. Configure OPENAI_API_KEY on the server for interview-style feedback from the model.",
    strengths:
      len > 120
        ? "Your answer has enough length to discuss trade-offs and examples."
        : "You captured a written attempt that you can iterate on.",
    improvements:
      "Tighten structure: situation, approach, trade-offs, validation. Add one concrete metric or failure mode you would watch."
  };
}

function parseGradeJson(content) {
  const cleaned = content.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  const parsed = JSON.parse(cleaned);
  const score = Number(parsed.score);

  if (!Number.isFinite(score)) {
    throw new Error("AI grade response did not include a numeric score.");
  }

  const rounded = Math.round(score);
  if (rounded < 1 || rounded > 10) {
    throw new Error("AI grade score must be between 1 and 10.");
  }

  return {
    score: rounded,
    strengths: String(parsed.strengths ?? "").trim(),
    improvements: String(parsed.improvements ?? "").trim(),
    summary: String(parsed.summary ?? parsed.overall ?? "").trim()
  };
}

function parseJsonArray(content) {
  const cleaned = content.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  const parsed = JSON.parse(cleaned);

  if (!Array.isArray(parsed) || parsed.length !== 5) {
    throw new Error("AI response did not contain exactly 5 questions.");
  }

  return parsed.map((item) => ({
    prompt: String(item.prompt ?? item.question ?? "").trim()
  })).filter((item) => item.prompt);
}

export async function generateQuestions({ topic, difficulty }) {
  const safeTopic = normalizeTopic(topic);

  if (!env.openAiApiKey) {
    return fallbackQuestions(safeTopic, difficulty);
  }

  const client = new OpenAI({ apiKey: env.openAiApiKey });
  const response = await client.chat.completions.create({
    model: env.openAiModel,
    temperature: 0.75,
    messages: [
      {
        role: "system",
        content: "You create concise topic practice questions. Return only valid JSON."
      },
      {
        role: "user",
        content: [
          `Generate exactly 5 ${difficulty} practice questions for the topic "${safeTopic}".`,
          "Each question should test reasoning and practical understanding.",
          "Return JSON as an array of objects with a single string field named prompt.",
          "Do not include answers, hints, markdown, or explanations."
        ].join(" ")
      }
    ]
  });

  const content = response.choices[0]?.message?.content ?? "";
  const questions = parseJsonArray(content);

  if (questions.length !== 5) {
    throw new Error("AI response did not contain exactly 5 usable questions.");
  }

  return questions;
}

export async function generateGuidance({ topic, question, difficulty }) {
  const safeTopic = normalizeTopic(topic);

  if (!env.openAiApiKey) {
    return fallbackGuidance(safeTopic, question);
  }

  const client = new OpenAI({ apiKey: env.openAiApiKey });
  const response = await client.chat.completions.create({
    model: env.openAiModel,
    temperature: 0.55,
    messages: [
      {
        role: "system",
        content: [
          "You are a study coach.",
          "Give hints, guidance, related concepts, and a suggested approach.",
          "Do not provide a complete answer or copy-paste solution."
        ].join(" ")
      },
      {
        role: "user",
        content: `Topic: ${safeTopic}\nDifficulty: ${difficulty}\nQuestion: ${question}\nGive brief guidance in bullets without answering fully.`
      }
    ]
  });

  return response.choices[0]?.message?.content?.trim() || fallbackGuidance(safeTopic, question);
}

export async function generateGrade({ topic, difficulty, question, answer }) {
  const safeTopic = normalizeTopic(topic);
  const trimmedAnswer = answer?.trim() ?? "";

  if (!trimmedAnswer) {
    throw new Error("Answer is required for grading.");
  }

  if (!env.openAiApiKey) {
    return fallbackGrade({ answer: trimmedAnswer });
  }

  const client = new OpenAI({ apiKey: env.openAiApiKey });
  const response = await client.chat.completions.create({
    model: env.openAiModel,
    temperature: 0.35,
    messages: [
      {
        role: "system",
        content: [
          "You evaluate interview practice answers.",
          "Score from 1 (weak) to 10 (strong) for clarity, depth, and relevance.",
          "Return only valid JSON with keys: score (integer 1-10), summary (one short paragraph), strengths (one paragraph), improvements (one paragraph).",
          "Be constructive and specific. Do not rewrite their answer as a model solution."
        ].join(" ")
      },
      {
        role: "user",
        content: [
          `Topic: ${safeTopic}`,
          `Difficulty: ${difficulty}`,
          `Question: ${question}`,
          `Candidate answer:\n${trimmedAnswer}`
        ].join("\n")
      }
    ]
  });

  const content = response.choices[0]?.message?.content ?? "";
  const grade = parseGradeJson(content);

  if (!grade.summary && !grade.strengths && !grade.improvements) {
    throw new Error("AI grade response was incomplete.");
  }

  return grade;
}
