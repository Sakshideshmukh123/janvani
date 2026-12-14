import { env } from '../config/env.js';
import { OPEN_STATUSES } from '../config/constants.js';
import { Complaint } from '../models/Complaint.js';
import { distanceMeters, fromGeoJson, isValidPoint } from '../utils/geo.js';
import { jaccardSimilarity } from '../utils/text.js';

export const DUPLICATE_THRESHOLD = 0.6;

/**
 * Scores how likely `candidate` describes the same problem as the new complaint.
 * A location match (same locality or nearby pin) is required.
 * Weights (max 1.0):
 *   same category 0.40 | same department only 0.15
 *   same locality 0.30 | within radius 0.30 (within 2x radius 0.15) | both +0.05
 *   text similarity up to 0.25 (Jaccard, works within the same language)
 */
export function scoreSimilarity(incoming, candidate, radiusMeters = env.duplicate.radiusMeters) {
  const reasons = [];
  let score = 0;

  if (incoming.category !== 'unclassified' && incoming.category === candidate.category) {
    score += 0.4;
    reasons.push('same_category');
  } else if (incoming.department && incoming.department === candidate.department) {
    score += 0.15;
    reasons.push('same_department');
  }

  const sameLocality = Boolean(incoming.localityKey) && incoming.localityKey === candidate.localityKey;
  const distance = distanceMeters(incoming.coordinates, fromGeoJson(candidate.location));
  let nearScore = 0;
  if (distance !== null && distance <= radiusMeters) nearScore = 0.3;
  else if (distance !== null && distance <= radiusMeters * 2) nearScore = 0.15;

  if (sameLocality) reasons.push('same_locality');
  if (nearScore > 0) reasons.push('nearby_location');
  score += Math.max(sameLocality ? 0.3 : 0, nearScore) + (sameLocality && nearScore > 0 ? 0.05 : 0);

  const textScore = jaccardSimilarity(incoming.description, candidate.description);
  if (textScore >= 0.2) reasons.push('similar_description');
  score += Math.min(0.25, textScore * 0.5);

  // Same problem in a different place is a separate complaint, however similar the wording.
  const sameArea = sameLocality || nearScore > 0;
  if (!sameArea) score = Math.min(score, DUPLICATE_THRESHOLD - 0.1);

  return {
    score: Math.min(1, Math.round(score * 100) / 100),
    reasons,
    distanceMeters: distance === null ? null : Math.round(distance),
  };
}

/**
 * Finds open complaints that probably describe the same problem.
 * Duplicates are never discarded automatically: the result is stored for an administrator to merge or keep.
 */
export async function findDuplicateCandidates(incoming, { excludeId } = {}) {
  const since = new Date(Date.now() - env.duplicate.windowDays * 24 * 60 * 60 * 1000);
  const sameProblem = [{ category: incoming.category }];
  if (incoming.department) sameProblem.push({ department: incoming.department });

  const query = {
    createdAt: { $gte: since },
    status: { $in: OPEN_STATUSES },
    mergedInto: { $exists: false },
    $or: sameProblem,
  };
  if (excludeId) query._id = { $ne: excludeId };

  const candidates = await Complaint.find(query)
    .select('complaintId description category department localityKey locality location priority status createdAt')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return candidates
    .map((candidate) => ({ candidate, ...scoreSimilarity(incoming, candidate) }))
    .filter((match) => match.score >= DUPLICATE_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ candidate, score, reasons, distanceMeters: distance }) => ({
      complaint: candidate._id,
      complaintId: candidate.complaintId,
      score,
      reasons,
      distanceMeters: distance,
      category: candidate.category,
      locality: candidate.locality,
      status: candidate.status,
      priority: candidate.priority,
      createdAt: candidate.createdAt,
    }));
}

export function hasCoordinates(point) {
  return isValidPoint(point);
}
