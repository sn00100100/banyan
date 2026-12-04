const { ScoringWeights } = require('../models');

const FIELDS = ['small', 'medium', 'large', 'decayPerWeek'];

async function getWeights() {
  let weights = await ScoringWeights.findOne();
  if (!weights) {
    weights = await ScoringWeights.create({});
  }
  return weights;
}

async function updateWeights(data) {
  const weights = await getWeights();
  for (const field of FIELDS) {
    if (data[field] !== undefined) weights[field] = data[field];
  }
  return weights.save();
}

module.exports = { getWeights, updateWeights };