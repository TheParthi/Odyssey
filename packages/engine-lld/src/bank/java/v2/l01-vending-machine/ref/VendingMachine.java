public class VendingMachine {
  static final MachineState IDLE = new IdleState();
  static final MachineState HAS_MONEY = new HasMoneyState();
  static final MachineState MAINTENANCE = new MaintenanceState();

  private MachineState state = IDLE;
  private long balance = 0;
  private final Inventory inventory = new Inventory();

  public Inventory inventory() { return inventory; }
  public long balance() { return balance; }
  void addToBalance(long coin) { balance += coin; }
  void clearBalance() { balance = 0; }
  void setState(MachineState next) { state = next; }

  public String insert(long coin) {
    if (coin != 5 && coin != 10 && coin != 25 && coin != 100) throw new IllegalArgumentException("Coin " + coin + " not accepted");
    return state.insert(this, coin);
  }

  public String select(String code) {
    return state.select(this, code);
  }

  public String cancel() {
    return state.cancel(this);
  }

  public String setMaintenance(boolean on) {
    if (on) {
      if (state == MAINTENANCE) return "already in maintenance";
      if (balance > 0) return "refused: return " + balance + " first";
      state = MAINTENANCE;
      return "maintenance on";
    }
    if (state != MAINTENANCE) throw new IllegalArgumentException("Machine is not in maintenance");
    state = IDLE;
    return "maintenance off";
  }
}
