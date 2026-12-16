/** What the machine does depends on its state. */
public interface MachineState {
  String insert(VendingMachine m, long coin);
  String select(VendingMachine m, String code);
  String cancel(VendingMachine m);
}
