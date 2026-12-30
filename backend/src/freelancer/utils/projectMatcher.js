const STOP_WORDS = new Set(['and', 'the', 'for', 'with', 'services', 'management', '&']);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

/**
 * Transparent, deterministic project recommendation scorer.
 *
 * Weights:
 * - Skill overlap:        70% (matched required skills / total required skills)
 * - Category/interest:    30% (exact match = 30, keyword overlap = 15, none = 0)
 *
 * Returns a score (0-100) plus an exact breakdown explaining why the project matched.
 */
export function scoreProjectForFreelancer(project, freelancer) {
  const freelancerSkills = Array.isArray(freelancer?.skills) ? freelancer.skills : [];
  const freelancerInterests = Array.isArray(freelancer?.interests) ? freelancer.interests : [];
  const requiredSkills = Array.isArray(project?.requiredSkills) ? project.requiredSkills : [];
  const category = String(project?.category || '').trim();

  const skillSet = new Set(freelancerSkills.map((s) => String(s).trim().toLowerCase()));
  const matchedSkills = [];
  const missingSkills = [];

  for (const skill of requiredSkills) {
    const normalized = String(skill).trim().toLowerCase();
    if (skillSet.has(normalized)) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const skillScore =
    requiredSkills.length > 0 ? (matchedSkills.length / requiredSkills.length) * 70 : 0;

  // Interest vs project category matching
  let interestScore = 0;
  let interestMatchType = 'none';
  const normalizedCategory = category.toLowerCase();
  const categoryTokens = new Set(tokenize(category));

  for (const interest of freelancerInterests) {
    const normalizedInterest = String(interest).trim().toLowerCase();
    if (normalizedInterest === normalizedCategory) {
      interestScore = 30;
      interestMatchType = 'exact';
      break;
    }

    const interestTokens = tokenize(interest);
    if (interestTokens.some((token) => categoryTokens.has(token))) {
      if (interestScore < 15) {
        interestScore = 15;
        interestMatchType = 'partial';
      }
    }
  }

  const matchScore = Math.round(skillScore + interestScore);

  const reasons = [];
  if (matchedSkills.length > 0) {
    reasons.push(`${matchedSkills.length}/${requiredSkills.length} required skills matched`);
  }
  if (interestMatchType === 'exact') {
    reasons.push(`Matches your "${category}" interest`);
  } else if (interestMatchType === 'partial') {
    reasons.push(`Related to your selected interests`);
  }

  return {
    matchScore,
    matchedSkills,
    missingSkills,
    interestMatchType,
    matchReason: reasons.length > 0 ? reasons.join(' · ') : 'General open opportunity',
  };
}
