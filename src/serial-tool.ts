import path from "path";
import {
  CliTool,
  EventType,
  FunctionNotSupportedException,
  OpenTool,
  OpenToolJsonLoader,
} from "opentool-ts";
import { SerialManager } from "./serial-manager";

export class SerialTool extends CliTool {
  constructor(private readonly manager: SerialManager = new SerialManager()) {
    super();
  }

  async call(name: string, args?: { [key: string]: any }): Promise<{ [key: string]: any }> {
    switch (name) {
      case "listPorts":
        return { ports: await this.manager.listPorts() };
      case "open":
        return { connection: await this.manager.open(args as any) };
      case "close":
        return { connection: await this.manager.close(requireString(args, "connectionId")) };
      case "write":
        return this.manager.write(args as any);
      case "read":
        return this.manager.read(args as any);
      case "request":
        return this.manager.request(args as any);
      case "flush":
        return { connection: await this.manager.flush(requireString(args, "connectionId")) };
      case "drain":
        return { connection: await this.manager.drain(requireString(args, "connectionId")) };
      case "setSignals":
        return {
          connection: await this.manager.setSignals(requireString(args, "connectionId"), pickSignals(args)),
        };
      case "getSignals":
        return { signals: await this.manager.getSignals(requireString(args, "connectionId")) };
      case "get":
        return { connection: this.manager.get(requireString(args, "connectionId")) };
      case "listConnections":
        return { connections: this.manager.listConnections() };
      default:
        return new FunctionNotSupportedException(name).toJson();
    }
  }

  async streamCall(name: string, args: any, sendEvent: (event: string, data: any) => void): Promise<void> {
    if (name !== "subscribe") {
      sendEvent(EventType.ERROR, new FunctionNotSupportedException(name).toJson());
      return;
    }

    await new Promise<void>((resolve) => {
      let unsubscribe: (() => void) | undefined;
      unsubscribe = this.manager.subscribe(
        requireString(args, "connectionId"),
        (event) => {
          sendEvent(EventType.DATA, event);
          if (event.type === "close") {
            unsubscribe?.();
            sendEvent(EventType.DONE, {});
            resolve();
          }
        },
        {
          replayBacklog: args?.replayBacklog !== false,
          encoding: args?.encoding,
        },
      );
    });
  }

  async load(): Promise<OpenTool | null> {
    return new OpenToolJsonLoader().loadFromFile(path.join(__dirname, "opentool.json"));
  }

  async dispose(): Promise<void> {
    await this.manager.dispose();
  }
}

function requireString(args: any, key: string): string {
  const value = args?.[key];
  if (typeof value !== "string" || value.length === 0) throw new Error(`${key} is required`);
  return value;
}

function pickSignals(args: any): Record<string, boolean> {
  const signals: Record<string, boolean> = {};
  for (const key of ["brk", "dtr", "rts", "cts"]) {
    if (typeof args?.[key] === "boolean") signals[key] = args[key];
  }
  return signals;
}
