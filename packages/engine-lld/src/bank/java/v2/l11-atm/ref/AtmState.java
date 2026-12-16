public interface AtmState {
  String insert(Atm atm, String card);

  String pin(Atm atm, String pin);

  String withdraw(Atm atm, long amount);

  String balance(Atm atm);

  String eject(Atm atm);
}
