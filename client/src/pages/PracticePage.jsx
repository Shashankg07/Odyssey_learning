import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, Lightbulb, Play, RotateCcw, Save } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import { AiGuidance } from "../components/AiGuidance";
import { AiGrade } from "../components/AiGrade";
import { QuestionNavigator } from "../components/QuestionNavigator";
import { Summary } from "../components/Summary";

export function PracticePage() {
  const { token } = useAuth();
  const [topics, setTopics] = useState([]);
  const [difficulties, setDifficulties] = useState([]);
  const [topic, setTopic] = useState("Generative AI");
  const [customTopic, setCustomTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [session, setSession] = useState(null);
  const [answerDrafts, setAnswerDrafts] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/topics", { token })
      .then((data) => {
        setTopics(data.topics);
        setDifficulties(data.difficulties);
      })
      .catch((err) => setError(err.message));
  }, [token]);

  const currentQuestion = session?.questions[session.currentIndex];
  const completedCount = useMemo(
    () => session?.questions.filter((question) => Boolean(question.answer)).length ?? 0,
    [session]
  );
  const isComplete = session?.questions.every((question) => Boolean(question.answer));

  async function startSession(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const selectedTopic = topic === "Custom" ? customTopic : topic;
      const data = await apiRequest("/sessions", {
        method: "POST",
        token,
        body: { topic: selectedTopic, difficulty }
      });
      setSession(data.session);
      setAnswerDrafts(Object.fromEntries(data.session.questions.map((question) => [question.id, question.answer])));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function setIndex(index) {
    if (!session || index < 0 || index > 4) return;

    const data = await apiRequest(`/sessions/${session.id}/progress`, {
      method: "PATCH",
      token,
      body: { currentIndex: index }
    });
    setSession(data.session);
  }

  async function submitAnswer() {
    if (!currentQuestion) return;
    setError("");
    setLoading(true);

    try {
      const nextIndex = Math.min(session.currentIndex + 1, 4);
      const data = await apiRequest(`/sessions/${session.id}/questions/${currentQuestion.id}/answer`, {
        method: "POST",
        token,
        body: {
          answer: answerDrafts[currentQuestion.id] ?? "",
          nextIndex
        }
      });
      setSession(data.session);
      setAnswerDrafts(Object.fromEntries(data.session.questions.map((question) => [question.id, question.answer])));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function askAi() {
    if (!currentQuestion) return;
    setError("");
    setLoading(true);

    try {
      const data = await apiRequest(`/sessions/${session.id}/questions/${currentQuestion.id}/assist`, {
        method: "POST",
        token
      });
      setSession(data.session);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function requestGrade() {
    if (!currentQuestion) return;
    setError("");
    setLoading(true);

    try {
      const data = await apiRequest(`/sessions/${session.id}/questions/${currentQuestion.id}/grade`, {
        method: "POST",
        token
      });
      setSession(data.session);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function updateDraft(value) {
    setAnswerDrafts((current) => ({ ...current, [currentQuestion.id]: value }));
  }

  if (!session) {
    return (
      <main className="workspace">
        <section className="setup-panel">
          <div>
            <h1>Start a five-question session</h1>
            <p>Select a topic and difficulty. Questions are generated when the session starts.</p>
          </div>
          <form className="setup-grid" onSubmit={startSession}>
            <label>
              Topic
              <select value={topic} onChange={(event) => setTopic(event.target.value)}>
                {topics.map((item) => (
                  <option key={item}>{item}</option>
                ))}
                <option>Custom</option>
              </select>
            </label>
            {topic === "Custom" && (
              <label>
                Custom topic
                <input value={customTopic} onChange={(event) => setCustomTopic(event.target.value)} required />
              </label>
            )}
            <label>
              Difficulty
              <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
                {difficulties.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            {error && <p className="error">{error}</p>}
            <button className="primary-button" disabled={loading}>
              <Play size={18} />
              {loading ? "Generating..." : "Generate questions"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="workspace practice-grid">
      <aside className="side-panel">
        <button className="ghost-button" onClick={() => setSession(null)}>
          <RotateCcw size={17} />
          New session
        </button>
        <div>
          <h2>{session.topic}</h2>
          <p>{session.difficulty} - {completedCount}/5 answered</p>
        </div>
        <QuestionNavigator session={session} onSelect={setIndex} />
      </aside>

      <section className="question-panel">
        {isComplete ? (
          <Summary session={session} />
        ) : (
          <>
            <div className="question-header">
              <span>Question {session.currentIndex + 1} of 5</span>
              {currentQuestion.answer && (
                <span className="status-pill">
                  <CheckCircle2 size={16} />
                  Saved
                </span>
              )}
            </div>
            <h1>{currentQuestion.prompt}</h1>
            <textarea
              value={answerDrafts[currentQuestion.id] ?? ""}
              onChange={(event) => updateDraft(event.target.value)}
              placeholder="Write your answer with examples, trade-offs, and reasoning."
            />
            {currentQuestion.assistance.guidance && (
              <div className="hint-box">
                <strong>AI guidance</strong>
                <AiGuidance guidance={currentQuestion.assistance.guidance} />
              </div>
            )}
            <AiGrade grading={currentQuestion.grading} />
            {error && <p className="error">{error}</p>}
            <div className="action-row">
              <button className="ghost-button" onClick={() => setIndex(session.currentIndex - 1)} disabled={session.currentIndex === 0}>
                <ArrowLeft size={17} />
                Previous
              </button>
              <button className="secondary-button" onClick={askAi} disabled={loading || currentQuestion.assistance.used}>
                <Lightbulb size={17} />
                {currentQuestion.assistance.used ? "Hint used" : "Ask AI"}
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={requestGrade}
                disabled={loading || currentQuestion.grading?.used || !currentQuestion.answer?.trim()}
                title={!currentQuestion.answer?.trim() ? "Submit your answer first" : undefined}
              >
                <ClipboardCheck size={17} />
                {currentQuestion.grading?.used ? "Graded" : "Grade answer"}
              </button>
              <button className="primary-button" onClick={submitAnswer} disabled={loading}>
                <Save size={17} />
                Submit answer
              </button>
              <button className="ghost-button" onClick={() => setIndex(session.currentIndex + 1)} disabled={session.currentIndex === 4}>
                Next
                <ArrowRight size={17} />
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
