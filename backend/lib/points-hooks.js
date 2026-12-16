const jwt = require("jsonwebtoken");
const { awardPoints } = require("./points");

function optionalUserId(req) {

    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return null;
    }

    try {

        const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
        const id = Number(decoded.id);

        return Number.isInteger(id) && id > 0 ? id : null;

    } catch (err) {

        return null;

    }

}

async function awardLike(authorId, likerId, itemKey) {

    const author = Number(authorId);
    const liker = Number(likerId);

    if (!Number.isInteger(author) || !Number.isInteger(liker) || author === liker) {
        return { awarded: false, reason: "skip" };
    }

    return awardPoints(author, "like_received", itemKey + "-" + liker);

}

async function awardConsume(kind, viewerId, ownerId, itemKey) {

    const viewer = Number(viewerId);
    const owner = Number(ownerId);

    if (!Number.isInteger(viewer) || viewer === owner) {
        return { awarded: false, reason: "skip" };
    }

    return awardPoints(viewer, kind, itemKey);

}

module.exports = { optionalUserId, awardLike, awardConsume };
