/** Out of service: every customer action is refused, and a coin is not taken. */
public class MaintenanceState implements MachineState {
  public String insert(VendingMachine machine, long coin) {
    return "refused: in maintenance";
  }

  public String select(VendingMachine machine, String code) {
    return "refused: in maintenance";
  }

  public String cancel(VendingMachine machine) {
    return "refused: in maintenance";
  }
}
