public class IdleState implements MachineState {
  public String insert(VendingMachine machine, long coin) {
    machine.addToBalance(coin);
    machine.setState(VendingMachine.HAS_MONEY);
    return "balance " + machine.balance();
  }

  public String select(VendingMachine machine, String code) {
    return "refused: insert money first";
  }

  public String cancel(VendingMachine machine) {
    return "nothing to return";
  }
}
