// Creates a demo user with sample applications: npm run seed
import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import User from './models/User.js';
import Application from './models/Application.js';

const DEMO = { name: 'Demo User', email: 'demo@applytrack.dev', password: 'demo12345' };
// Real company names, invented applications. The note makes that visible in the UI.
const DEMO_NOTE = 'Demo data: not a real application.';
const daysAgo = (n) => new Date(Date.now() - n * 86400000);
const daysAhead = (n) => new Date(Date.now() + n * 86400000);

async function seed() {
  await connectDB(env.mongoUri);
  // Reset the demo account so the script can be run repeatedly.
  const existing = await User.findOne({ email: DEMO.email });
  if (existing) {
    await Application.deleteMany({ user: existing._id });
    await existing.deleteOne();
  }

  const user = await User.create(DEMO);
  await Application.insertMany(
    [
      { company: 'Frigga Cloud', role: 'Software Developer Intern', status: 'interview', location: 'Remote', appliedDate: daysAgo(3), followUpDate: daysAhead(2) },
      { company: 'Stripe', role: 'Frontend Engineer Intern', status: 'applied', location: 'Bengaluru', appliedDate: daysAgo(10), followUpDate: daysAhead(4) },
      { company: 'Razorpay', role: 'Backend Intern', status: 'rejected', location: 'Bengaluru', appliedDate: daysAgo(25) },
      { company: 'Atlassian', role: 'SDE Intern', status: 'offer', location: 'Remote', salary: '₹80k/month', appliedDate: daysAgo(40) },
      { company: 'Zerodha', role: 'Full Stack Intern', status: 'wishlist', location: 'Bengaluru', jobUrl: 'https://zerodha.com/careers' },
      { company: 'Postman', role: 'Developer Intern', status: 'applied', location: 'Bengaluru', appliedDate: daysAgo(5) },
    ].map((a) => ({ ...a, notes: DEMO_NOTE, user: user._id }))
  );
  console.log(`Seeded demo user ${DEMO.email} / ${DEMO.password}`);
  await disconnectDB();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
