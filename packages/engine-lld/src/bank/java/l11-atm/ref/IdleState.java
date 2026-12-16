public class IdleState implements AtmState {
  public String insert(Atm atm, String card) {
    Account account = atm.bank().find(card);
    if (account == null) return "refused: card not recognised";
    if (account.isBlocked()) return "refused: card blocked";
    atm.acceptCard(account);
    return "card " + card + " inserted";
  }

  public String pin(Atm atm, String pin) {
    return "refused: insert card first";
  }

  public String withdraw(Atm atm, long amount) {
    return "refused: insert card first";
  }

  public String balance(Atm atm) {
    return "refused: insert card first";
  }

  public String eject(Atm atm) {
    return "no card";
  }
}
