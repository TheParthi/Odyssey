/** The prorated charge for the new plan and credit for the old one. */
public class Proration {
  final long charge;
  final long credit;

  Proration(long charge, long credit) {
    this.charge = charge;
    this.credit = credit;
  }
}
