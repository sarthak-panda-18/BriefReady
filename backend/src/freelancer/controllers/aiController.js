import { generateJson, generateText, getGeminiStatus } from '../services/geminiService.js';
import {
  buildSafeFreelancerSnapshot,
  getAuthorizedWorkspaceContext,
  getProjectContext,
  resolveCurrentFreelancer,
  wrapUntrusted,
} from '../services/aiProjectService.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

function handleAiError(res, err, label) {
  const status = err?.statusCode || 500;
  if (status >= 500 && !err?.code?.startsWith('GEMINI_')) {
    console.error(`[ai] ${label} error:`, err.message);
  }
  return sendError(
    res,
    err.message || 'AI request failed',
    status,
    err?.code ? { code: err.code } : undefined
  );
}

/**
 * GET /api/ai/status
 */
export function getAiStatus(_req, res) {
  return sendSuccess(res, getGeminiStatus(), 'AI service status');
}

/**
 * POST /api/ai/analyze-brief
 * Body: { projectId }
 */
export async function analyzeBrief(req, res) {
  try {
    const project = await getProjectContext(req.body?.projectId);

    const prompt = `
Analyze the project brief below. Do NOT invent requirements that are not stated. Clearly mark assumptions/suggestions separately from stated facts.

${wrapUntrusted('project_brief', {
  title: project.title,
  category: project.category,
  description: project.description,
  requiredSkills: project.requiredSkills,
  budget: project.budget,
  duration: project.duration,
  experienceLevel: project.experienceLevel,
  requirements: project.requirements,
  deliverables: project.deliverables,
  timeline: project.timeline,
})}

Return JSON with this exact schema:
{
  "objective": "string",
  "mainRequirements": ["string"],
  "requiredSkills": ["string"],
  "expectedDeliverables": ["string"],
  "importantConstraints": ["string"],
  "missingInformation": ["string"],
  "potentialChallenges": ["string"],
  "dependenciesAndAssumptions": ["string"],
  "aiNote": "string distinguishing stated facts from suggestions"
}
`.trim();

    const { data, model } = await generateJson({ prompt });
    return sendSuccess(
      res,
      {
        projectId: project._id,
        projectTitle: project.title,
        analysis: data,
        model,
        isAiSuggestion: true,
      },
      'Project brief analyzed'
    );
  } catch (err) {
    return handleAiError(res, err, 'analyzeBrief');
  }
}

/**
 * POST /api/ai/clarifications
 * Body: { projectId }
 */
export async function getClarifications(req, res) {
  try {
    const project = await getProjectContext(req.body?.projectId);

    const prompt = `
Review the project brief below and identify vague, incomplete, or ambiguous requirements. Generate actionable clarification questions for the freelancer to confirm with the client BEFORE starting implementation.

${wrapUntrusted('project_brief', {
  title: project.title,
  category: project.category,
  description: project.description,
  requirements: project.requirements,
  deliverables: project.deliverables,
  budget: project.budget,
  duration: project.duration,
})}

Return JSON with this exact schema:
{
  "vagueRequirements": ["string"],
  "questions": [
    {
      "question": "string",
      "whyItMatters": "string",
      "confirmBeforeStart": "string"
    }
  ]
}
`.trim();

    const { data, model } = await generateJson({ prompt });
    return sendSuccess(
      res,
      { projectId: project._id, projectTitle: project.title, clarifications: data, model, isAiSuggestion: true },
      'Clarification questions generated'
    );
  } catch (err) {
    return handleAiError(res, err, 'getClarifications');
  }
}

/**
 * POST /api/ai/estimate-effort
 * Body: { projectId, workspaceId? }
 */
export async function estimateEffort(req, res) {
  try {
    const { projectId, workspaceId } = req.body || {};
    const freelancer = await resolveCurrentFreelancer(req);

    let context;
    if (workspaceId) {
      const wsCtx = await getAuthorizedWorkspaceContext(workspaceId, freelancer);
      context = {
        title: wsCtx.facts.projectTitle,
        description: wsCtx.workspace.projectId?.description,
        category: wsCtx.workspace.projectId?.category,
        requiredSkills: wsCtx.workspace.projectId?.requiredSkills,
        deliverables: wsCtx.facts.agreedDeliverables,
        approvedScope: wsCtx.facts.approvedScope,
        existingTasks: wsCtx.tasks.map((t) => ({ title: t.title, status: t.status, priority: t.priority })),
      };
    } else {
      const project = await getProjectContext(projectId);
      context = {
        title: project.title,
        description: project.description,
        category: project.category,
        requiredSkills: project.requiredSkills,
        requirements: project.requirements,
        deliverables: project.deliverables,
        duration: project.duration,
      };
    }

    const prompt = `
Provide a realistic effort estimate for the freelancer based on the project data below. Explicitly state assumptions and remind that estimates are AI suggestions, not guaranteed completion times.

${wrapUntrusted('project_data', context)}

Return JSON with this exact schema:
{
  "complexityLevel": "LOW" | "MEDIUM" | "HIGH",
  "estimatedEffort": "e.g. 24-36 hours (4-6 working days)",
  "workComponents": [
    { "component": "string", "estimatedHours": "string" }
  ],
  "risks": ["string"],
  "assumptions": ["string"],
  "disclaimer": "AI suggestion, not a guaranteed completion time."
}
`.trim();

    const { data, model } = await generateJson({ prompt });
    return sendSuccess(
      res,
      { estimate: data, model, isAiSuggestion: true },
      'Effort estimate generated'
    );
  } catch (err) {
    return handleAiError(res, err, 'estimateEffort');
  }
}

/**
 * POST /api/ai/generate-tasks
 * Body: { workspaceId }
 * Suggestions ONLY — never inserts tasks into MongoDB automatically.
 */
export async function generateTasks(req, res) {
  try {
    const freelancer = await resolveCurrentFreelancer(req);
    const wsCtx = await getAuthorizedWorkspaceContext(req.body?.workspaceId, freelancer);

    const prompt = `
Suggest a practical task breakdown for the approved project scope below. Avoid duplicating existing task titles. Priorities must be strictly LOW, MEDIUM, HIGH, or URGENT.

${wrapUntrusted('workspace_scope', {
  projectTitle: wsCtx.facts.projectTitle,
  approvedScope: wsCtx.facts.approvedScope || wsCtx.workspace.projectId?.description,
  agreedDeliverables: wsCtx.facts.agreedDeliverables,
  projectDeadline: wsCtx.facts.projectDeadline,
  existingTaskTitles: wsCtx.tasks.map((t) => t.title),
})}

Return JSON with this exact schema:
{
  "suggestedTasks": [
    {
      "title": "string",
      "description": "string",
      "priority": "LOW" | "MEDIUM" | "HIGH" | "URGENT",
      "suggestedDuration": "e.g. 4 hours",
      "dependencies": ["string"]
    }
  ]
}
`.trim();

    const { data, model } = await generateJson({ prompt });
    const allowedPriorities = new Set(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);
    const validatedTasks = Array.isArray(data?.suggestedTasks)
      ? data.suggestedTasks
          .filter((t) => t && typeof t.title === 'string' && t.title.trim())
          .map((t) => ({
            title: t.title.trim().slice(0, 160),
            description: String(t.description || '').trim().slice(0, 1500),
            priority: allowedPriorities.has(String(t.priority).toUpperCase())
              ? String(t.priority).toUpperCase()
              : 'MEDIUM',
            suggestedDuration: String(t.suggestedDuration || '').trim(),
            dependencies: Array.isArray(t.dependencies)
              ? t.dependencies.map((d) => String(d).trim()).filter(Boolean)
              : [],
          }))
      : [];

    return sendSuccess(
      res,
      {
        workspaceId: wsCtx.workspace._id,
        suggestedTasks: validatedTasks,
        autoInserted: false,
        model,
        isAiSuggestion: true,
      },
      'Task suggestions generated for review'
    );
  } catch (err) {
    return handleAiError(res, err, 'generateTasks');
  }
}

/**
 * POST /api/ai/proposal-assist
 * Body: { mode: 'generate' | 'improve', projectId?, projectDetails?, skills?, experience?, approach?, budget?, duration?, existingProposal? }
 */
export async function assistProposal(req, res) {
  try {
    const {
      mode = 'generate',
      projectId,
      projectDetails = '',
      skills = '',
      experience = '',
      approach = '',
      budget = '',
      duration = '',
      existingProposal = '',
    } = req.body || {};

    const freelancer = await resolveCurrentFreelancer(req);
    let projectInfo = projectDetails;
    if (projectId) {
      const project = await getProjectContext(projectId);
      projectInfo = {
        title: project.title,
        category: project.category,
        description: project.description,
        requiredSkills: project.requiredSkills,
        deliverables: project.deliverables,
        budget: project.budget,
        duration: project.duration,
      };
    }

    const prompt =
      mode === 'improve'
        ? `
Review the freelancer's existing proposal draft and suggest concrete improvements without inventing any qualifications or past projects.

${wrapUntrusted('existing_proposal', existingProposal)}
${wrapUntrusted('project_context', projectInfo)}

Return JSON:
{
  "strengths": ["string"],
  "improvements": ["string"],
  "revisedDraft": {
    "introduction": "string",
    "requirementUnderstanding": "string",
    "implementationApproach": "string",
    "experiencePresentation": "string",
    "deliverables": "string",
    "closing": "string"
  }
}
`.trim()
        : `
Help draft a professional freelance proposal using ONLY the provided information. Do NOT invent certifications, degrees, years of experience, or completed projects.

${wrapUntrusted('project_context', projectInfo)}
${wrapUntrusted('freelancer_input', {
  profile: buildSafeFreelancerSnapshot(freelancer),
  providedSkills: skills,
  providedExperience: experience,
  proposedApproach: approach,
  budget,
  duration,
})}

Return JSON:
{
  "introduction": "string",
  "requirementUnderstanding": "string",
  "implementationApproach": "string",
  "experiencePresentation": "string",
  "deliverables": "string",
  "closing": "string"
}
`.trim();

    const { data, model } = await generateJson({ prompt });
    return sendSuccess(
      res,
      { mode, result: data, autoSubmitted: false, model, isAiSuggestion: true },
      mode === 'improve' ? 'Proposal improvement suggestions generated' : 'Proposal draft generated'
    );
  } catch (err) {
    return handleAiError(res, err, 'assistProposal');
  }
}

/**
 * POST /api/ai/deadline-risk
 * Body: { workspaceId }
 */
export async function analyzeDeadlineRisk(req, res) {
  try {
    const freelancer = await resolveCurrentFreelancer(req);
    const wsCtx = await getAuthorizedWorkspaceContext(req.body?.workspaceId, freelancer);

    const prompt = `
Analyze deadline risk strictly from the factual workspace metrics below. Do NOT invent task completion percentages or dates.

${wrapUntrusted('workspace_facts', {
  projectTitle: wsCtx.facts.projectTitle,
  projectDeadline: wsCtx.facts.projectDeadline,
  currentDate: new Date().toISOString(),
  progress: wsCtx.facts.progress,
  overdueTasks: wsCtx.facts.overdueTasks,
  tasks: wsCtx.tasks.map((t) => ({
    title: t.title,
    status: t.status,
    priority: t.priority,
    deadline: t.deadline,
  })),
  milestones: wsCtx.milestones.map((m) => ({
    title: m.title,
    status: m.status,
    targetDate: m.targetDate,
  })),
  submissions: wsCtx.facts.submissionSummary,
})}

Return JSON:
{
  "overallRisk": "LOW" | "MEDIUM" | "HIGH",
  "summary": "string",
  "riskTasks": ["string"],
  "reasons": ["string"],
  "correctiveActions": ["string"],
  "recommendedPriorities": ["string"]
}
`.trim();

    const { data, model } = await generateJson({ prompt });
    return sendSuccess(
      res,
      {
        facts: wsCtx.facts,
        assessment: data,
        model,
        isAiSuggestion: true,
      },
      'Deadline risk analysis generated'
    );
  } catch (err) {
    return handleAiError(res, err, 'analyzeDeadlineRisk');
  }
}

/**
 * POST /api/ai/scope-check
 * Body: { workspaceId, clientRequest }
 */
export async function checkScope(req, res) {
  try {
    const clientRequest = String(req.body?.clientRequest ?? '').trim();
    if (!clientRequest) {
      return sendError(res, 'Please enter the new client request to evaluate.', 400);
    }

    const freelancer = await resolveCurrentFreelancer(req);
    const wsCtx = await getAuthorizedWorkspaceContext(req.body?.workspaceId, freelancer);

    const prompt = `
Compare the new client request strictly against the approved agreement scope and deliverables. Classify into EXACTLY one of:
- WITHIN_SCOPE
- POSSIBLY_OUT_OF_SCOPE
- OUT_OF_SCOPE
- NEEDS_CLARIFICATION

If uncertain, choose NEEDS_CLARIFICATION. Never approve additional work or modify any agreement.

${wrapUntrusted('approved_agreement', {
  projectTitle: wsCtx.facts.projectTitle,
  approvedScope: wsCtx.facts.approvedScope || wsCtx.workspace.projectId?.description,
  agreedDeliverables: wsCtx.facts.agreedDeliverables,
  additionalTerms: wsCtx.workspace.agreementId?.additionalTerms || '',
  agreedBudget: wsCtx.facts.agreedBudget,
})}

${wrapUntrusted('new_client_request', clientRequest)}

Return JSON:
{
  "classification": "WITHIN_SCOPE" | "POSSIBLY_OUT_OF_SCOPE" | "OUT_OF_SCOPE" | "NEEDS_CLARIFICATION",
  "explanation": "string",
  "scopeDifferences": ["string"],
  "recommendedNextStep": "string"
}
`.trim();

    const { data, model } = await generateJson({ prompt });
    return sendSuccess(
      res,
      {
        workspaceId: wsCtx.workspace._id,
        result: data,
        agreementModified: false,
        model,
        isAiSuggestion: true,
      },
      'Scope evaluation complete'
    );
  } catch (err) {
    return handleAiError(res, err, 'checkScope');
  }
}

/**
 * POST /api/ai/progress-report
 * Body: { workspaceId }
 */
export async function generateProgressReport(req, res) {
  try {
    const freelancer = await resolveCurrentFreelancer(req);
    const wsCtx = await getAuthorizedWorkspaceContext(req.body?.workspaceId, freelancer);

    const prompt = `
Generate a concise, client-ready project progress report strictly using the factual database information below. Do NOT fabricate approvals, completed tasks, or milestone achievements.

${wrapUntrusted('workspace_facts', wsCtx.facts)}

Return JSON:
{
  "overview": "string",
  "taskSummary": "string",
  "milestoneSummary": "string",
  "submissionStatus": "string",
  "currentChallenges": ["string"],
  "suggestedNextActions": ["string"]
}
`.trim();

    const { data, model } = await generateJson({ prompt });
    return sendSuccess(
      res,
      {
        facts: wsCtx.facts,
        report: data,
        model,
        isAiSuggestion: true,
      },
      'Progress report generated'
    );
  } catch (err) {
    return handleAiError(res, err, 'generateProgressReport');
  }
}

/**
 * POST /api/ai/chat
 * Body: { message, projectId?, workspaceId?, history?: [{ role, content }] }
 */
export async function projectChat(req, res) {
  try {
    const message = String(req.body?.message ?? '').trim();
    if (!message) {
      return sendError(res, 'Message cannot be empty.', 400);
    }

    const { projectId, workspaceId, history = [] } = req.body || {};
    const freelancer = await resolveCurrentFreelancer(req);

    let contextBlock = '';
    if (workspaceId) {
      const wsCtx = await getAuthorizedWorkspaceContext(workspaceId, freelancer);
      contextBlock = wrapUntrusted('selected_workspace_context', wsCtx.facts);
    } else if (projectId) {
      const project = await getProjectContext(projectId);
      contextBlock = wrapUntrusted('selected_project_context', {
        title: project.title,
        category: project.category,
        description: project.description,
        requiredSkills: project.requiredSkills,
        requirements: project.requirements,
        deliverables: project.deliverables,
        budget: project.budget,
        duration: project.duration,
      });
    }

    const recentHistory = Array.isArray(history)
      ? history.slice(-8).map((h) => `${h.role === 'assistant' ? 'Assistant' : 'Freelancer'}: ${String(h.content || '').slice(0, 800)}`)
      : [];

    const prompt = `
${contextBlock}
${recentHistory.length > 0 ? `\nConversation so far:\n${wrapUntrusted('history', recentHistory.join('\n'))}` : ''}

Freelancer question:
${wrapUntrusted('user_message', message)}

Answer helpfully and concisely in readable structured sections (use short headings or bullet points when appropriate). Only cite facts present in the context.
`.trim();

    const { text, model } = await generateText({ prompt });
    return sendSuccess(
      res,
      { reply: text, model, isAiSuggestion: true },
      'AI reply generated'
    );
  } catch (err) {
    return handleAiError(res, err, 'projectChat');
  }
}
