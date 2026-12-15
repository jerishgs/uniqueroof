// One-time bootstrap: creates the first administrator. Refuses to run if an admin already exists.
// Usage (password is prompted, never passed as an argument or stored):
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node --experimental-strip-types scripts/create-admin.ts you@example.com "Your Name"
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import { createInterface } from "node:readline/promises";

const [email, ...nameParts] = process.argv.slice(2);
if (!email || nameParts.length === 0) {
  console.error('Usage: create-admin.ts <email> "<name>"');
  process.exit(1);
}

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
const supabase = createClient(url, key, { auth: { persistSession: false } });

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question("New admin password (min 12, upper, lower, digit): ");
rl.close();
if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
  console.error("Password does not meet the policy");
  process.exit(1);
}

const { count } = await supabase.from("users").select("id", { count: "exact", head: true }).eq("role", "ADMIN");
if ((count ?? 0) > 0) {
  console.error("An administrator already exists. Refusing to create another.");
  process.exit(1);
}

const { error } = await supabase.from("users").insert({
  name: nameParts.join(" "),
  email: email.toLowerCase(),
  password_hash: await bcrypt.hash(password, 12),
  role: "ADMIN",
});
if (error) {
  console.error("Insert failed:", error.message);
  process.exit(1);
}
console.log("Administrator created.");
