import { Activity } from '../models/Activity.js';

export async function logActivity(ownerId, type, title, detail = '') {
  try {
    await Activity.create({ ownerId, type, title, detail });
  } catch {
    // Activity logging should never break primary user actions.
  }
}
