import type { SuccessCriterion } from "../types";
import { newCriterion } from "../successCriteria";

type Props = {
  intro: string;
  criteria: SuccessCriterion[];
  onIntroChange: (intro: string) => void;
  onCriteriaChange: (criteria: SuccessCriterion[]) => void;
  onBlockedRemove?: (message: string) => void;
};

/** REQ-RQ0008: edit success criteria (add, remove, toggle, text). */
export function SuccessCriteriaEditor({
  intro,
  criteria,
  onIntroChange,
  onCriteriaChange,
  onBlockedRemove,
}: Props) {
  const updateAt = (index: number, patch: Partial<SuccessCriterion>) => {
    const next = [...criteria];
    next[index] = { ...next[index], ...patch };
    onCriteriaChange(next);
  };

  const addCriterion = () => {
    onCriteriaChange([...criteria, newCriterion(criteria)]);
  };

  const removeCriterion = (index: number) => {
    if (criteria.length <= 1) {
      onBlockedRemove?.(
        "At least one success criterion is required. Cannot remove the only remaining item.",
      );
      return;
    }
    onCriteriaChange(criteria.filter((_, i) => i !== index));
  };

  return (
    <div className="panel sc-editor">
      <div className="sc-editor-header">
        <h3>Success criteria</h3>
        <button type="button" className="primary" onClick={addCriterion}>
          + Add criterion
        </button>
      </div>
      <label className="field-label">
        Section intro (optional)
        <textarea
          className="sc-intro-input"
          value={intro}
          onChange={(e) => onIntroChange(e.target.value)}
          placeholder="Introductory text above the checklist (template default used if empty on save)"
        />
      </label>
      {criteria.map((sc, i) => (
        <div key={sc.n} className="sc-row">
          <label className="sc-row-check">
            <input
              type="checkbox"
              checked={sc.checked}
              onChange={(e) => updateAt(i, { checked: e.target.checked })}
            />
            <span className="sc-id">[SC-{sc.n}]</span>
          </label>
          <input
            className="sc-row-text"
            value={sc.text}
            onChange={(e) => updateAt(i, { text: e.target.value })}
            aria-label={`Success criterion ${sc.n} text`}
          />
          <button
            type="button"
            className="sc-remove"
            disabled={criteria.length <= 1}
            title={
              criteria.length <= 1
                ? "At least one success criterion is required"
                : `Remove [SC-${sc.n}]`
            }
            onClick={() => removeCriterion(i)}
          >
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}
