import java.util.ArrayList;
import java.util.List;

public class Commentary implements BallListener {
  public String onBall(BallEvent e) {
    Ball b = e.ball;
    List<String> parts = new ArrayList<>();
    if ("wide".equals(b.extra)) parts.add("wide +" + b.total());
    else {
      if ("noball".equals(b.extra)) parts.add("no-ball +1");
      if (b.runs > 0 || (b.out == null && b.extra == null)) parts.add(Format.runsText(b.runs));
    }
    if (b.out != null) parts.add("OUT " + b.out + " (" + e.batter.name + " " + e.batter.runs + " off " + e.batter.balls + ")");
    return e.label + " " + e.bowler + " to " + e.batter.name + ": " + String.join(", ", parts);
  }
}
