# Serial Port for OpenTool

[English](README.md) | 中文

OpenTool的串口，允许使用OpenTool的方式访问串口

## 构建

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

- 说用前，需要把根目录的`libserialport.dylib`和`serialport.dll`复制到`build`目录内

## 示例

1. 拉起OpenTool Server，也即运行 `bin/opentool_server_serial_port.dart`
2. 运行 `example/client.dart`