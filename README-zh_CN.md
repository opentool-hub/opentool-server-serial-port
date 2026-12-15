# OpenTool 串口服务

[English](README.md) | 中文

这是基于 Node.js `serialport` 库的 OpenTool server 封装。它通过 OpenTool TypeScript SDK 暴露串口发现、连接管理、读写、请求响应、控制信号和流式事件订阅能力。

## 平台说明

当前 daemon 默认读取名为 `Opentoolfile` 的文件。本仓库同时提供 `Opentoolfile.macos` 和 `Opentoolfile.windows`，用于显式选择平台文件，或后续在 daemon/CLI 中加入按平台自动选择逻辑。

`opentool build` 生成的 `.ots` 包是平台相关的。daemon 会把当前机器的 `os` 和 `cpuArch` 写入 `Opentoolfile.json`，导入或拉取时会检查目标机器是否匹配。由于 `serialport` 使用 native binding，这一点很重要。

## 开发

```bash
npm ci
npm run build
npm run dev
```

runner 会自动注入运行参数：

- `--opentoolServerTag`
- `--opentoolServerHost`
- `--opentoolServerPort`
- `--opentoolServerApiKeys`

当前服务默认使用 `29627` 端口，避免与仍占用 `9627` 的工具冲突。

## OpenTool Functions

| Function | 输入 | 输出 Schema | 说明 |
|---|---|---|---|
| `listPorts` | 无 | `{ ports: SerialPortInfo[] }` | 列出系统可见串口。 |
| `open` | `path: string`, `baudRate: integer`, `dataBits?: integer`, `stopBits?: number`, `parity?: string`, `rtscts?: boolean`, `xon?: boolean`, `xoff?: boolean`, `xany?: boolean`, `hupcl?: boolean`, `lock?: boolean` | `{ connection: SerialConnection }` | 打开串口连接。 |
| `close` | `connectionId: string` | `{ connection: SerialConnection }` | 关闭连接。 |
| `write` | `connectionId: string`, `data: string`, `encoding?: "utf8" \| "hex" \| "base64"`, `drain?: boolean` | `{ bytesWritten: integer, connection: SerialConnection }` | 向串口写入数据。 |
| `read` | `connectionId: string`, `maxBytes?: integer`, `encoding?: "utf8" \| "hex" \| "base64"` | `ReadResult` | 从服务端接收缓冲区读取并消费数据。 |
| `request` | `connectionId: string`, `data: string`, `encoding?: "utf8" \| "hex" \| "base64"`, `responseEncoding?: "utf8" \| "hex" \| "base64"`, `delimiter?: string`, `timeoutMs?: integer`, `maxBytes?: integer` | `RequestResult` | 写入数据并等待响应，直到匹配分隔符、达到最大字节数、收到第一段数据或超时。 |
| `flush` | `connectionId: string` | `{ connection: SerialConnection }` | 清空串口缓冲区，并清空服务端接收缓冲区。 |
| `drain` | `connectionId: string` | `{ connection: SerialConnection }` | 等待待发送数据发送完成。 |
| `setSignals` | `connectionId: string`, `brk?: boolean`, `dtr?: boolean`, `rts?: boolean`, `cts?: boolean` | `{ connection: SerialConnection }` | 设置串口控制信号。 |
| `getSignals` | `connectionId: string` | `{ signals: SerialSignals }` | 获取串口控制信号状态。 |
| `get` | `connectionId: string` | `{ connection: SerialConnection }` | 获取单个连接信息。 |
| `listConnections` | 无 | `{ connections: SerialConnection[] }` | 列出当前 server 进程管理的连接。 |
| `subscribe` | `connectionId: string`, `replayBacklog?: boolean`, `encoding?: "utf8" \| "hex" \| "base64"` | stream: `SerialEvent` | 持续订阅连接事件，直到串口关闭。 |

## Schemas

| Schema | 字段 |
|---|---|
| `SerialPortInfo` | `path: string`, `manufacturer?: string`, `serialNumber?: string`, `pnpId?: string`, `locationId?: string`, `productId?: string`, `vendorId?: string` |
| `SerialConnection` | `connectionId: string`, `path: string`, `baudRate: integer`, `dataBits?: integer`, `stopBits?: number`, `parity?: string`, `isOpen: boolean`, `createdAt: string`, `closedAt?: string`, `bytesRead: integer`, `bytesWritten: integer` |
| `SerialSignals` | `brk?: boolean`, `cts?: boolean`, `dsr?: boolean`, `dtr?: boolean`, `rts?: boolean`, `dcd?: boolean` |
| `SerialEvent` | `type: "open" \| "data" \| "error" \| "close"`, `connectionId: string`, `data?: string`, `encoding?: "utf8" \| "hex" \| "base64"`, `message?: string`, `occurredAt: string` |
| `ReadResult` | `data: string`, `bytesRead: integer` |
| `RequestResult` | `data: string`, `bytesRead: integer`, `timedOut: boolean` |

## 使用 OpenTool 构建

```bash
opentool build -t serial-port:0.1.0
```

平台相关构建应在目标 OS/CPU 架构上执行。如果当前 CLI 只读取 `Opentoolfile`，构建前需要复制或显式选择对应的平台文件。
