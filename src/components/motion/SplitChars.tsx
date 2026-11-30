import { Fragment } from "react";

/**
 * Splits text into masked characters for letter-roll animations.
 * Words stay together so lines never break mid-word. Screen readers get the plain text.
 */
export function SplitChars({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      {words.map((word, w) => (
        <Fragment key={w}>
          <span aria-hidden="true" style={{ display: "inline-block", whiteSpace: "nowrap" }}>
            {[...word].map((ch, i) => (
              <span className="char-mask" key={i}>
                <span className="char">{ch}</span>
              </span>
            ))}
          </span>
          {w < words.length - 1 && <span aria-hidden="true"> </span>}
        </Fragment>
      ))}
    </span>
  );
}
