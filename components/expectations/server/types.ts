export interface ManifestComponent {
  id: string;
  label: string;
  path: string;
  idPattern: string;
}

export interface ProjectManifest {
  projectName: string;
  templatePath: string;
  testScenarioTemplatePath?: string;
  components: ManifestComponent[];
}

export interface RequirementMetadata {
  id: string;
  priority: string;
  owner: string;
  lastUpdated: string;
}

export interface RequirementStory {
  whenI: string;
  iWant: string;
  soThat: string;
}

export interface SuccessCriterion {
  n: number;
  checked: boolean;
  text: string;
}

export interface ParsedRequirement {
  title: string;
  metadata: RequirementMetadata;
  story: RequirementStory;
  description: string;
  background: string;
  processFlows: string;
  successCriteriaIntro: string;
  successCriteria: SuccessCriterion[];
  raw: string;
}

export interface RequirementListItem {
  componentId: string;
  componentLabel: string;
  filename: string;
  relativePath: string;
  title: string;
  metadata: RequirementMetadata;
  warnings: ValidationIssue[];
}

export interface ValidationIssue {
  rule: string;
  message: string;
  severity: "error" | "warning";
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export interface RequirementPayload {
  title: string;
  metadata: RequirementMetadata;
  story: RequirementStory;
  description: string;
  background: string;
  processFlows: string;
  successCriteriaIntro: string;
  successCriteria: SuccessCriterion[];
}
