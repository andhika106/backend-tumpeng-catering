const pool = require('../config/db');

const getMenus = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        category,
        badge,
        portions,
        portions_label AS "portionsLabel",
        price,
        image_url,
        items
      FROM menus
      ORDER BY id ASC
    `);

    const menus = result.rows.map((menu) => ({
      ...menu,
      portions: Number.parseInt(menu.portions, 10),
      price: Number.parseInt(menu.price, 10),
    }));

    return res.status(200).json(menus);
  } catch (error) {
    console.error('Gagal mengambil menu:', error);
    return res.status(500).json({ message: 'Gagal mengambil daftar menu.' });
  }
};

module.exports = { getMenus };
