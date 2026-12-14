import dotenv from "dotenv";
import app from "./app";
import { config } from "./config";
import { connectDatabase } from "./config/database";

dotenv.config();

const port = config.port;

app.listen(port, () => {
  console.log(`Backend server listening on port ${port}`);

  if (!config.mongoUri) {
    console.warn("MONGODB_URI is not configured; database-dependent API requests will return HTTP 503.");
    return;
  }

  void connectDatabase().catch(() => {
    console.error("Backend is running without a database connection; database-dependent API requests will return HTTP 503.");
  });
});
