import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import coursesRouter from './routes/courses.js';
import studentsRouter from './routes/students.js';
import materialsRouter from './routes/materials.js';
import assignmentsRouter from './routes/assignments.js';
import gradesRouter from './routes/grades.js';
import readingsRouter from './routes/readings.js';
import dashboardRouter from './routes/dashboard.js';
import exportsRouter from './routes/exports.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api/courses', coursesRouter);
app.use('/api/students', studentsRouter);
app.use('/api/materials', materialsRouter);
app.use('/api/assignments', assignmentsRouter);
app.use('/api/grades', gradesRouter);
app.use('/api/readings', readingsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/exports', exportsRouter);

app.get('/api/health', (req, res) => res.json({ ok: true }));

const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) next();
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Dinar Course Manager API listening on http://localhost:${PORT}`);
});
