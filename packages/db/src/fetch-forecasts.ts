import { fetchAllForecasts } from './forecast';

fetchAllForecasts()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Forecast fetch failed:', err);
    process.exit(1);
  });
