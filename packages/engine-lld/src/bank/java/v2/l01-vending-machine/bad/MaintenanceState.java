// Planted bug: the maintenance state still adds an inserted coin to the balance, so the money is lost into the machine.
/** Out of service: every customer action is refused, and a coin is not taken. */
public class MaintenanceState implements MachineState {
  public String insert(VendingMachine machine, long coin) {
    machine.addToBalance(coin);
    return "refused: in maintenance";
  }

  public String select(VendingMachine machine, String code) {
    return "refused: in maintenance";
  }

  public String cancel(VendingMachine machine) {
    return "refused: in maintenance";
  }
}
