import express from 'express';
import phoneRoutes from './routes/phoneRoutes';
import experianRoutes from './routes/experianRoutes';

const app = express();
app.use(express.json());

app.use('/api', phoneRoutes);
app.use('/api', experianRoutes);

app.get('/', (req, res) => {
  res.send('API is running');
});

const PORT = process.env.PORT || 3000;

async function startServer(): Promise<void> {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
