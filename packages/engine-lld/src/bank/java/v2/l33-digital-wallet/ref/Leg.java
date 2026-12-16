/** One side of a transaction: an account and the signed amount it moves. */
public class Leg {
  final String account;
  final long delta;

  Leg(String account, long delta) {
    this.account = account;
    this.delta = delta;
  }
}
