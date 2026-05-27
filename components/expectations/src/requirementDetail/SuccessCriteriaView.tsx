import type { SuccessCriterion } from "../types";

type Props = {
  intro: string;
  criteria: SuccessCriterion[];
};

/** REQ-RQ0008: read-only success criteria section. */
export function SuccessCriteriaView({ intro, criteria }: Props) {
  return (
    <div className="panel">
      <h3>Success criteria</h3>
      {intro.trim() && <div className="prose sc-intro">{intro}</div>}
      <ul className="sc-list">
        {criteria.length === 0 ? (
          <li className="sc-empty">No success criteria defined.</li>
        ) : (
          criteria.map((sc) => (
            <li key={sc.n} className={sc.checked ? "done" : ""}>
              <span className="sc-check" aria-hidden>
                [{sc.checked ? "x" : " "}]
              </span>{" "}
              <span className="sc-id">[SC-{sc.n}]</span> {sc.text}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
