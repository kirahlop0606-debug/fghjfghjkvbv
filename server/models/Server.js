const { getDb, saveDb } = require('../db');

class Server {
  static create(name, ownerId) {
    try {
      const db = getDb();
      const icon = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=5865F2&color=fff&bold=true`;
      
      db.exec(`INSERT INTO servers (name, icon, owner_id) VALUES ('${name}', '${icon}', ${ownerId})`);
      
      const result = db.exec('SELECT last_insert_rowid() as id');
      const serverId = result[0].values[0][0];

      db.exec(`INSERT INTO server_members (server_id, user_id) VALUES (${serverId}, ${ownerId})`);
      db.exec(`INSERT INTO channels (server_id, name, type) VALUES (${serverId}, 'общий', 'text')`);
      db.exec(`INSERT INTO channels (server_id, name, type) VALUES (${serverId}, 'голосовой', 'voice')`);

      saveDb();
      return this.findById(serverId);
    } catch (error) {
      console.error('Error creating server:', error);
      return null;
    }
  }

  static findById(id) {
    try {
      const db = getDb();
      const result = db.exec(`SELECT * FROM servers WHERE id = ${id}`);
      
      if (result.length > 0 && result[0].values.length > 0) {
        const row = result[0].values[0];
        const server = {
          _id: row[0],
          id: row[0],
          name: row[1],
          icon: row[2],
          owner_id: row[3],
          created_at: row[4],
          channels: this.getChannels(row[0]),
          members: this.getMembers(row[0])
        };
        return server;
      }
      
      return null;
    } catch (error) {
      console.error('Error finding server:', error);
      return null;
    }
  }

  static findByUserId(userId) {
    try {
      const db = getDb();
      const result = db.exec(`
        SELECT s.* FROM servers s
        JOIN server_members sm ON s.id = sm.server_id
        WHERE sm.user_id = ${userId}
        ORDER BY s.created_at DESC
      `);
      
      if (result.length === 0 || result[0].values.length === 0) {
        return [];
      }
      
      return result[0].values.map(row => ({
        _id: row[0],
        id: row[0],
        name: row[1],
        icon: row[2],
        owner_id: row[3],
        created_at: row[4],
        channels: this.getChannels(row[0])
      }));
    } catch (error) {
      console.error('Error finding servers by user:', error);
      return [];
    }
  }

  static getChannels(serverId) {
    try {
      const db = getDb();
      const result = db.exec(`SELECT * FROM channels WHERE server_id = ${serverId} ORDER BY created_at`);
      
      if (result.length === 0 || result[0].values.length === 0) {
        return [];
      }
      
      return result[0].values.map(row => ({
        _id: row[0],
        id: row[0],
        server_id: row[1],
        name: row[2],
        type: row[3],
        created_at: row[4]
      }));
    } catch (error) {
      console.error('Error getting channels:', error);
      return [];
    }
  }

  static getMembers(serverId) {
    try {
      const db = getDb();
      const result = db.exec(`
        SELECT u.id, u.username, u.avatar, u.status
        FROM users u
        JOIN server_members sm ON u.id = sm.user_id
        WHERE sm.server_id = ${serverId}
      `);
      
      if (result.length === 0 || result[0].values.length === 0) {
        return [];
      }
      
      return result[0].values.map(row => ({
        _id: row[0],
        id: row[0],
        username: row[1],
        avatar: row[2],
        status: row[3]
      }));
    } catch (error) {
      console.error('Error getting members:', error);
      return [];
    }
  }

  static createChannel(serverId, name, type = 'text') {
    try {
      const db = getDb();
      db.exec(`INSERT INTO channels (server_id, name, type) VALUES (${serverId}, '${name}', '${type}')`);
      saveDb();
      
      const result = db.exec('SELECT last_insert_rowid() as id');
      const channelId = result[0].values[0][0];
      
      const channelResult = db.exec(`SELECT * FROM channels WHERE id = ${channelId}`);
      const row = channelResult[0].values[0];
      
      return {
        _id: row[0],
        id: row[0],
        server_id: row[1],
        name: row[2],
        type: row[3],
        created_at: row[4]
      };
    } catch (error) {
      console.error('Error creating channel:', error);
      return null;
    }
  }
}

module.exports = Server;
