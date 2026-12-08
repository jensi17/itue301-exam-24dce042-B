require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const { notFound, errorHandler } = require('./middleware/errorHandler');
require('./listeners/reminderListener'); // register the event listener once at startup

const app = express();

app.use(requestLogger);
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10kb' }));

app.use('/api/v1', require('./routes'));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`[SERVER] MediSlot API running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('[DB] Connection failed:', err.message);
    process.exit(1);
  });
