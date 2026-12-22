import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Étape F4.1 : rappels de séance par e-mail, environ 24 h avant (convex/reminders.ts). Seuls les
// comptes qui ont activé les rappels dans les paramètres sont concernés.
crons.hourly("rappels de séance", { minuteUTC: 0 }, internal.reminders.sendDue);

export default crons;
