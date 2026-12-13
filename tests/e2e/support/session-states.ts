/** Where the sign-in setup writes the stored sessions; git ignores the folder. */
export const MEMBER_STATE_FILE = ".auth/member.json";
export const ADMIN_STATE_FILE = ".auth/admin.json";

/** A ready-made member session, or the file the member setup writes. */
export const memberState = process.env.E2E_MEMBER_STATE ?? MEMBER_STATE_FILE;

/** A ready-made admin session, or the file the admin setup writes. */
export const adminState = process.env.E2E_ADMIN_STATE ?? ADMIN_STATE_FILE;
