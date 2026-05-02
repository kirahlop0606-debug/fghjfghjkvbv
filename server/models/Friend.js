const { getDb, saveDb } = require('../db');

class Friend {
  static sendRequest(userId, friendId) {
    try {
      const db = getDb();
      db.exec(`INSERT INTO friends (user_id, friend_id, status) VALUES (${userId}, ${friendId}, 'pending')`);
      saveDb();
      return true;
    } catch (error) {
      console.error('Error sending friend request:', error);
      return false;
    }
  }

  static acceptRequest(userId, friendId) {
    try {
      const db = getDb();
      db.exec(`UPDATE friends SET status = 'accepted' WHERE user_id = ${friendId} AND friend_id = ${userId}`);
      db.exec(`INSERT INTO friends (user_id, friend_id, status) VALUES (${userId}, ${friendId}, 'accepted')`);
      saveDb();
      return true;
    } catch (error) {
      console.error('Error accepting friend request:', error);
      return false;
    }
  }

  static getFriends(userId) {
    try {
      const db = getDb();
      const result = db.exec(`
        SELECT u.id, u.username, u.avatar, u.status, f.status as friend_status
        FROM friends f
        JOIN users u ON (f.friend_id = u.id OR f.user_id = u.id)
        WHERE (f.user_id = ${userId} OR f.friend_id = ${userId}) AND u.id != ${userId}
      `);
      
      if (result.length === 0 || result[0].values.length === 0) {
        return [];
      }
      
      return result[0].values.map(row => ({
        id: row[0],
        username: row[1],
        avatar: row[2],
        status: row[3],
        custom_status: null,
        friend_status: row[4]
      }));
    } catch (error) {
      console.error('Error getting friends:', error);
      return [];
    }
  }

  static removeFriend(userId, friendId) {
    try {
      const db = getDb();
      db.exec(`DELETE FROM friends WHERE (user_id = ${userId} AND friend_id = ${friendId}) OR (user_id = ${friendId} AND friend_id = ${userId})`);
      saveDb();
      return true;
    } catch (error) {
      console.error('Error removing friend:', error);
      return false;
    }
  }
}

module.exports = Friend;
