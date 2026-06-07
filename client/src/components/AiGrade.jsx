export function AiGrade({ grading }) {
  if (!grading?.used) {
    return null;
  }

  return (
    <div className="grade-box">
      <div className="grade-head">
        <span className="grade-score" aria-label={`Score ${grading.score} out of 10`}>
          {grading.score}/10
        </span>
        <strong>AI feedback</strong>
      </div>
      {grading.summary ? <p className="grade-lead">{grading.summary}</p> : null}
      {grading.strengths ? (
        <div className="grade-block">
          <h4>Strengths</h4>
          <p>{grading.strengths}</p>
        </div>
      ) : null}
      {grading.improvements ? (
        <div className="grade-block">
          <h4>Improvements</h4>
          <p>{grading.improvements}</p>
        </div>
      ) : null}
    </div>
  );
}
