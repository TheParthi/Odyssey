public class CardInsertedState implements AtmState {
  public String insert(Atm atm, String card) {
    return "refused: card already inserted";
  }

  public String pin(Atm atm, String pin) {
    Account account = atm.current();
    if (account.pinMatches(pin)) {
      atm.setState(Atm.AUTHENTICATED);
      return "PIN accepted";
    }
    int tries = atm.recordWrongPin();
    if (tries < Atm.MAX_PIN_TRIES) return "wrong PIN (" + (Atm.MAX_PIN_TRIES - tries) + " left)";
    account.block();
    atm.reset();
    return "card retained";
  }

  public String withdraw(Atm atm, long amount) {
    return "refused: enter PIN first";
  }

  public String balance(Atm atm) {
    return "refused: enter PIN first";
  }

  public String eject(Atm atm) {
    atm.reset();
    return "card ejected";
  }
}
