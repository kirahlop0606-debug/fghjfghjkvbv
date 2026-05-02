const { getDb, saveDb } = require('../db');
const bcrypt = require('bcryptjs');

class User {
  static create(username, email, password) {
    try {
      const db = getDb();
      const hashedPassword = bcrypt.hashSync(password, 10);
      const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=random`;
      
      db.exec(`INSERT INTO users (username, email, password, avatar) VALUES ('${username}', '${email}', '${hashedPassword}', '${avatar}')`);
      saveDb();
      
      const result = db.exec('SELECT last_insert_rowid() as id');
      const id = result[0].values[0][0];
      
      return this.findById(id);
    } catch (error) {
      console.error('Error creating user:', error);
      return null;
    }
  }

  static findById(id) {
    try {
      const db = getDb();
      const result = db.exec(`SELECT * FROM users WHERE id = ${id}`);
      
      if (result.length > 0 && result[0].values.length > 0) {
        const row = result[0].values[0];
        return {
          id: row[0],
          username: row[1],
          email: row[2],
          password: row[3],
          avatar: row[4],
          status: row[5],
          created_at: row[6]
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error finding user by id:', error);
      return null;
    }
  }

  static findByEmail(email) {
    try {
      const db = getDb();
      const result = db.exec(`SELECT * FROM users WHERE email = '${email}'`);
      
      if (result.length > 0 && result[0].values.length > 0) {
        const row = result[0].values[0];
        return {
          id: row[0],
          username: row[1],
          email: row[2],
          password: row[3],
          avatar: row[4],
          status: row[5],
          created_at: row[6]
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error finding user by email:', error);
      return null;
    }
  }

  static findByUsername(username) {
    try {
      const db = getDb();
      const result = db.exec(`SELECT * FROM users WHERE username = '${username}'`);
      
      if (result.length > 0 && result[0].values.length > 0) {
        const row = result[0].values[0];
        return {
          id: row[0],
          username: row[1],
          email: row[2],
          password: row[3],
          avatar: row[4],
          status: row[5],
          created_at: row[6]
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error finding user by username:', error);
      return null;
    }
  }

  static comparePassword(password, hashedPassword) {
    return bcrypt.compareSync(password, hashedPassword);
  }

  static updateStatus(id, status) {
    try {
      const db = getDb();
      db.exec(`UPDATE users SET status = '${status}' WHERE id = ${id}`);
      saveDb();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  }
}

module.exports = User;
