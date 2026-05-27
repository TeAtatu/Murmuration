import type { RequirementDetail } from "../api";
import { SuccessCriteriaView } from "./SuccessCriteriaView";

type Props = {
  detail: RequirementDetail;
};

/** REQ-RQ0008: read-only requirement detail (all template sections). */
export function RequirementDetailView({ detail }: Props) {
  return (
    <article>
      <div className="panel">
        <h2>{detail.title}</h2>
        <dl className="meta-grid">
          <div>
            <dt>ID</dt>
            <dd>{detail.metadata.id}</dd>
          </div>
          <div>
            <dt>Priority</dt>
            <dd>{detail.metadata.priority}</dd>
          </div>
          <div>
            <dt>Owner</dt>
            <dd>{detail.metadata.owner}</dd>
          </div>
          <div>
            <dt>Last updated</dt>
            <dd>{detail.metadata.lastUpdated}</dd>
          </div>
          <div>
            <dt>Component</dt>
            <dd>{detail.componentLabel}</dd>
          </div>
        </dl>
        {detail.validation.warnings.length > 0 && (
          <ul className="validation-list warnings validation-warnings-top">
            {detail.validation.warnings.map((w) => (
              <li key={w.rule}>{w.message}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="panel">
        <h3>Story</h3>
        <table className="story-table">
          <tbody>
            <tr>
              <td>WHEN</td>
              <td>{detail.story.whenI || "—"}</td>
            </tr>
            <tr>
              <td>I WANT</td>
              <td>{detail.story.iWant || "—"}</td>
            </tr>
            <tr>
              <td>SO THAT</td>
              <td>{detail.story.soThat || "—"}</td>
            </tr>
          </tbody>
        </table>
      </div>
      {detail.description && (
        <div className="panel">
          <h3>Description</h3>
          <div className="prose">{detail.description}</div>
        </div>
      )}
      {detail.background && (
        <div className="panel">
          <h3>Background</h3>
          <div className="prose">{detail.background}</div>
        </div>
      )}
      {detail.processFlows && (
        <div className="panel">
          <h3>Process flows</h3>
          <pre className="mermaid-block">{detail.processFlows}</pre>
        </div>
      )}
      <SuccessCriteriaView
        intro={detail.successCriteriaIntro}
        criteria={detail.successCriteria}
      />
    </article>
  );
}
