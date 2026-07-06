const { Theme, Profile } = require('../../models/index');

const getThemes = async (req, res) => {
  try {
    const themes = await Theme.findAll({ order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']] });
    res.json({ success: true, data: themes });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const createTheme = async (req, res) => {
  try {
    const theme = await Theme.create(req.body);
    res.status(201).json({ success: true, message: 'Theme created', data: theme });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const updateTheme = async (req, res) => {
  try {
    const theme = await Theme.findByPk(req.params.id);
    if (!theme) return res.status(404).json({ success: false, message: 'Theme not found' });
    await theme.update(req.body);
    res.json({ success: true, message: 'Theme updated', data: theme });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const toggleTheme = async (req, res) => {
  try {
    const theme = await Theme.findByPk(req.params.id);
    if (!theme) return res.status(404).json({ success: false, message: 'Theme not found' });
    await theme.update({ isActive: !theme.isActive });
    res.json({ success: true, message: `Theme ${theme.isActive ? 'activated' : 'deactivated'}` });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const deleteTheme = async (req, res) => {
  try {
    const theme = await Theme.findByPk(req.params.id);
    if (!theme) return res.status(404).json({ success: false, message: 'Theme not found' });
    const inUse = await Profile.count({ where: { selectedThemeId: req.params.id } });
    if (inUse > 0) return res.status(400).json({ success: false, message: 'Theme is selected by users — deactivate it instead of deleting' });
    await theme.destroy();
    res.json({ success: true, message: 'Theme deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getThemes, createTheme, updateTheme, toggleTheme, deleteTheme };
