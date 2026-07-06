const { Theme } = require('../models/index');

// GET /api/themes — active themes only, for the website's theme picker
const getPublicThemes = async (req, res) => {
  try {
    const themes = await Theme.findAll({
      where: { isActive: true },
      order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']],
    });
    res.json({ success: true, data: themes });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getPublicThemes };
