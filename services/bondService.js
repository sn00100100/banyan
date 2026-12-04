const { Favor, Contact } = require("../models");
const scoringWeightsService = require('./scoringWeightsService');
async function getBond(owner, contact) {
    const existingContact = await Contact.findOne({
        _id: contact,
        owner: owner
    })
    if (!existingContact) {
        return null;
    }

    const favors = await Favor.find({
        owner: owner,
        contact: contact
    })
    const weights = await scoringWeightsService.getWeights();
    const owes = calculateOwes(favors);
    const lastInteractionAt = getLastInteractionAt(favors);
    const score = calculateScore(favors, weights);
    const stage = getStage(score);
    await Contact.findOneAndUpdate(
        { _id: contact, owner: owner},
        {
            bondScore: score,
            stage: stage,
            owes: owes,
            lastInteractionAt: lastInteractionAt
        },
        { runValidators: true }
    )
    return {
        score,
        stage,
        owes,
        lastInteractionAt
    }
}

function getStage(score) {
    if (score < 20) return "Seed";
    if (score < 40) return "Sprout";
    if (score < 60) return "Tree";
    if (score < 80) return "Grove";
    if (score >= 80) return "Banyan";
}

function calculateOwes(favors) {
    let given = 0;
    let received = 0;

    favors.forEach(favor => {
        if (favor.direction === "given" ) {
            given += 1;
        }
        if (favor.direction === "received") {
            received += 1;
        }
    })
    return received > given;
}

function getLastInteractionAt(favors) {
    if (favors.length === 0) {
        return null;
    }

    let latestInteraction = favors[0].occurredAt;

    favors.forEach(favor => {
        if (new Date(favor.occurredAt) > new Date(latestInteraction)) {
            latestInteraction = favor.occurredAt;
        }
    })
    return latestInteraction;
}

function calculateScore(favors, weights) {
    let totalScore = 0;
    favors.forEach(favor => {
        const size = favor.size.trim().toLowerCase();

        let points = 0;

        if (size === "small") {
            points += weights.small;
        } else if (size === "medium") {
            points += weights.medium;
        } else if (size === "large") {
            points += weights.large;
        }
        totalScore += points;
    })
    const lastInteractionAt = getLastInteractionAt(favors);
    if (lastInteractionAt) {
        const currentDate = new Date();
        const lastDate = new Date(lastInteractionAt);
        const ms = currentDate - lastDate;
        const weeksPassed = ms / (1000*60*60*24*7)
        const decay = weeksPassed * weights.decayPerWeek;
        totalScore -= decay;
    }
    if (totalScore > 100) {
        totalScore = 100;
    } else if (totalScore < 0) {
        totalScore = 0;
    }
    return Number(totalScore.toFixed(2));
} 
module.exports = { getBond };