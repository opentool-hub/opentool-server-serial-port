import 'package:opentool_dart/opentool_dart.dart';
import 'model.dart';
import 'serial_port_util.dart';

class SerialPortTool extends Tool {
  SerialPortUtil serialUtil = SerialPortUtil();

  @override
  Future<Map<String, dynamic>> call(String name, Map<String, dynamic>? arguments) async {
    try {
      if (name == "getAvailablePorts") {
        List<String> availablePorts = SerialPortUtil.getAvailablePorts();
        return {"availablePorts": availablePorts};
      } else if (name == "openPort" && arguments != null) {
        String name = arguments["name"];
        int baudRate = arguments["baudRate"] ?? 9600;
        int bits = arguments["bits"] ?? 8;
        String parity = arguments["parity"] ?? "none";
        int stopBits = arguments["stopBits"] ?? 1;
        int rts = arguments["rts"] ?? 1;
        int cts = arguments["cts"] ?? 0;
        int dtr = arguments["dtr"] ?? 1;
        int dsr = arguments["dsr"] ?? 1;
        int xonXoff = arguments["xonXoff"] ?? 0;
        bool openStatus = serialUtil.openPort(name, baudRate: baudRate,
          bits: bits,
          parity: parity,
          stopBits: stopBits,
          rts: rts,
          cts: cts,
          dtr: dtr,
          dsr: dsr,
          xonXoff: xonXoff
        );
        return {"openStatus": openStatus};
      } else if (name == "writeCommand" && arguments != null) {
        String command = arguments["command"];
        int timeout = arguments["timeout"] ?? 1000;
        int byteWritenCount = serialUtil.writeCommand(
            command, timeout: timeout);
        return {"byteWritenCount": byteWritenCount};
      } else if (name == "readData" && arguments != null) {
        int bufferBytes = arguments["bufferBytes"] ?? 10000;
        int timeout = arguments["timeout"] ?? -1;
        String data = serialUtil.readData(bufferBytes: bufferBytes, timeout: timeout);
        return {"data": data};
      } else if (name == "closePort") {
        bool closeStatus = serialUtil.closePort();
        return {"close status": closeStatus};
      } else {
        return FunctionNotSupportedException(functionName: name).toJson();
      }
    } catch (e) {
      return {"error": e.toString()};
    }
  }

  @override
  Future<OpenTool?> load() async {
    List<FunctionModel> functionModelList = [
      FunctionModel(
          name: "getAvailablePorts",
          description: "Get available serial ports list.",
          parameters: [],
          return_: Return(
              name: "availablePorts",
              description: "Available serial ports list",
              schema: Schema(type: SchemaType.ARRAY, description: "serial port name", items: Schema(type: SchemaType.STRING)
              )
          )
      ),
      FunctionModel(
          name: "openPort",
          description: "open the serial port by name.",
          parameters: [
            Parameter(name: "name", description: "Serial port name", schema: Schema(type: SchemaType.STRING), required: true),
            Parameter(name: "baudRate", description: "Baud rate, default 9600", schema: Schema(type: SchemaType.INTEGER), required: false),
            Parameter(name: "bits", description: "Data bits, default 8", schema: Schema(type: SchemaType.INTEGER), required: false),
            Parameter(name: "parity", description: "Parity setting, include `${ParityType.NONE}`, `${ParityType.ODD}`, `${ParityType.EVEN}`, `${ParityType.MARK}`, `${ParityType.SPACE}`, default `${ParityType.NONE}`", schema: Schema(type: SchemaType.STRING), required: false),
            Parameter(name: "stopBits", description: "Stop bits, default 1", schema: Schema(type: SchemaType.INTEGER), required: false),
            Parameter(name: "rts", description: "RTS pin behaviour, default 1", schema: Schema(type: SchemaType.INTEGER), required: false),
            Parameter(name: "cts", description: "CTS pin behaviour, default 0", schema: Schema(type: SchemaType.INTEGER), required: false),
            Parameter(name: "dtr", description: "DTR pin behaviour, default 1", schema: Schema(type: SchemaType.INTEGER), required: false),
            Parameter(name: "dsr", description: "DSR pin behaviour, default 1", schema: Schema(type: SchemaType.INTEGER), required: false),
            Parameter(name: "xonXoff", description: "XON/XOFF, default 0", schema: Schema(type: SchemaType.INTEGER), required: false)
          ],
          return_: Return(
              name: "openStatus",
              description: "Open is successful or not",
              schema: Schema(type: SchemaType.BOOLEAN, description: "false for failure, 1 for successful")
          )
      ),
      FunctionModel(
          name: "writeCommand",
          description: "Write commands included '/n' to serial port has been opened.",
          parameters: [
            Parameter(name: "command", description: "Command to write, can be with '/n'.", schema: Schema(type: SchemaType.STRING), required: true),
            Parameter(name: "timeout", description: "Timeout for write command, default 1000 ms", schema: Schema(type: SchemaType.INTEGER), required: false)
          ],
          return_: Return(
              name: "byteWritenCount",
              description: "The count of bytes written to serial port",
              schema: Schema(type: SchemaType.INTEGER)
          )
      ),
      FunctionModel(
          name: "readData",
          description: "Read data string by utf-8 from serial port.",
          parameters: [
            Parameter(name: "bufferBytes", description: "buffer size in bytes, default 10000", schema: Schema(type: SchemaType.INTEGER), required: false),
            Parameter(name: "timeout", description: "Timeout for read data, unit ms, default -1", schema: Schema(type: SchemaType.INTEGER), required: false)
          ],
          return_: Return(
              name: "data",
              description: "Data read from serial port",
              schema: Schema(type: SchemaType.STRING)
          )
      ),
      FunctionModel(
          name: "closePort",
          description: "Close current serial port.",
          parameters: [],
          return_: Return(
              name: "close status",
              description: "Close is successful or not",
              schema: Schema(type: SchemaType.BOOLEAN, description: "false for failure, 1 for successful")
          )
      ),
    ];

    return OpenTool(
      opentool: "1.0.0",
      info: Info(title: "Serial Port", version: "1.0.0", description: "Serial port tool for communication with serial port."),
      functions: functionModelList
    );
  }
}