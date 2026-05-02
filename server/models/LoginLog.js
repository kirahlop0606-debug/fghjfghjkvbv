const { getDb, saveDb } = require('../db');

class LoginLog {
  static create(userId, ipAddress, userAgent, device, browser, os, success = true) {
    try {
      const db = getDb();
      const userIdValue = userId ? userId : 'NULL';
      const deviceValue = device ? `'${device}'` : 'NULL';
      const browserValue = browser ? `'${browser}'` : 'NULL';
      const osValue = os ? `'${os}'` : 'NULL';
      
      db.exec(`
        INSERT INTO login_logs (user_id, ip_address, user_agent, device, browser, os, success)
        VALUES (${userIdValue}, '${ipAddress}', '${userAgent}', ${deviceValue}, ${browserValue}, ${osValue}, ${success ? 1 : 0})
      `);
      
      saveDb();
    } catch (error) {
      console.error('Error creating login log:', error);
    }
  }

  static findByUserId(userId, limit = 50) {
    try {
      const db = getDb();
      const result = db.exec(`
        SELECT * FROM login_logs
        WHERE user_id = ${userId}
        ORDER BY timestamp DESC
        LIMIT ${limit}
      `);
      
      if (result.length === 0 || result[0].values.length === 0) {
        return [];
      }
      
      return result[0].values.map(row => ({
        _id: row[0],
        user: row[1],
        ipAddress: row[2],
        userAgent: row[3],
        device: row[4],
        browser: row[5],
        os: row[6],
        success: row[7] === 1,
        timestamp: row[8]
      }));
    } catch (error) {
      console.error('Error finding login logs:', error);
      return [];
    }
  }
}

module.exports = LoginLog;
