# Serial Port for OpenTool

English | [中文](README-zh_CN.md)

A serial port implementation for OpenTool, enabling serial port access through the OpenTool protocol.

## Build

### Windows

```bash
dart pub get
dart compile exe bin/opentool_server_serial_port.dart -o build/serial_port.exe
```

### macOS / Linux

```bash
dart pub get
dart compile exe bin/opentool_server_serial_port.dart -o build/serial_port
```

> Before use, copy `libserialport.dylib` and `serialport.dll` from the project root directory to the `build` directory.

## Example

1. Launch the OpenTool Server by running `bin/opentool_server_serial_port.dart`
2. Run `example/client.dart`
