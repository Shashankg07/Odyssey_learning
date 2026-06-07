export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Odyssey Learn API",
    version: "1.0.0",
    description:
      "AI-powered interview practice: auth, topics, five-question sessions, AI hints, and optional answer grading. " +
      "Session routes require `Authorization: Bearer <token>` from `/api/auth/register` or `/api/auth/login`."
  },
  servers: [{ url: "/", description: "Server root (same host as the API)" }],
  tags: [
    { name: "Health", description: "Liveness" },
    { name: "Auth", description: "Registration and JWT login" },
    { name: "Topics", description: "Predefined topics and difficulty levels" },
    { name: "Sessions", description: "Practice sessions (authenticated)" }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "JWT from register or login response."
      }
    },
    schemas: {
      ErrorMessage: {
        type: "object",
        required: ["message"],
        properties: {
          message: { type: "string", example: "Invalid email or password." }
        }
      },
      User: {
        type: "object",
        required: ["id", "name", "email"],
        properties: {
          id: { type: "string", example: "674a1b2c3d4e5f6789abcdef" },
          name: { type: "string", example: "Ada Lovelace" },
          email: { type: "string", format: "email" }
        }
      },
      AuthResponse: {
        type: "object",
        required: ["token", "user"],
        properties: {
          token: { type: "string", description: "JWT for Authorization header" },
          user: { $ref: "#/components/schemas/User" }
        }
      },
      RegisterRequest: {
        type: "object",
        required: ["name", "email", "password"],
        properties: {
          name: { type: "string", minLength: 2, maxLength: 80 },
          email: { type: "string", format: "email" },
          password: { type: "string", minLength: 8, maxLength: 128 }
        }
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email" },
          password: { type: "string", minLength: 1 }
        }
      },
      TopicsResponse: {
        type: "object",
        required: ["topics", "difficulties"],
        properties: {
          topics: {
            type: "array",
            items: { type: "string" },
            example: ["Generative AI", "JavaScript", "MongoDB"]
          },
          difficulties: {
            type: "array",
            items: { type: "string", enum: ["Beginner", "Intermediate", "Advanced"] }
          }
        }
      },
      QuestionAssistance: {
        type: "object",
        properties: {
          used: { type: "boolean" },
          guidance: { type: "string" },
          usedAt: { type: "string", format: "date-time", nullable: true }
        }
      },
      QuestionGrading: {
        type: "object",
        properties: {
          used: { type: "boolean" },
          score: { type: "integer", minimum: 1, maximum: 10, nullable: true },
          summary: { type: "string" },
          strengths: { type: "string" },
          improvements: { type: "string" },
          gradedAt: { type: "string", format: "date-time", nullable: true }
        }
      },
      Question: {
        type: "object",
        required: ["id", "prompt", "answer", "assistance", "grading"],
        properties: {
          id: { type: "string" },
          prompt: { type: "string" },
          answer: { type: "string" },
          submittedAt: { type: "string", format: "date-time", nullable: true },
          assistance: { $ref: "#/components/schemas/QuestionAssistance" },
          grading: { $ref: "#/components/schemas/QuestionGrading" }
        }
      },
      Session: {
        type: "object",
        required: ["id", "topic", "difficulty", "currentIndex", "questions"],
        properties: {
          id: { type: "string" },
          topic: { type: "string" },
          difficulty: { type: "string", enum: ["Beginner", "Intermediate", "Advanced"] },
          currentIndex: { type: "integer", minimum: 0, maximum: 4 },
          completedAt: { type: "string", format: "date-time", nullable: true },
          questions: {
            type: "array",
            minItems: 5,
            maxItems: 5,
            items: { $ref: "#/components/schemas/Question" }
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" }
        }
      },
      SessionResponse: {
        type: "object",
        required: ["session"],
        properties: {
          session: { $ref: "#/components/schemas/Session" }
        }
      },
      SessionsListResponse: {
        type: "object",
        required: ["sessions"],
        properties: {
          sessions: {
            type: "array",
            items: { $ref: "#/components/schemas/Session" }
          }
        }
      },
      StartSessionRequest: {
        type: "object",
        required: ["topic"],
        properties: {
          topic: { type: "string", minLength: 2, maxLength: 80, description: "Predefined topic name or custom text" },
          difficulty: {
            type: "string",
            enum: ["Beginner", "Intermediate", "Advanced"],
            default: "Intermediate"
          }
        }
      },
      ProgressRequest: {
        type: "object",
        required: ["currentIndex"],
        properties: {
          currentIndex: { type: "integer", minimum: 0, maximum: 4 }
        }
      },
      AnswerRequest: {
        type: "object",
        required: ["answer"],
        properties: {
          answer: { type: "string", minLength: 1, maxLength: 4000 },
          nextIndex: { type: "integer", minimum: 0, maximum: 4, description: "Optional; updates current question index after save" }
        }
      }
    }
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Health check",
        operationId: "getHealth",
        responses: {
          "200": {
            description: "Service is up",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["ok"],
                  properties: { ok: { type: "boolean", example: true } }
                }
              }
            }
          }
        }
      }
    },
    "/api/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register a new user",
        operationId: "register",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/RegisterRequest" } }
          }
        },
        responses: {
          "201": {
            description: "Created",
            content: { "application/json": { schema: { $ref: "#/components/schemas/AuthResponse" } } }
          },
          "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "409": { description: "Email already registered", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } }
        }
      }
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Log in",
        operationId: "login",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/LoginRequest" } }
          }
        },
        responses: {
          "200": {
            description: "JWT issued",
            content: { "application/json": { schema: { $ref: "#/components/schemas/AuthResponse" } } }
          },
          "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "401": { description: "Invalid credentials", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } }
        }
      }
    },
    "/api/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Current user",
        operationId: "me",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Current user profile",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["user"],
                  properties: { user: { $ref: "#/components/schemas/User" } }
                }
              }
            }
          },
          "401": { description: "Missing or invalid token", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } }
        }
      }
    },
    "/api/topics": {
      get: {
        tags: ["Topics"],
        summary: "List topics and difficulties",
        operationId: "listTopics",
        responses: {
          "200": {
            description: "Topic catalog",
            content: { "application/json": { schema: { $ref: "#/components/schemas/TopicsResponse" } } }
          }
        }
      }
    },
    "/api/sessions": {
      get: {
        tags: ["Sessions"],
        summary: "List recent sessions",
        description: "Returns up to 20 most recently updated sessions for the authenticated user.",
        operationId: "listSessions",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Session list",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SessionsListResponse" } } }
          },
          "401": { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } }
        }
      },
      post: {
        tags: ["Sessions"],
        summary: "Start a new session",
        description: "Generates five questions (LLM when `OPENAI_API_KEY` is set, otherwise deterministic fallback).",
        operationId: "createSession",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/StartSessionRequest" } }
          }
        },
        responses: {
          "201": {
            description: "Session created",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SessionResponse" } } }
          },
          "400": { description: "Invalid topic or difficulty", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "401": { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } }
        }
      }
    },
    "/api/sessions/{sessionId}": {
      get: {
        tags: ["Sessions"],
        summary: "Get one session",
        operationId: "getSession",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "sessionId",
            in: "path",
            required: true,
            schema: { type: "string" },
            description: "MongoDB ObjectId of the session"
          }
        ],
        responses: {
          "200": {
            description: "Session",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SessionResponse" } } }
          },
          "401": { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "404": { description: "Session not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } }
        }
      }
    },
    "/api/sessions/{sessionId}/progress": {
      patch: {
        tags: ["Sessions"],
        summary: "Update current question index",
        operationId: "patchSessionProgress",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "sessionId",
            in: "path",
            required: true,
            schema: { type: "string" }
          }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/ProgressRequest" } }
          }
        },
        responses: {
          "200": {
            description: "Updated session",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SessionResponse" } } }
          },
          "400": { description: "Invalid index", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "401": { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "404": { description: "Session not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } }
        }
      }
    },
    "/api/sessions/{sessionId}/questions/{questionId}/answer": {
      post: {
        tags: ["Sessions"],
        summary: "Save an answer",
        description:
          "When all five questions have a non-empty answer, `completedAt` is set. If the answer text changes, any prior AI grade for that question is cleared.",
        operationId: "submitAnswer",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "sessionId", in: "path", required: true, schema: { type: "string" } },
          { name: "questionId", in: "path", required: true, schema: { type: "string" }, description: "Subdocument id of the question" }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/AnswerRequest" } }
          }
        },
        responses: {
          "200": {
            description: "Updated session",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SessionResponse" } } }
          },
          "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "401": { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "404": { description: "Session or question not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } }
        }
      }
    },
    "/api/sessions/{sessionId}/questions/{questionId}/assist": {
      post: {
        tags: ["Sessions"],
        summary: "Request AI guidance (hint)",
        description: "One use per question. Returns updated session plus `guidance` text.",
        operationId: "requestAssist",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "sessionId", in: "path", required: true, schema: { type: "string" } },
          { name: "questionId", in: "path", required: true, schema: { type: "string" } }
        ],
        responses: {
          "200": {
            description: "Guidance stored on the question",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["session", "guidance"],
                  properties: {
                    session: { $ref: "#/components/schemas/Session" },
                    guidance: { type: "string" }
                  }
                }
              }
            }
          },
          "401": { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "404": { description: "Session or question not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "409": { description: "Hint already used for this question", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } }
        }
      }
    },
    "/api/sessions/{sessionId}/questions/{questionId}/grade": {
      post: {
        tags: ["Sessions"],
        summary: "Request AI grading of saved answer",
        description: "Requires a non-empty saved answer. One grade per answer revision; changing the answer clears the grade.",
        operationId: "requestGrade",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "sessionId", in: "path", required: true, schema: { type: "string" } },
          { name: "questionId", in: "path", required: true, schema: { type: "string" } }
        ],
        responses: {
          "200": {
            description: "Grade stored on the question",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SessionResponse" } } }
          },
          "400": { description: "No saved answer to grade", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "401": { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "404": { description: "Session or question not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "409": { description: "Already graded for this answer", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } },
          "502": { description: "AI grading failed", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } } }
        }
      }
    }
  }
};
