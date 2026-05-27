import type { RequirementPayload } from "../types";
import { SuccessCriteriaEditor } from "./SuccessCriteriaEditor";

type Props = {
  draft: RequirementPayload;
  onChange: (patch: Partial<RequirementPayload>) => void;
  onBlockedRemove?: (message: string) => void;
};

/** REQ-RQ0008: editable requirement detail (template sections). */
export function RequirementDetailEdit({ draft, onChange, onBlockedRemove }: Props) {
  return (
    <div className="form-grid">
      <label className="field-label">
        Title
        <input value={draft.title} onChange={(e) => onChange({ title: e.target.value })} />
      </label>
      <label className="field-label">
        Priority
        <select
          value={draft.metadata.priority}
          onChange={(e) =>
            onChange({
              metadata: { ...draft.metadata, priority: e.target.value },
            })
          }
        >
          <option value="Must">Must</option>
          <option value="Should">Should</option>
          <option value="Could">Could</option>
        </select>
      </label>
      <label className="field-label">
        Owner
        <input
          value={draft.metadata.owner}
          onChange={(e) =>
            onChange({
              metadata: { ...draft.metadata, owner: e.target.value },
            })
          }
        />
      </label>
      <label className="field-label">
        WHEN
        <input
          value={draft.story.whenI}
          onChange={(e) =>
            onChange({
              story: { ...draft.story, whenI: e.target.value },
            })
          }
        />
      </label>
      <label className="field-label">
        I WANT
        <input
          value={draft.story.iWant}
          onChange={(e) =>
            onChange({
              story: { ...draft.story, iWant: e.target.value },
            })
          }
        />
      </label>
      <label className="field-label">
        SO THAT
        <input
          value={draft.story.soThat}
          onChange={(e) =>
            onChange({
              story: { ...draft.story, soThat: e.target.value },
            })
          }
        />
      </label>
      <label className="field-label">
        Description
        <textarea
          value={draft.description}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </label>
      <label className="field-label">
        Background
        <textarea
          value={draft.background}
          onChange={(e) => onChange({ background: e.target.value })}
        />
      </label>
      <label className="field-label">
        Process flows (Mermaid)
        <textarea
          value={draft.processFlows}
          onChange={(e) => onChange({ processFlows: e.target.value })}
        />
      </label>
      <SuccessCriteriaEditor
        intro={draft.successCriteriaIntro}
        criteria={draft.successCriteria}
        onIntroChange={(successCriteriaIntro) => onChange({ successCriteriaIntro })}
        onCriteriaChange={(successCriteria) => onChange({ successCriteria })}
        onBlockedRemove={onBlockedRemove}
      />
    </div>
  );
}
