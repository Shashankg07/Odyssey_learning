import { CheckCircle2, ClipboardCheck, Lightbulb } from "lucide-react";
import { AiGrade } from "./AiGrade";

export function Summary({ session }) {
  const hintsUsed = session.questions.filter((question) => question.assistance.used).length;
  const gradesUsed = session.questions.filter((question) => question.grading?.used).length;

  return (
    <div className="summary">
      <div className="summary-head">
        <CheckCircle2 size={34} />
        <div>
          <h1>Session complete</h1>
          <p>{session.topic} - {hintsUsed}/5 hints used, {gradesUsed}/5 answers graded</p>
        </div>
      </div>
      <div className="summary-list">
        {session.questions.map((question, index) => (
          <article className="summary-item" key={question.id}>
            <span>Question {index + 1}</span>
            <h3>{question.prompt}</h3>
            <p>{question.answer}</p>
            <AiGrade grading={question.grading} />
            <div className="usage-line">
              <Lightbulb size={16} />
              {question.assistance.used ? "AI assistance used" : "AI assistance not used"}
              <span className="usage-divider" aria-hidden="true" />
              <ClipboardCheck size={16} />
              {question.grading?.used ? `Graded (${question.grading.score}/10)` : "Not graded"}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
