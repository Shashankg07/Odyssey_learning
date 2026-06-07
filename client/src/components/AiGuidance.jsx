function renderInline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={`${part}-${index}`}>{part.slice(2, -2)}</strong>;
    }

    return part;
  });
}

function normalizeLine(line) {
  return line.trim().replace(/^[-*•]\s+/, "").replace(/^\d+[.)]\s+/, "");
}

function isListItem(line) {
  return /^([-*•]\s+|\d+[.)]\s+)/.test(line.trim());
}

function isHeading(line) {
  const trimmed = line.trim();
  return (
    trimmed.length <= 64 &&
    (trimmed.endsWith(":") || (/^\*\*[^*]+\*\*:?$/.test(trimmed) && !isListItem(trimmed)))
  );
}

export function AiGuidance({ guidance }) {
  const lines = guidance
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const blocks = [];
  let activeList = [];

  function flushList() {
    if (activeList.length) {
      blocks.push({ type: "list", items: activeList });
      activeList = [];
    }
  }

  lines.forEach((line) => {
    if (isListItem(line)) {
      activeList.push(normalizeLine(line));
      return;
    }

    flushList();
    blocks.push({ type: isHeading(line) ? "heading" : "paragraph", text: line });
  });

  flushList();

  return (
    <div className="guidance-content">
      {blocks.map((block, index) => {
        if (block.type === "list") {
          return (
            <ul key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={`${item}-${itemIndex}`}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === "heading") {
          return <h3 key={index}>{renderInline(block.text.replace(/\*\*/g, "").replace(/:$/, ""))}</h3>;
        }

        return <p key={index}>{renderInline(block.text)}</p>;
      })}
    </div>
  );
}
