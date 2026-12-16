// Planted bug: the has-money state dispenses without checking the slot is sold out, so stock goes negative.
public class HasMoneyState implements MachineState {
  public String insert(VendingMachine machine, long coin) {
    machine.addToBalance(coin);
    return "balance " + machine.balance();
  }

  public String select(VendingMachine machine, String code) {
    Slot slot = machine.inventory().find(code);
    if (machine.balance() < slot.price()) return "refused: need " + (slot.price() - machine.balance()) + " more";
    slot.takeOne();
    long change = machine.balance() - slot.price();
    machine.clearBalance();
    machine.setState(VendingMachine.IDLE);
    return "dispensed " + slot.name() + ", change " + change;
  }

  public String cancel(VendingMachine machine) {
    long refund = machine.balance();
    machine.clearBalance();
    machine.setState(VendingMachine.IDLE);
    return "returned " + refund;
  }
}
