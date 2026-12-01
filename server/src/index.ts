import { createApp } from './app.js';
import { allFlags } from './flags.js';
import { migrationStatus } from './db/migrations.js';

const PORT = Number(process.env.PORT ?? 18098);
createApp().listen(PORT, '127.0.0.1', () => {
  console.log(`GeoLens AnswerLens API listening on http://127.0.0.1:${PORT}`);
  console.log('flags:', allFlags());
  console.log('tables:', migrationStatus().up);
});
