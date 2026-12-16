public class PartnershipTracker implements BallListener {
  private long runs = 0;

  public String onBall(BallEvent e) {
    runs += e.ball.total();
    if (e.ball.out == null) return "";
    long ended = runs;
    runs = 0;
    return "; partnership " + ended;
  }
}
