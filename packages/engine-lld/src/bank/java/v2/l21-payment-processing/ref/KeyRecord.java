/** What an idempotency key was first used for. */
public class KeyRecord {
  final String fingerprint;
  final Payment payment;

  KeyRecord(String fingerprint, Payment payment) {
    this.fingerprint = fingerprint;
    this.payment = payment;
  }
}
