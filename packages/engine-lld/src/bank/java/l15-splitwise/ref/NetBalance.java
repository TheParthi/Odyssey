/** One person's net position while debts are simplified: negative owes, positive is owed. */
public class NetBalance {
  final String id;
  long amount;

  NetBalance(String id, long amount) {
    this.id = id;
    this.amount = amount;
  }
}
