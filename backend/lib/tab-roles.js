const TAB_MODERATOR_ROLES = Object.freeze({
    blog: "blog_moderator",
    efootball: "efootball_moderator",
    music: "music_moderator",
    anime: "anime_moderator",
    healthy: "healthy_moderator",
    notes: "notes_moderator",
    market: "market_moderator",
    gifts: "gifts_moderator"
});

const VALID_ROLES = new Set([
    "user",
    "moderator",
    "admin",
    ...Object.values(TAB_MODERATOR_ROLES)
]);

function hasTabAccess(user, tab) {
    if (!user || !user.role) return false;
    const role = String(user.role).trim();
    if (role === "admin" || role === "moderator") return true;
    const expectedRole = TAB_MODERATOR_ROLES[String(tab || "").trim().toLowerCase()];
    return Boolean(expectedRole && role === expectedRole);
}

function isValidRole(role) {
    return VALID_ROLES.has(String(role || "").trim());
}

module.exports = {
    TAB_MODERATOR_ROLES,
    VALID_ROLES: Array.from(VALID_ROLES),
    hasTabAccess,
    isValidRole
};
