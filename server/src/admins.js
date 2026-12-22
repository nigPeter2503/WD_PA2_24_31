// GET /api/admins: every Admin account, oldest first, also one that has no
// password yet.
export function createListAdmins({ pool }) {
  return async (req, res) => {
    const { rows } = await pool.query(
      `SELECT id, name, email FROM gradstudio.users WHERE role = 'admin' ORDER BY created_order`,
    );
    res.json(rows);
  };
}
