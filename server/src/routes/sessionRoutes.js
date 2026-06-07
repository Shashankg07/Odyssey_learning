import express from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { Session } from "../models/Session.js";
import { generateGrade, generateGuidance, generateQuestions } from "../services/aiService.js";
import { difficulties } from "./topicRoutes.js";

const router = express.Router();

const startSchema = z.object({
  topic: z.string().trim().min(2).max(80),
  difficulty: z.enum(difficulties).default("Intermediate")
});

const answerSchema = z.object({
  answer: z.string().trim().min(1).max(4000),
  nextIndex: z.number().int().min(0).max(4).optional()
});

const progressSchema = z.object({
  currentIndex: z.number().int().min(0).max(4)
});

async function findOwnedSession(sessionId, userId) {
  const session = await Session.findOne({ _id: sessionId, user: userId });

  if (!session) {
    const error = new Error("Session not found.");
    error.statusCode = 404;
    throw error;
  }

  return session;
}

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const sessions = await Session.find({ user: req.user._id }).sort({ updatedAt: -1 }).limit(20);
    res.json({ sessions: sessions.map((session) => session.toClientJSON()) });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const input = startSchema.parse(req.body);
    const topic = input.topic;
    const questions = await generateQuestions({ topic, difficulty: input.difficulty });

    const session = await Session.create({
      user: req.user._id,
      topic,
      difficulty: input.difficulty,
      questions
    });

    res.status(201).json({ session: session.toClientJSON() });
  } catch (error) {
    if (error.name === "ZodError") {
      error.statusCode = 400;
      error.message = "Please choose a valid topic and difficulty.";
    }
    next(error);
  }
});

router.get("/:sessionId", async (req, res, next) => {
  try {
    const session = await findOwnedSession(req.params.sessionId, req.user._id);
    res.json({ session: session.toClientJSON() });
  } catch (error) {
    next(error);
  }
});

router.patch("/:sessionId/progress", async (req, res, next) => {
  try {
    const input = progressSchema.parse(req.body);
    const session = await findOwnedSession(req.params.sessionId, req.user._id);
    session.currentIndex = input.currentIndex;
    await session.save();
    res.json({ session: session.toClientJSON() });
  } catch (error) {
    if (error.name === "ZodError") {
      error.statusCode = 400;
      error.message = "Invalid question index.";
    }
    next(error);
  }
});

router.post("/:sessionId/questions/:questionId/answer", async (req, res, next) => {
  try {
    const input = answerSchema.parse(req.body);
    const session = await findOwnedSession(req.params.sessionId, req.user._id);
    const question = session.questions.id(req.params.questionId);

    if (!question) {
      return res.status(404).json({ message: "Question not found." });
    }

    const previous = (question.answer ?? "").trim();
    const next = input.answer.trim();
    const answerChanged = previous !== next;

    question.answer = input.answer;
    question.submittedAt = new Date();
    session.currentIndex = input.nextIndex ?? session.currentIndex;

    if (answerChanged) {
      question.grading.used = false;
      question.grading.score = undefined;
      question.grading.summary = "";
      question.grading.strengths = "";
      question.grading.improvements = "";
      question.grading.gradedAt = undefined;
    }

    if (session.questions.every((item) => Boolean(item.answer))) {
      session.completedAt = session.completedAt ?? new Date();
    }

    await session.save();
    res.json({ session: session.toClientJSON() });
  } catch (error) {
    if (error.name === "ZodError") {
      error.statusCode = 400;
      error.message = "Please provide an answer.";
    }
    next(error);
  }
});

router.post("/:sessionId/questions/:questionId/assist", async (req, res, next) => {
  try {
    const session = await findOwnedSession(req.params.sessionId, req.user._id);
    const question = session.questions.id(req.params.questionId);

    if (!question) {
      return res.status(404).json({ message: "Question not found." });
    }

    if (question.assistance.used) {
      return res.status(409).json({ message: "AI assistance has already been used for this question." });
    }

    question.assistance.guidance = await generateGuidance({
      topic: session.topic,
      difficulty: session.difficulty,
      question: question.prompt
    });
    question.assistance.used = true;
    question.assistance.usedAt = new Date();

    await session.save();
    res.json({ session: session.toClientJSON(), guidance: question.assistance.guidance });
  } catch (error) {
    next(error);
  }
});

router.post("/:sessionId/questions/:questionId/grade", async (req, res, next) => {
  try {
    const session = await findOwnedSession(req.params.sessionId, req.user._id);
    const question = session.questions.id(req.params.questionId);

    if (!question) {
      return res.status(404).json({ message: "Question not found." });
    }

    if (!(question.answer ?? "").trim()) {
      return res.status(400).json({ message: "Save an answer before requesting AI grading." });
    }

    if (question.grading.used) {
      return res.status(409).json({ message: "This answer has already been graded." });
    }

    let grade;
    try {
      grade = await generateGrade({
        topic: session.topic,
        difficulty: session.difficulty,
        question: question.prompt,
        answer: question.answer
      });
    } catch (error) {
      const wrapped = new Error("AI grading failed. Please try again shortly.");
      wrapped.statusCode = 502;
      wrapped.exposeMessage = true;
      wrapped.cause = error;
      return next(wrapped);
    }

    question.grading.used = true;
    question.grading.score = grade.score;
    question.grading.summary = grade.summary;
    question.grading.strengths = grade.strengths;
    question.grading.improvements = grade.improvements;
    question.grading.gradedAt = new Date();

    await session.save();
    res.json({ session: session.toClientJSON() });
  } catch (error) {
    next(error);
  }
});

export default router;
