const { emitToUser } = require('./socket');

async function notifyChange(modelName, eventType, doc) {
    try {
        if (!doc || !doc.owner) return;
        const ownerId = String(doc.owner);
        const prefix = modelName.toLowerCase(); // 'favor' or 'contact'

        emitToUser(ownerId, `${prefix}:${eventType}`, doc.toJSON ? doc.toJSON() : doc);

        if (prefix === 'favor' && doc.contact) {
            const bondService = require('./services/bondService');
            const bond = await bondService.getBond(ownerId, doc.contact);
            if (bond) emitToUser(ownerId, 'bond:updated', { contactId: String(doc.contact), ...bond });
        }
    } catch (err) {
        console.error('notifyChange failed:', err.message);
    }
}

module.exports = { notifyChange }