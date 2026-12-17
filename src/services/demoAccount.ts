import * as userQueries from "@/database/user/queries";
import { comparePasswords, saltAndHashPassword } from "@/lib/password";
import { DEMO_EMAIL, DEMO_NAME, DEMO_PASSWORD } from "@/lib/demo";

/**
 * Makes sure the public demo account exists and still has the published
 * password. It is created by the seed script only, so a database that was
 * never seeded (or whose demo password was changed) would otherwise answer
 * "Invalid credentials". Cheap when everything is already right.
 */
export const ensureDemoUser = async () => {
    try {
        const user = await userQueries.getUserByEmailWithPassword(DEMO_EMAIL);
        if (user?.password && (await comparePasswords(DEMO_PASSWORD, user.password))) return;
        const hash = await saltAndHashPassword(DEMO_PASSWORD);
        await userQueries.upsertUserPassword(DEMO_EMAIL, DEMO_NAME, hash);
        console.log(`[demo] ${user ? "Reset" : "Created"} the demo account`);
    } catch (error) {
        console.error("[demo] Could not prepare the demo account:", error);
    }
};
