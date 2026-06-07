import assert from "node:assert/strict";
import test from "node:test";
import { generateGrade, generateGuidance, generateQuestions } from "./aiService.js";

test("fallback question generation returns exactly five relevant prompts", async () => {
  const questions = await generateQuestions({ topic: "JavaScript", difficulty: "Advanced" });

  assert.equal(questions.length, 5);
  assert.ok(questions.every((question) => question.prompt.includes("JavaScript")));
  assert.ok(questions.every((question) => question.prompt.includes("Advanced")));
});

test("fallback guidance avoids direct answer style", async () => {
  const guidance = await generateGuidance({
    topic: "MongoDB",
    difficulty: "Intermediate",
    question: "How would you design indexes for a high-volume feed?"
  });

  assert.match(guidance, /Start by defining/i);
  assert.match(guidance, /trade-off/i);
});

test("generateGrade rejects empty answer", async () => {
  await assert.rejects(
    () =>
      generateGrade({
        topic: "JavaScript",
        difficulty: "Beginner",
        question: "What is hoisting?",
        answer: "   "
      }),
    /Answer is required/
  );
});

test("fallback grading returns bounded score and structured fields", async () => {
  const grade = await generateGrade({
    topic: "JavaScript",
    difficulty: "Advanced",
    question: "Explain the event loop",
    answer: "A".repeat(400)
  });

  assert.ok(grade.score >= 1 && grade.score <= 10);
  assert.match(grade.summary, /OPENAI_API_KEY/i);
  assert.ok(grade.strengths.length > 5);
  assert.ok(grade.improvements.length > 5);
});
