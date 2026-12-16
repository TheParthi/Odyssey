public class TwoDayPolicy {
  long fee(Reservation r, long day) {
    return r.from - day >= 2 ? 0 : r.nightly;
  }
}
