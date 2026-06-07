import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    prompt: {
      type: String,
      required: true,
      trim: true
    },
    answer: {
      type: String,
      default: "",
      trim: true
    },
    assistance: {
      used: { type: Boolean, default: false },
      guidance: { type: String, default: "" },
      usedAt: Date
    },
    grading: {
      used: { type: Boolean, default: false },
      score: { type: Number, min: 1, max: 10 },
      summary: { type: String, default: "" },
      strengths: { type: String, default: "" },
      improvements: { type: String, default: "" },
      gradedAt: Date
    },
    submittedAt: Date
  },
  { _id: true }
);

const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    topic: {
      type: String,
      required: true,
      trim: true
    },
    difficulty: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Intermediate"
    },
    questions: {
      type: [questionSchema],
      validate: {
        validator: (questions) => questions.length === 5,
        message: "A session must contain exactly 5 questions."
      }
    },
    currentIndex: {
      type: Number,
      min: 0,
      max: 4,
      default: 0
    },
    completedAt: Date
  },
  { timestamps: true }
);

sessionSchema.virtual("isComplete").get(function isComplete() {
  return this.questions.every((question) => Boolean(question.answer));
});

sessionSchema.methods.toClientJSON = function toClientJSON() {
  return {
    id: this._id.toString(),
    topic: this.topic,
    difficulty: this.difficulty,
    currentIndex: this.currentIndex,
    completedAt: this.completedAt,
    questions: this.questions.map((question) => ({
      id: question._id.toString(),
      prompt: question.prompt,
      answer: question.answer,
      submittedAt: question.submittedAt,
      assistance: {
        used: question.assistance.used,
        guidance: question.assistance.guidance,
        usedAt: question.assistance.usedAt
      },
      grading: {
        used: Boolean(question.grading?.used),
        score: question.grading?.score,
        summary: question.grading?.summary ?? "",
        strengths: question.grading?.strengths ?? "",
        improvements: question.grading?.improvements ?? "",
        gradedAt: question.grading?.gradedAt
      }
    })),
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

export const Session = mongoose.model("Session", sessionSchema);
