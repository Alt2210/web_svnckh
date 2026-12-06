export function ArticleBody({ body }: {
    body: string;
}) {
    return <div className="article-body">{body.split(/\n\s*\n/).map((paragraph, i) => {
            const lines = paragraph.split('\n').filter(line => line.trim());
            if (lines.length === 1 && /^#{1,3}\s/.test(paragraph))
                return <h2 key={i}>{paragraph.replace(/^#{1,3}\s+/, '')}</h2>;
            if (lines.length && lines.every(line => /^[-*]\s/.test(line)))
                return <ul key={i}>{lines.map((line, j) => <li key={j}>{line.replace(/^[-*]\s+/, '')}</li>)}</ul>;
            if (lines.length && lines.every(line => /^\d+\.\s/.test(line)))
                return <ol key={i}>{lines.map((line, j) => <li key={j}>{line.replace(/^\d+\.\s+/, '')}</li>)}</ol>;
            return <p key={i}>{paragraph}</p>;
        })}</div>;
}
