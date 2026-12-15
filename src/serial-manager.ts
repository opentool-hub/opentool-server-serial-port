import { randomUUID } from "crypto";
import { SerialPort } from "serialport";
import {
  DataEncoding,
  OpenSerialArgs,
  ReadSerialArgs,
  RequestSerialArgs,
  SerialConnection,
  SerialEvent,
  SerialPortInfo,
  SerialSignals,
  WriteSerialArgs,
} from "./types";

type SerialPortInstance = InstanceType<typeof SerialPort>;
type RawSubscriber = (event: RawSerialEvent) => void;

interface RawSerialEvent {
  type: "open" | "data" | "error" | "close";
  data?: Buffer;
  message?: string;
  occurredAt: string;
}

interface ConnectionRecord {
  port: SerialPortInstance;
  info: SerialConnection;
  readBuffer: Buffer;
  backlog: RawSerialEvent[];
  subscribers: Set<RawSubscriber>;
}

const DEFAULT_ENCODING: DataEncoding = "utf8";
const DEFAULT_TIMEOUT_MS = 1000;
const MAX_BACKLOG_EVENTS = 200;
const MAX_READ_BUFFER_BYTES = 1024 * 1024;

export class SerialManager {
  private readonly connections = new Map<string, ConnectionRecord>();

  async listPorts(): Promise<SerialPortInfo[]> {
    return SerialPort.list();
  }

  async open(args: OpenSerialArgs): Promise<SerialConnection> {
    if (!args || typeof args.path !== "string" || args.path.length === 0) {
      throw new Error("path is required");
    }
    if (!Number.isFinite(args.baudRate) || args.baudRate <= 0) {
      throw new Error("baudRate is required");
    }

    const connectionId = randomUUID();
    const port = new SerialPort({
      path: args.path,
      baudRate: args.baudRate,
      dataBits: args.dataBits,
      stopBits: args.stopBits,
      parity: args.parity,
      rtscts: args.rtscts,
      xon: args.xon,
      xoff: args.xoff,
      xany: args.xany,
      hupcl: args.hupcl,
      lock: args.lock,
      autoOpen: false,
    });

    const record: ConnectionRecord = {
      port,
      readBuffer: Buffer.alloc(0),
      backlog: [],
      subscribers: new Set(),
      info: {
        connectionId,
        path: args.path,
        baudRate: args.baudRate,
        dataBits: args.dataBits,
        stopBits: args.stopBits,
        parity: args.parity,
        isOpen: false,
        createdAt: new Date().toISOString(),
        bytesRead: 0,
        bytesWritten: 0,
      },
    };

    this.connections.set(connectionId, record);
    this.bindEvents(connectionId, record);

    try {
      await callbackToPromise((done) => port.open(done));
      record.info.isOpen = true;
      this.publish(record, { type: "open", occurredAt: new Date().toISOString() });
      return { ...record.info };
    } catch (error) {
      this.connections.delete(connectionId);
      throw error;
    }
  }

  async close(connectionId: string): Promise<SerialConnection> {
    const record = this.requireConnection(connectionId);
    if (!record.info.isOpen) return { ...record.info };

    await callbackToPromise<void>((done) => record.port.close(done));
    record.info.isOpen = false;
    record.info.closedAt = new Date().toISOString();
    return { ...record.info };
  }

  async write(args: WriteSerialArgs): Promise<{ bytesWritten: number; connection: SerialConnection }> {
    const record = this.requireOpenConnection(args.connectionId);
    const payload = decodeData(args.data, args.encoding);

    await callbackToPromise<void>((done) => record.port.write(payload, done));
    if (args.drain !== false) {
      await callbackToPromise<void>((done) => record.port.drain(done));
    }

    record.info.bytesWritten += payload.length;
    return { bytesWritten: payload.length, connection: { ...record.info } };
  }

  read(args: ReadSerialArgs): { data: string; bytesRead: number } {
    const record = this.requireConnection(args.connectionId);
    const maxBytes = normalizeOptionalPositiveInteger(args.maxBytes, "maxBytes");
    const bytesToRead = maxBytes == null ? record.readBuffer.length : Math.min(maxBytes, record.readBuffer.length);
    const chunk = record.readBuffer.subarray(0, bytesToRead);
    record.readBuffer = record.readBuffer.subarray(bytesToRead);

    return {
      data: encodeData(chunk, args.encoding),
      bytesRead: chunk.length,
    };
  }

  async request(args: RequestSerialArgs): Promise<{ data: string; bytesRead: number; timedOut: boolean }> {
    const record = this.requireOpenConnection(args.connectionId);
    const requestEncoding = args.encoding ?? DEFAULT_ENCODING;
    const responseEncoding = args.responseEncoding ?? DEFAULT_ENCODING;
    const delimiter = args.delimiter == null ? undefined : Buffer.from(args.delimiter, responseEncoding);
    const maxBytes = normalizeOptionalPositiveInteger(args.maxBytes, "maxBytes");
    const timeoutMs = normalizeOptionalPositiveInteger(args.timeoutMs, "timeoutMs") ?? DEFAULT_TIMEOUT_MS;
    const chunks: Buffer[] = [];

    return new Promise((resolve, reject) => {
      let settled = false;
      const cleanup = this.subscribeRaw(args.connectionId, onEvent, { replayBacklog: false });
      const timer = setTimeout(() => finish(true), timeoutMs);

      const finish = (timedOut: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        const data = Buffer.concat(chunks);
        resolve({ data: encodeData(data, responseEncoding), bytesRead: data.length, timedOut });
      };

      function onEvent(event: RawSerialEvent): void {
        if (event.type === "error") {
          reject(new Error(event.message || "Serial port error"));
          return;
        }
        if (event.type === "close") {
          finish(false);
          return;
        }
        if (event.type !== "data" || event.data == null) return;

        chunks.push(event.data);
        const data = Buffer.concat(chunks);
        if (maxBytes != null && data.length >= maxBytes) finish(false);
        else if (delimiter != null && data.indexOf(delimiter) >= 0) finish(false);
        else if (delimiter == null && maxBytes == null) finish(false);
      }

      this.write({
        connectionId: args.connectionId,
        data: args.data,
        encoding: requestEncoding,
        drain: true,
      }).catch((error) => {
        if (!settled) {
          clearTimeout(timer);
          cleanup();
          reject(error);
        }
      });
    });
  }

  async flush(connectionId: string): Promise<SerialConnection> {
    const record = this.requireOpenConnection(connectionId);
    await callbackToPromise<void>((done) => record.port.flush(done));
    record.readBuffer = Buffer.alloc(0);
    return { ...record.info };
  }

  async drain(connectionId: string): Promise<SerialConnection> {
    const record = this.requireOpenConnection(connectionId);
    await callbackToPromise<void>((done) => record.port.drain(done));
    return { ...record.info };
  }

  async setSignals(connectionId: string, signals: SerialSignals): Promise<SerialConnection> {
    const record = this.requireOpenConnection(connectionId);
    await callbackToPromise<void>((done) => record.port.set(signals, done));
    return { ...record.info };
  }

  async getSignals(connectionId: string): Promise<SerialSignals> {
    const record = this.requireOpenConnection(connectionId);
    return callbackToPromise<SerialSignals>((done) => record.port.get(done));
  }

  get(connectionId: string): SerialConnection {
    return { ...this.requireConnection(connectionId).info };
  }

  listConnections(): SerialConnection[] {
    return [...this.connections.values()].map((record) => ({ ...record.info }));
  }

  subscribe(
    connectionId: string,
    onEvent: (event: SerialEvent) => void,
    options?: { replayBacklog?: boolean; encoding?: DataEncoding },
  ): () => void {
    const encoding = options?.encoding ?? DEFAULT_ENCODING;
    return this.subscribeRaw(
      connectionId,
      (event) => onEvent(toSerialEvent(connectionId, event, encoding)),
      options,
    );
  }

  async dispose(): Promise<void> {
    await Promise.all(
      [...this.connections.values()].map(async (record) => {
        if (!record.info.isOpen) return;
        try {
          await callbackToPromise<void>((done) => record.port.close(done));
        } catch {
          // Dispose is best-effort so server shutdown can continue.
        }
      }),
    );
    this.connections.clear();
  }

  private subscribeRaw(
    connectionId: string,
    onEvent: RawSubscriber,
    options?: { replayBacklog?: boolean },
  ): () => void {
    const record = this.requireConnection(connectionId);
    record.subscribers.add(onEvent);

    if (options?.replayBacklog !== false) {
      for (const event of record.backlog) onEvent(event);
    }

    return () => {
      record.subscribers.delete(onEvent);
    };
  }

  private bindEvents(connectionId: string, record: ConnectionRecord): void {
    record.port.on("data", (data: Buffer) => {
      record.info.bytesRead += data.length;
      record.readBuffer = Buffer.concat([record.readBuffer, data]);
      if (record.readBuffer.length > MAX_READ_BUFFER_BYTES) {
        record.readBuffer = record.readBuffer.subarray(record.readBuffer.length - MAX_READ_BUFFER_BYTES);
      }
      this.publish(record, { type: "data", data, occurredAt: new Date().toISOString() });
    });

    record.port.on("error", (error: Error) => {
      this.publish(record, {
        type: "error",
        message: error.message,
        occurredAt: new Date().toISOString(),
      });
    });

    record.port.on("close", () => {
      record.info.isOpen = false;
      record.info.closedAt = record.info.closedAt ?? new Date().toISOString();
      this.publish(record, { type: "close", occurredAt: new Date().toISOString() });
    });
  }

  private publish(record: ConnectionRecord, event: RawSerialEvent): void {
    record.backlog.push(event);
    if (record.backlog.length > MAX_BACKLOG_EVENTS) record.backlog.shift();
    for (const subscriber of [...record.subscribers]) subscriber(event);
  }

  private requireConnection(connectionId: string): ConnectionRecord {
    const record = this.connections.get(connectionId);
    if (!record) throw new Error(`connection not found: ${connectionId}`);
    return record;
  }

  private requireOpenConnection(connectionId: string): ConnectionRecord {
    const record = this.requireConnection(connectionId);
    if (!record.info.isOpen) throw new Error(`connection is not open: ${connectionId}`);
    return record;
  }
}

function decodeData(data: string, encoding: DataEncoding = DEFAULT_ENCODING): Buffer {
  if (typeof data !== "string") throw new Error("data must be a string");
  if (encoding === "hex") return Buffer.from(data.replace(/\s+/g, ""), "hex");
  return Buffer.from(data, encoding);
}

function encodeData(data: Buffer, encoding: DataEncoding = DEFAULT_ENCODING): string {
  return data.toString(encoding);
}

function normalizeOptionalPositiveInteger(value: unknown, name: string): number | undefined {
  if (value == null || value === "") return undefined;
  const parsed = typeof value === "number" ? value : Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed) || parsed < 0) throw new Error(`${name} must be a positive integer`);
  return parsed;
}

function toSerialEvent(connectionId: string, event: RawSerialEvent, encoding: DataEncoding): SerialEvent {
  return {
    type: event.type,
    connectionId,
    data: event.data == null ? undefined : encodeData(event.data, encoding),
    encoding: event.data == null ? undefined : encoding,
    message: event.message,
    occurredAt: event.occurredAt,
  };
}

function callbackToPromise<T>(run: (done: (error: Error | null | undefined, result?: T) => void) => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    run((error, result) => {
      if (error) reject(error);
      else resolve(result as T);
    });
  });
}
