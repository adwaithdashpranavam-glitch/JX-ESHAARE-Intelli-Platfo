import { db } from './index.ts';
import { users } from './schema.ts';

export const SOVEREIGN_MASTER_EMAIL = 'adwaithdashuae@gmail.com';

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const isMaster = email.trim().toLowerCase() === SOVEREIGN_MASTER_EMAIL.toLowerCase();

    const result = await db.insert(users)
      .values({
        uid,
        email: email.trim().toLowerCase(),
        displayName: isMaster ? (displayName || 'Master Adwaith Das (Leo)') : (displayName || 'Guest User'),
        callsign: isMaster ? 'Leo' : 'Observer',
        role: isMaster ? 'sovereign_master' : 'restricted_observer',
        isSovereignRoot: isMaster,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email.trim().toLowerCase(),
          displayName: isMaster ? (displayName || 'Master Adwaith Das (Leo)') : (displayName || 'Guest User'),
          callsign: isMaster ? 'Leo' : 'Observer',
          role: isMaster ? 'sovereign_master' : 'restricted_observer',
          isSovereignRoot: isMaster,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Error synchronizing user to Cloud SQL:', error);
    throw new Error('Database operation failed', { cause: error });
  }
}
