
const pool = require('../config/db');

// ==========================================
// HELPER: GENERATE MENU SLUG
// ==========================================

const generateSlug = (name) => {
    return name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
};

// ==========================================
// 1. GET ALL MENUS
// ==========================================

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
                items,
                is_available
            FROM menus
            ORDER BY id ASC
        `);

        const menus = result.rows.map((menu) => ({
            ...menu,
            portions: Number.parseInt(menu.portions, 10),
            price: Number.parseInt(menu.price, 10)
        }));

        return res.status(200).json(menus);

    } catch (error) {
        console.error('Gagal mengambil menu:', error.message);

        return res.status(500).json({
            message: 'Gagal mengambil daftar menu.'
        });
    }
};

// ==========================================
// 2. CREATE MENU (ADMIN)
// ==========================================

const createMenu = async (req, res) => {
    try {
        const {
            id,
            name,
            category,
            price,
            portions,
            portionsLabel,
            badge,
            image_url,
            items,
            is_available
        } = req.body || {};

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof category !== 'string' || !category.trim() ||
            !Number.isInteger(Number(price)) ||
            Number(price) < 0 ||
            !Number.isInteger(Number(portions)) ||
            Number(portions) <= 0 ||
            typeof image_url !== 'string' || !image_url.trim() ||
            !Array.isArray(items)
        ) {
            return res.status(400).json({
                message: 'Data menu tidak lengkap atau tidak valid.'
            });
        }

        const menuId = (
            typeof id === 'string' && id.trim()
                ? id.trim()
                : generateSlug(name)
        );

        const finalPortionsLabel =
            typeof portionsLabel === 'string' && portionsLabel.trim()
                ? portionsLabel.trim()
                : `${Number(portions)} Porsi`;

        const available = is_available === undefined
            ? true
            : is_available;

        if (typeof available !== 'boolean') {
            return res.status(400).json({
                message: 'is_available harus berupa boolean.'
            });
        }

        const result = await pool.query(
            `INSERT INTO menus (
                id, name, category, badge, portions,
                portions_label, price, image_url, items, is_available
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10)
            RETURNING
                id, name, category, badge, portions,
                portions_label AS "portionsLabel",
                price, image_url, items, is_available`,
            [
                menuId,
                name.trim(),
                category.trim(),
                badge || null,
                Number(portions),
                finalPortionsLabel,
                Number(price),
                image_url.trim(),
                JSON.stringify(items),
                available
            ]
        );

        return res.status(201).json({
            message: 'Menu berhasil ditambahkan.',
            menu: result.rows[0]
        });

    } catch (error) {
        console.error('Create menu error:', error.message);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'ID menu sudah digunakan.'
            });
        }

        return res.status(500).json({
            message: 'Gagal menambahkan menu.'
        });
    }
};

// ==========================================
// 3. UPDATE MENU (ADMIN)
// ==========================================

const updateMenu = async (req, res) => {
    try {
        const {
            name,
            category,
            price,
            portions,
            portionsLabel,
            badge,
            image_url,
            items,
            is_available
        } = req.body || {};

        const fields = [];
        const values = [];

        const addField = (column, value) => {
            values.push(value);
            fields.push(`${column} = $${values.length}`);
        };

        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({
                    message: 'Nama menu tidak valid.'
                });
            }
            addField('name', name.trim());
        }

        if (category !== undefined) {
            if (typeof category !== 'string' || !category.trim()) {
                return res.status(400).json({
                    message: 'Kategori menu tidak valid.'
                });
            }
            addField('category', category.trim());
        }

        if (price !== undefined) {
            if (!Number.isInteger(Number(price)) || Number(price) < 0) {
                return res.status(400).json({
                    message: 'Harga menu harus berupa angka bulat minimal 0.'
                });
            }
            addField('price', Number(price));
        }

        if (portions !== undefined) {
            if (!Number.isInteger(Number(portions)) || Number(portions) <= 0) {
                return res.status(400).json({
                    message: 'Jumlah porsi harus berupa angka bulat lebih dari 0.'
                });
            }
            addField('portions', Number(portions));
        }

        if (portionsLabel !== undefined) {
            if (typeof portionsLabel !== 'string' || !portionsLabel.trim()) {
                return res.status(400).json({
                    message: 'Label porsi tidak valid.'
                });
            }
            addField('portions_label', portionsLabel.trim());
        }

        if (badge !== undefined) {
            if (badge !== null && typeof badge !== 'string') {
                return res.status(400).json({
                    message: 'Badge tidak valid.'
                });
            }
            addField('badge', badge);
        }

        if (image_url !== undefined) {
            if (typeof image_url !== 'string' || !image_url.trim()) {
                return res.status(400).json({
                    message: 'URL gambar tidak valid.'
                });
            }
            addField('image_url', image_url.trim());
        }

        if (items !== undefined) {
            if (!Array.isArray(items)) {
                return res.status(400).json({
                    message: 'Items harus berupa array.'
                });
            }
            addField('items', JSON.stringify(items));
            fields[fields.length - 1] = `${fields[fields.length - 1]}::jsonb`;
        }

        if (is_available !== undefined) {
            if (typeof is_available !== 'boolean') {
                return res.status(400).json({
                    message: 'is_available harus berupa boolean.'
                });
            }
            addField('is_available', is_available);
        }

        if (fields.length === 0) {
            return res.status(400).json({
                message: 'Tidak ada data menu yang diperbarui.'
            });
        }

        values.push(req.params.id);

        const result = await pool.query(
            `UPDATE menus
             SET ${fields.join(', ')}
             WHERE id = $${values.length}
             RETURNING
                id, name, category, badge, portions,
                portions_label AS "portionsLabel",
                price, image_url, items, is_available`,
            values
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: 'Menu tidak ditemukan.'
            });
        }

        return res.status(200).json({
            message: 'Menu berhasil diperbarui.',
            menu: result.rows[0]
        });

    } catch (error) {
        console.error('Update menu error:', error.message);

        return res.status(500).json({
            message: 'Gagal memperbarui menu.'
        });
    }
};

// ==========================================
// 4. DELETE MENU (ADMIN)
// ==========================================

const deleteMenu = async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM menus
             WHERE id = $1
             RETURNING id, name`,
            [req.params.id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: 'Menu tidak ditemukan.'
            });
        }

        return res.status(200).json({
            message: 'Menu berhasil dihapus.',
            menu: result.rows[0]
        });

    } catch (error) {
        console.error('Delete menu error:', error.message);

        return res.status(500).json({
            message: 'Gagal menghapus menu.'
        });
    }
};

module.exports = {
    getMenus,
    createMenu,
    updateMenu,
    deleteMenu
};
