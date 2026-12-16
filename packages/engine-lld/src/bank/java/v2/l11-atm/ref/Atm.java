public class Atm {
  static final int MAX_PIN_TRIES = 3;
  static final AtmState IDLE = new IdleState();
  static final AtmState CARD_IN = new CardInsertedState();
  static final AtmState AUTHENTICATED = new AuthenticatedState();

  private final BankService bank;
  private final CashDispenser cash;
  private AtmState state = IDLE;
  private Account account = null;
  private int tries = 0;

  Atm(BankService bank, CashDispenser cash) {
    this.bank = bank;
    this.cash = cash;
  }

  BankService bank() { return bank; }
  CashDispenser cash() { return cash; }
  void setState(AtmState next) { state = next; }
  int tries() { return tries; }
  int recordWrongPin() { return ++tries; }

  /** A recognised card goes in: fresh PIN tries, waiting for the PIN. */
  void acceptCard(Account inserted) {
    account = inserted;
    tries = 0;
    state = CARD_IN;
  }

  public String insert(String card) { return state.insert(this, card); }
  public String pin(String pin) { return state.pin(this, pin); }
  public String withdraw(long amount) { return state.withdraw(this, amount); }
  public String balance() { return state.balance(this); }
  public String eject() { return state.eject(this); }

  Account current() {
    if (account == null) throw new IllegalArgumentException("No card in the machine");
    return account;
  }

  void reset() {
    account = null;
    tries = 0;
    state = IDLE;
  }
}
