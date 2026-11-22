import dotenv from "dotenv";
import app from "./app.js";

dotenv.config();

const rawPort = process.env.PORT ?? "3000";
const port = Number(rawPort);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT value: ${rawPort}. PORT must be an integer from 1 to 65535.`);
}

app.listen(port, () => {
  console.log(`Library Book API listening on port ${port}`);
});
