/** Every scoring rule for one delivery. extra is null, "wide" or "noball"; out is null or how the batter was out. */
public class Ball {
  final long runs;
  final String extra;
  final String out;

  Ball(long runs, String extra, String out) {
    this.runs = runs;
    this.extra = extra;
    this.out = out;
  }

  boolean legal() {
    return extra == null;
  }

  long total() {
    return runs + (extra == null ? 0 : 1);
  }

  long batterRuns() {
    return "wide".equals(extra) ? 0 : runs;
  }

  boolean faced() {
    return !"wide".equals(extra);
  }

  boolean bowlerWicket() {
    return "bowled".equals(out) || "caught".equals(out);
  }
}
