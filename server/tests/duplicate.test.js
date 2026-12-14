import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DUPLICATE_THRESHOLD, scoreSimilarity } from '../src/services/duplicate.service.js';
import { toGeoJson } from '../src/utils/geo.js';

const incoming = {
  category: 'garbage_accumulation',
  department: 'solid_waste',
  localityKey: 'kasba peth',
  coordinates: { lat: 18.5196, lng: 73.8553 },
  description: 'Garbage pile near the vegetable market',
};

describe('duplicate similarity scoring', () => {
  it('flags same category in the same locality as a duplicate, across languages', () => {
    const candidate = {
      category: 'garbage_accumulation', department: 'solid_waste', localityKey: 'kasba peth',
      description: 'मंडईजवळ कचऱ्याचा ढीग', location: undefined,
    };
    const result = scoreSimilarity(incoming, candidate, 400);
    assert.ok(result.score >= DUPLICATE_THRESHOLD);
    assert.ok(result.reasons.includes('same_category'));
    assert.ok(result.reasons.includes('same_locality'));
  });

  it('uses distance when both reports have a pin', () => {
    const candidate = {
      category: 'garbage_accumulation', department: 'solid_waste', localityKey: 'other ward',
      description: 'waste dumped', location: toGeoJson({ lat: 18.5199, lng: 73.8556 }),
    };
    const result = scoreSimilarity(incoming, candidate, 400);
    assert.ok(result.distanceMeters < 100);
    assert.ok(result.reasons.includes('nearby_location'));
    assert.ok(result.score >= DUPLICATE_THRESHOLD);
  });

  it('does not flag the same problem in a different, distant area', () => {
    const candidate = {
      category: 'garbage_accumulation', department: 'solid_waste', localityKey: 'baner',
      description: 'garbage near the market', location: toGeoJson({ lat: 18.559, lng: 73.7868 }),
    };
    assert.ok(scoreSimilarity(incoming, candidate, 400).score < DUPLICATE_THRESHOLD);
  });

  it('does not flag a different problem in the same area', () => {
    const candidate = {
      category: 'streetlight_outage', department: 'electrical', localityKey: 'kasba peth',
      description: 'street light not working', location: undefined,
    };
    assert.ok(scoreSimilarity(incoming, candidate, 400).score < DUPLICATE_THRESHOLD);
  });
});
