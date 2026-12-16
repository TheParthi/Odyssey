import java.util.Map;

public class AuthenticatedState implements AtmState {
  public String insert(Atm atm, String card) {
    return "refused: card already inserted";
  }

  public String pin(Atm atm, String pin) {
    return "PIN already accepted";
  }

  public String withdraw(Atm atm, long amount) {
    if (amount % 100 != 0) return "refused: amount must be a multiple of 100";
    Account account = atm.current();
    if (amount > account.balance()) return "refused: insufficient funds";
    if (account.withdrawnToday() + amount > Account.DAILY_LIMIT) return "refused: daily limit, " + (Account.DAILY_LIMIT - account.withdrawnToday()) + " left today";
    // Plan the notes before touching the balance, so a failure leaves the account unchanged.
    Map<Long, Long> plan = atm.cash().plan(amount);
    if (plan == null) return "refused: cannot dispense " + amount;
    account.debit(amount);
    return "dispensed " + atm.cash().dispense(plan);
  }

  public String balance(Atm atm) {
    return "balance " + atm.current().balance();
  }

  public String eject(Atm atm) {
    atm.reset();
    return "card ejected";
  }
}
