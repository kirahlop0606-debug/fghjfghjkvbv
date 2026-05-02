const { getDb, saveDb } = require('../db');

class Message {
  static create(content, authorId, channelId, serverId) {
    try {
      const db = getDb();
      const escapedContent = content.replace(/'/g, "''");
      const timestamp = new Date().toISOString();
      
      db.exec(`
        INSERT INTO messages (content, author_id, channel_id, server_id, created_at) 
        VALUES ('${escapedContent}', ${authorId}, ${channelId}, ${serverId}, '${timestamp}')
      `);
      
      saveDb();
      
      const result = db.exec(`
        SELECT m.id, m.content, m.author_id, m.channel_id, m.server_id, m.edited, m.created_at,
               u.username, u.avatar
        FROM messages m
        JOIN users u ON m.author_id = u.id
        WHERE m.author_id = ${authorId} 
          AND m.channel_id = ${channelId}
          AND m.created_at = '${timestamp}'
        ORDER BY m.id DESC
        LIMIT 1
      `);
      
      if (result.length > 0 && result[0].values.length > 0) {
        const row = result[0].values[0];
        return {
          _id: row[0],
          content: row[1],
          author: {
            _id: row[2],
            username: row[7],
            avatar: row[8]
          },
          channel: row[3],
          server: row[4],
          edited: row[5] === 1,
          createdAt: row[6]
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error creating message:', error);
      return null;
    }
  }

  static findById(id) {
    try {
      const db = getDb();
      const result = db.exec(`
        SELECT m.id, m.content, m.author_id, m.channel_id, m.server_id, m.edited, m.created_at,
               u.username, u.avatar
        FROM messages m
        JOIN users u ON m.author_id = u.id
        WHERE m.id = ${id}
      `);
      
      if (result.length > 0 && result[0].values.length > 0) {
        const row = result[0].values[0];
        return {
          _id: row[0],
          content: row[1],
          author: {
            _id: row[2],
            username: row[7],
            avatar: row[8]
          },
          channel: row[3],
          server: row[4],
          edited: row[5] === 1,
          createdAt: row[6]
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error finding message:', error);
      return null;
    }
  }

  static findByChannel(channelId, limit = 50) {
    try {
      const db = getDb();
      const result = db.exec(`
        SELECT m.id, m.content, m.author_id, m.channel_id, m.server_id, m.edited, m.created_at,
               u.username, u.avatar
        FROM messages m
        JOIN users u ON m.author_id = u.id
        WHERE m.channel_id = ${channelId}
        ORDER BY m.created_at ASC
        LIMIT ${limit}
      `);
      
      if (result.length === 0 || result[0].values.length === 0) {
        return [];
      }
      
      return result[0].values.map(row => ({
        _id: row[0],
        content: row[1],
        author: {
          _id: row[2],
          username: row[7],
          avatar: row[8]
        },
        channel: row[3],
        server: row[4],
        edited: row[5] === 1,
        createdAt: row[6]
      }));
    } catch (error) {
      console.error('Error finding messages:', error);
      return [];
    }
  }
}

module.exports = Message;
