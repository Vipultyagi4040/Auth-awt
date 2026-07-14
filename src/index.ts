import app from './app';
import { connectDB } from './db/mongoose';
import { env } from './config/env';

connectDB().then(() => {
  app.listen(env.port, () => {
    console.log(`[server] Listening on http://localhost:${env.port}`);
  });
});
