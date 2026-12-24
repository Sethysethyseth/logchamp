/**
 * Chats saved with the coach before it left the app. They can no longer be
 * read here, but they are still the user's: how many there are, and a way to
 * delete them. No AI access needed.
 */
const prismaDefault = require("../lib/prisma");

async function countOldChats(req, res, next, { prisma = prismaDefault } = {}) {
  try {
    const count = await prisma.coachConversation.count({ where: { userId: req.authUserId } });
    return res.json({ count });
  } catch (err) {
    return next(err);
  }
}

/** Their messages go with them (ON DELETE CASCADE). */
async function deleteOldChats(req, res, next, { prisma = prismaDefault } = {}) {
  try {
    await prisma.coachConversation.deleteMany({ where: { userId: req.authUserId } });
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
}

module.exports = { countOldChats, deleteOldChats };
