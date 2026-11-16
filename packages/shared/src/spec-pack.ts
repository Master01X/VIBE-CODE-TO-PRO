import { z } from 'zod';

export const MAX_SPEC_PACK_ARTIFACT_CHARS = 32_000;

const SpecPackArtifactSchema = z.string().max(MAX_SPEC_PACK_ARTIFACT_CHARS);

export const SPEC_PACK_ARTIFACTS = [
  { id: 'pipelineSheet', title: 'Pipeline sheet' },
  { id: 'prd', title: 'One-page PRD' },
  { id: 'storiesAndFlow', title: 'Stories and flow' },
  { id: 'mvpList', title: 'Prioritized MVP list' },
  { id: 'schemaSql', title: 'Data model and schema (SQL)' },
  { id: 'architecture', title: 'Architecture one-pager' },
  { id: 'wireframes', title: 'Wireframe set' },
  { id: 'interview', title: 'Interview and final summary' },
] as const;

export const SPEC_PACK_PHASES = [
  { id: 'mindset', label: '1 Mindset', phase: 'Phase 1' },
  { id: 'literacy', label: '2 Literacy', phase: 'Phase 2 · Web and terminal' },
  { id: 'developer-tools', label: '2 Git, debug, data', phase: 'Phase 2 · Developer literacy' },
  { id: 'pipeline', label: '3 Pipeline', phase: 'Phase 3 · Structuring ideas' },
  { id: 'data-wireframes', label: '3 Data and wireframes', phase: 'Phase 3 · Data and UI' },
  { id: 'stack', label: '3 Stack chooser', phase: 'Phase 3 · Stack decisions' },
  { id: 'interview', label: '3 Interview and Spec Pack', phase: 'Phase 3 · Session 8' },
  { id: 'prompting', label: '4 Prompting', phase: 'Phase 4 · Prompting mastery' },
  { id: 'workflow', label: '5 Workflow', phase: 'Phase 5 · The vibe coding workflow' },
  { id: 'full-stack', label: '6 Full-stack', phase: 'Phase 6 · Full-stack building' },
] as const;

export const SPEC_PACK_TOOLS = [
  { id: 'assumption-hunter', phase: 'mindset', title: 'Assumption Hunter' },
  { id: 'hallucination-spotter', phase: 'mindset', title: 'Hallucination Spotter' },
  { id: 'manifesto-editor', phase: 'mindset', title: 'Manifesto Editor' },
  { id: 'terminal-sandbox', phase: 'literacy', title: 'Terminal Sandbox' },
  { id: 'http-explorer', phase: 'literacy', title: 'HTTP Explorer' },
  { id: 'project-structure-explorer', phase: 'literacy', title: 'Project Structure Explorer' },
  { id: 'code-reader', phase: 'literacy', title: 'Code Reader' },
  { id: 'git-playground', phase: 'developer-tools', title: 'Git Playground' },
  { id: 'debug-lab', phase: 'developer-tools', title: 'Debug Lab' },
  { id: 'data-api-lab', phase: 'developer-tools', title: 'Data and API Lab' },
  { id: 'idea-to-spec', phase: 'pipeline', title: 'Idea to Spec Pipeline' },
  { id: 'user-stories-flow', phase: 'pipeline', title: 'User Stories and Flow Mapper' },
  { id: 'mvp-cutter', phase: 'pipeline', title: 'MVP Cutter' },
  { id: 'data-modeler', phase: 'data-wireframes', title: 'Data Modeler' },
  { id: 'wireframe-board', phase: 'data-wireframes', title: 'Wireframe Board' },
  { id: 'stack-explorer', phase: 'stack', title: 'Stack Explorer' },
  { id: 'stack-chooser', phase: 'stack', title: 'Stack Chooser' },
  { id: 'tutor-interview', phase: 'interview', title: 'AI interview' },
  { id: 'client-interview', phase: 'interview', title: 'Client interview' },
  { id: 'final-spec-summary', phase: 'interview', title: 'Final spec summary' },
  { id: 'spec-pack-review', phase: 'interview', title: 'Spec Pack review' },
  { id: 'prompt-anatomy', phase: 'prompting', title: 'Prompt Anatomy Builder' },
  { id: 'prompt-gauntlet', phase: 'prompting', title: 'Prompt Gauntlet' },
  { id: 'rules-file-editor', phase: 'prompting', title: 'Rules File Editor' },
  { id: 'prompt-library', phase: 'prompting', title: 'Prompt Library' },
  { id: 'build-loop-tracker', phase: 'workflow', title: 'Build Loop Tracker' },
  { id: 'diff-reviewer', phase: 'workflow', title: 'Diff Reviewer' },
  { id: 'handoff-notes', phase: 'workflow', title: 'Handoff Notes Generator' },
  { id: 'test-writer', phase: 'workflow', title: 'Test Writer' },
  { id: 'component-playground', phase: 'full-stack', title: 'Component Playground' },
  { id: 'api-builder', phase: 'full-stack', title: 'API Builder and Tester' },
  { id: 'schema-migration-lab', phase: 'full-stack', title: 'Schema and Migration Lab' },
  { id: 'auth-flow-simulator', phase: 'full-stack', title: 'Auth Flow Simulator' },
  { id: 'payment-sandbox', phase: 'full-stack', title: 'Payment Sandbox' },
] as const;

const SpecPackToolIdSchema = z.enum(SPEC_PACK_TOOLS.map(({ id }) => id) as [string, ...string[]]);
const SpecPackToolSessionSchema = z
  .record(z.string().min(1).max(64), z.string().max(8_000))
  .superRefine((session, context) => {
    if (Object.keys(session).length > 32) {
      context.addIssue({
        code: 'custom',
        message: 'A tool session cannot contain more than 32 fields.',
      });
    }
  });
const SpecPackToolSessionsSchema = z
  .partialRecord(SpecPackToolIdSchema, SpecPackToolSessionSchema)
  .superRefine((sessions, context) => {
    if (Object.keys(sessions).length > 34) {
      context.addIssue({
        code: 'custom',
        message: 'A Spec Pack cannot contain more than 34 tool sessions.',
      });
    }
  })
  .default({});

export const SpecPackContentSchema = z
  .object({
    projectName: z.string().max(200),
    toolSessions: SpecPackToolSessionsSchema,
    outputs: z
      .object({
        pipelineSheet: SpecPackArtifactSchema,
        prd: SpecPackArtifactSchema,
        storiesAndFlow: SpecPackArtifactSchema,
        mvpList: SpecPackArtifactSchema,
        schemaSql: SpecPackArtifactSchema,
        architecture: SpecPackArtifactSchema,
        wireframes: SpecPackArtifactSchema,
        interview: SpecPackArtifactSchema,
      })
      .strict(),
  })
  .strict();

export const SpecPackRecordSchema = z
  .object({
    id: z.string().min(1),
    version: z.number().int().positive(),
    content: SpecPackContentSchema,
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .strict();

export type SpecPackContent = z.infer<typeof SpecPackContentSchema>;
export type SpecPackRecord = z.infer<typeof SpecPackRecordSchema>;
export type SpecPackPhaseId = (typeof SPEC_PACK_PHASES)[number]['id'];
export type SpecPackToolId = (typeof SPEC_PACK_TOOLS)[number]['id'];
export type SpecPackToolSession = z.infer<typeof SpecPackToolSessionSchema>;

export const compileSpecPackMarkdown = (content: SpecPackContent): string => {
  const projectName = content.projectName.trim().replace(/[\r\n]+/g, ' ') || 'Untitled project';
  const sections = SPEC_PACK_ARTIFACTS.flatMap(({ id, title }, index) => [
    `## ${index + 1}. ${title}`,
    '',
    content.outputs[id].trim() || '_Not completed yet._',
    '',
  ]);
  const toolWork = SPEC_PACK_TOOLS.flatMap(({ id, title }) => {
    const result = content.toolSessions[id]?.result?.trim();
    return result ? [`### ${title}`, '', result, ''] : [];
  });

  return [
    `# Spec Pack: ${projectName}`,
    '',
    'This file contains the planning outputs saved in Learn to Vibe Code.',
    'API keys and other app credentials are not part of the Spec Pack.',
    '',
    ...sections,
    ...(toolWork.length > 0 ? ['## Tool work', '', ...toolWork] : []),
  ].join('\n');
};
