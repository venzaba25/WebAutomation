// Vercel serverless entry point — wraps the Express app
// Vercel's Node.js runtime exports this as a serverless function handler
import app from "../artifacts/api-server/src/app";

export default app;
