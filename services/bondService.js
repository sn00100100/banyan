const { Favor, Contact } = require("../models");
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
    const owes = calculateOwes(favors);
    const lastInteractionAt = getLastInteractionAt(favors);
    const score = calculateScore(favors);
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

function calculateScore(favors) {
    let totalScore = 0;
    favors.forEach(favor => {
        const size = favor.size.trim().toLowerCase();

        let points = 0;

        if (size === "small") {
            points += 1;
        } else if (size === "medium") {
            points += 3;
        } else if (size === "large") {
            points += 5;
        }

        if (favor.direction === "given") {
            totalScore += points;
        } else if (favor.direction === "received") {
            totalScore -= points;
        }
    })
    return totalScore;
} 
module.exports = { getBond };