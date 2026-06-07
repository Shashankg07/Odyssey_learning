import { connectDb } from "./config/db.js";
import { User } from "./models/User.js";

await connectDb();

const email = "demo@odyssey.dev";
const password = "password123";

let user = await User.findOne({ email });

if (!user) {
  user = await User.register({ name: "Demo User", email, password });
}

console.log(`Demo user ready: ${email} / ${password}`);
process.exit(0);
