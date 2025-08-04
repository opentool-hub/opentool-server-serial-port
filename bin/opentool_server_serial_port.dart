import 'package:opentool_dart/opentool_dart.dart';
import 'package:serial_port_tool/serial_port_tool.dart';

const int PORT = 9638;

Future<void> main(List<String> args) async {
  Tool tool = SerialPortTool();
  Server server = OpenToolServer(tool, "1.0.0", port: PORT, apiKeys: ["6621c8a3-2110-4e6a-9d62-70ccd467e789", "bb31b6a6-1fda-4214-8cd6-b1403842070c"]);
  await server.start();
}