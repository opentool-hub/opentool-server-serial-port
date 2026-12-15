export type DataEncoding = "utf8" | "hex" | "base64";

export interface SerialPortInfo {
  path: string;
  manufacturer?: string;
  serialNumber?: string;
  pnpId?: string;
  locationId?: string;
  productId?: string;
  vendorId?: string;
}

export interface OpenSerialArgs {
  path: string;
  baudRate: number;
  dataBits?: 5 | 6 | 7 | 8;
  stopBits?: 1 | 1.5 | 2;
  parity?: "none" | "even" | "mark" | "odd" | "space";
  rtscts?: boolean;
  xon?: boolean;
  xoff?: boolean;
  xany?: boolean;
  hupcl?: boolean;
  lock?: boolean;
}

export interface SerialConnection {
  connectionId: string;
  path: string;
  baudRate: number;
  dataBits?: number;
  stopBits?: number;
  parity?: string;
  isOpen: boolean;
  createdAt: string;
  closedAt?: string;
  bytesRead: number;
  bytesWritten: number;
}

export interface SerialSignals {
  brk?: boolean;
  cts?: boolean;
  dsr?: boolean;
  dtr?: boolean;
  rts?: boolean;
  dcd?: boolean;
}

export interface SerialEvent {
  type: "open" | "data" | "error" | "close";
  connectionId: string;
  data?: string;
  encoding?: DataEncoding;
  message?: string;
  occurredAt: string;
}

export interface WriteSerialArgs {
  connectionId: string;
  data: string;
  encoding?: DataEncoding;
  drain?: boolean;
}

export interface ReadSerialArgs {
  connectionId: string;
  maxBytes?: number;
  encoding?: DataEncoding;
}

export interface RequestSerialArgs {
  connectionId: string;
  data: string;
  encoding?: DataEncoding;
  responseEncoding?: DataEncoding;
  delimiter?: string;
  timeoutMs?: number;
  maxBytes?: number;
}
