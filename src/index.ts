import "reflect-metadata";
import { CliArguments, OpenToolServer, Server } from "opentool-ts";
import { SerialTool } from "./serial-tool";

async function main(): Promise<void> {
  const cliArguments = new CliArguments(process.argv.slice(2));
  const server: Server = new OpenToolServer(new SerialTool(), "N/A", {
    ip: "0.0.0.0",
    port: 29627,
    cliArguments,
  });

  await server.start();
}

main().catch((error) => {
  console.error("Failed to start opentool-server-serial-port:", error);
  process.exit(1);
});
