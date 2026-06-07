import express from "express";

const router = express.Router();

export const predefinedTopics = ["Generative AI", "JavaScript", "MongoDB"];
export const difficulties = ["Beginner", "Intermediate", "Advanced"];

router.get("/", (req, res) => {
  res.json({ topics: predefinedTopics, difficulties });
});

export default router;
