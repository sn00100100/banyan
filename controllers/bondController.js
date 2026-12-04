const bondService = require('../services/bondService');
exports.getBond = async (req, res) => {
    try {
        const result = await bondService.getBond(
            req.user.id,
            req.params.id
        );
        if (!result) {
            return res.status(404).json({
                message: 'Contact not found'
            })
        }
        res.json(result);
    } catch (err) {
        res.status(500).json({
            message: 'Server error'
        })
    }
}
