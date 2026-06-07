export function QuestionNavigator({ session, onSelect }) {
  return (
    <nav className="question-nav" aria-label="Questions">
      {session.questions.map((question, index) => (
        <button
          key={question.id}
          className={[
            "question-step",
            index === session.currentIndex ? "active" : "",
            question.answer ? "answered" : ""
          ].join(" ")}
          onClick={() => onSelect(index)}
        >
          <span>{index + 1}</span>
          <small>
            {question.answer
              ? question.grading?.used
                ? "Graded"
                : "Answered"
              : question.assistance.used
                ? "Hint used"
                : "Open"}
          </small>
        </button>
      ))}
    </nav>
  );
}
