import express from 'express';
import cors from 'cors';
import session from 'express-session';
import { router } from './routes.js';
import 'dotenv/config';

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET!,
  resave: false,
  saveUninitialized: true,
}));

app.use(router);

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
