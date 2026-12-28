import { app } from './app.js';
import { getDbClient } from './db/client.js';

const PORT = process.env.PORT || 4000;

async function startServer() {
  try {
    // Initialize database connection
    const db = await getDbClient();

    // Ensure deprecated MAINTENANCE pool is removed/deactivated on startup (idempotent)
    try {
      const maintPoolRes = await db.query(`SELECT id FROM expense_pools WHERE code = 'MAINTENANCE';`);
      if (maintPoolRes.rowCount > 0) {
        const maintPoolId = maintPoolRes.rows[0].id;
        await db.query(`DELETE FROM pool_members WHERE pool_id = $1;`, [maintPoolId]);
        const maintExpRes = await db.query(`SELECT 1 FROM expenses WHERE pool_id = $1 LIMIT 1;`, [maintPoolId]);
        if (maintExpRes.rowCount === 0) {
          await db.query(`DELETE FROM expense_pools WHERE id = $1;`, [maintPoolId]);
          console.log('🗑️  Removed deprecated MAINTENANCE pool on startup.');
        } else {
          await db.query(`UPDATE expense_pools SET is_active = false WHERE id = $1;`, [maintPoolId]);
          console.log('⚠️  Deactivated deprecated MAINTENANCE pool on startup (historical expenses preserved).');
        }
      }
    } catch (cleanupErr: any) {
      console.warn('⚠️  Startup pool cleanup skipped:', cleanupErr?.message || cleanupErr);
    }

    app.listen(PORT, () => {
      console.log(`🚀 Split Mess API Server running on http://localhost:${PORT}`);
      console.log(`📡 Health Check: http://localhost:${PORT}/api/health`);
    });
  } catch (err: any) {
    console.error('Fatal: Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
