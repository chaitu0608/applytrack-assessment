import 'dotenv/config';

// Values that are visible in this repository. Anyone could use them to forge login tokens.
const PUBLIC_SECRETS = ['dev-only-secret', 'change-me-to-a-long-random-string'];

// Central place for configuration so the rest of the code never reads process.env directly.
const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/applytrack',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Number of reverse proxies in front of the API. Needed so rate limiting sees the
  // visitor's IP instead of the proxy's. Hosts like Render put a proxy in front.
  trustProxy: Number(process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? 1 : 0)),
  // Comma-separated list, e.g. "http://localhost:5173,https://applytrack.vercel.app"
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
};

if (env.nodeEnv === 'production' && PUBLIC_SECRETS.includes(env.jwtSecret.trim())) {
  throw new Error('JWT_SECRET must be set to a private random value in production');
}

export default env;
