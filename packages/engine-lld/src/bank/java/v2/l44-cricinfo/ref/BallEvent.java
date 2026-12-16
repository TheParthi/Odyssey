public class BallEvent {
  final String label;
  final String bowler;
  final Batter batter;
  final Ball ball;

  BallEvent(String label, String bowler, Batter batter, Ball ball) {
    this.label = label;
    this.bowler = bowler;
    this.batter = batter;
    this.ball = ball;
  }
}
