# OpenTool Serial Port Server

English | [中文](README-zh_CN.md)

OpenTool server wrapper for the Node.js `serialport` library. It exposes serial port discovery, connection management, reads, writes, request/response calls, control signals, and streaming events through the OpenTool TypeScript SDK.

## Platform Notes

The current daemon reads a file named `Opentoolfile` by default. This repository also includes `Opentoolfile.macos` and `Opentoolfile.windows` as platform-specific build entry files for projects that choose a file explicitly or add platform selection in the daemon/CLI.

The `.ots` package produced by `opentool build` is platform-specific. The daemon records the current `os` and `cpuArch` into `Opentoolfile.json`, and import/pull checks that the target machine matches. This matters because `serialport` uses native bindings.

## Development

```bash
npm ci
npm run build
npm run dev
```

The runner injects runtime options automatically:

- `--opentoolServerTag`
- `--opentoolServerHost`
- `--opentoolServerPort`
- `--opentoolServerApiKeys`

This server defaults to port `29627` to avoid collisions with tools that still use `9627`.

## OpenTool Functions

| Function | Input | Output Schema | Description |
|---|---|---|---|
| `listPorts` | none | `{ ports: SerialPortInfo[] }` | List visible serial ports. |
| `open` | `path: string`, `baudRate: integer`, `dataBits?: integer`, `stopBits?: number`, `parity?: string`, `rtscts?: boolean`, `xon?: boolean`, `xoff?: boolean`, `xany?: boolean`, `hupcl?: boolean`, `lock?: boolean` | `{ connection: SerialConnection }` | Open a serial port connection. |
| `close` | `connectionId: string` | `{ connection: SerialConnection }` | Close an open connection. |
| `write` | `connectionId: string`, `data: string`, `encoding?: "utf8" \| "hex" \| "base64"`, `drain?: boolean` | `{ bytesWritten: integer, connection: SerialConnection }` | Write data to a connection. |
| `read` | `connectionId: string`, `maxBytes?: integer`, `encoding?: "utf8" \| "hex" \| "base64"` | `ReadResult` | Read and consume data from the server-side receive buffer. |
| `request` | `connectionId: string`, `data: string`, `encoding?: "utf8" \| "hex" \| "base64"`, `responseEncoding?: "utf8" \| "hex" \| "base64"`, `delimiter?: string`, `timeoutMs?: integer`, `maxBytes?: integer` | `RequestResult` | Write data and wait for a response until delimiter, max bytes, first data event, or timeout. |
| `flush` | `connectionId: string` | `{ connection: SerialConnection }` | Flush port buffers and clear the server-side receive buffer. |
| `drain` | `connectionId: string` | `{ connection: SerialConnection }` | Wait until pending writes are transmitted. |
| `setSignals` | `connectionId: string`, `brk?: boolean`, `dtr?: boolean`, `rts?: boolean`, `cts?: boolean` | `{ connection: SerialConnection }` | Set serial control signals. |
| `getSignals` | `connectionId: string` | `{ signals: SerialSignals }` | Get serial control signal states. |
| `get` | `connectionId: string` | `{ connection: SerialConnection }` | Get one managed connection. |
| `listConnections` | none | `{ connections: SerialConnection[] }` | List connections managed by this server process. |
| `subscribe` | `connectionId: string`, `replayBacklog?: boolean`, `encoding?: "utf8" \| "hex" \| "base64"` | stream: `SerialEvent` | Stream connection events until the port closes. |

## Schemas

| Schema | Fields |
|---|---|
| `SerialPortInfo` | `path: string`, `manufacturer?: string`, `serialNumber?: string`, `pnpId?: string`, `locationId?: string`, `productId?: string`, `vendorId?: string` |
| `SerialConnection` | `connectionId: string`, `path: string`, `baudRate: integer`, `dataBits?: integer`, `stopBits?: number`, `parity?: string`, `isOpen: boolean`, `createdAt: string`, `closedAt?: string`, `bytesRead: integer`, `bytesWritten: integer` |
| `SerialSignals` | `brk?: boolean`, `cts?: boolean`, `dsr?: boolean`, `dtr?: boolean`, `rts?: boolean`, `dcd?: boolean` |
| `SerialEvent` | `type: "open" \| "data" \| "error" \| "close"`, `connectionId: string`, `data?: string`, `encoding?: "utf8" \| "hex" \| "base64"`, `message?: string`, `occurredAt: string` |
| `ReadResult` | `data: string`, `bytesRead: integer` |
| `RequestResult` | `data: string`, `bytesRead: integer`, `timedOut: boolean` |

## Build With OpenTool

```bash
opentool build -t serial-port:0.1.0
```

For platform-specific builds, build on the target OS/CPU architecture. If your CLI only reads `Opentoolfile`, copy or select the desired platform file before building.
