import dotenv from "dotenv";
dotenv.config();

const { validateAuthConfiguration } = await import("./auth/tokens.js");
validateAuthConfiguration();

const rawPort = process.env.PORT ?? "3000";
const port = Number(rawPort);

if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Invalid PORT value. PORT must be an integer from 1 to 65535.");
}

const { default: app } = await import("./app.js");

app.listen(port, () => {
  console.log(`Library Book API listening on port ${port}`);
});
