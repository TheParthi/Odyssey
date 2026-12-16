import java.util.List;

public class Transaction {
  /** What kind of money movement this is. */
  enum Kind { TOPUP, TRANSFER, WITHDRAW, REVERSAL }

  private boolean reversed = false;
  final String id;
  final Kind kind;
  final List<Leg> legs;
  final String fingerprint;
  final Long day;

  Transaction(String id, Kind kind, List<Leg> legs, String fingerprint, Long day) {
    this.id = id;
    this.kind = kind;
    this.legs = legs;
    this.fingerprint = fingerprint;
    this.day = day;
  }

  boolean isReversed() {
    return reversed;
  }

  void markReversed() {
    reversed = true;
  }

  public long amountFor(String account) {
    long s = 0;
    for (Leg l : legs) if (l.account.equals(account)) s += l.delta;
    return s;
  }
}
