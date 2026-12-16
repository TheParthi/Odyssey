// Planted bug: a wide on a free hit uses the free hit up, so the next legal ball can be bowled or caught.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Innings {
  final Team batting;
  final Team bowling;
  private final long maxOvers;
  final Long target;
  private final List<Batter> batters = new ArrayList<>();
  private int striker = 0;
  private int nonStriker = 1;
  private final Map<String, Bowler> bowlers = new LinkedHashMap<>();
  private Bowler current = null;
  private String lastOver = null;
  private final List<BallListener> listeners = new ArrayList<>();
  long legal = 0;
  long runs = 0;
  long wickets = 0;
  private long extras = 0;
  private boolean freeHit = false;

  Innings(Team batting, Team bowling, long maxOvers, Long target) {
    this.batting = batting;
    this.bowling = bowling;
    this.maxOvers = maxOvers;
    this.target = target;
    for (int i = 0; i < 2 && i < batting.players.size(); i++) batters.add(new Batter(batting.players.get(i)));
    listeners.add(new Commentary());
    listeners.add(new PartnershipTracker());
  }

  String setBowler(String name) {
    if (!bowling.has(name)) throw new IllegalArgumentException(name + " is not in the fielding side");
    if (current != null) return "refused: " + current.name + " is bowling this over";
    // Laws of cricket: nobody bowls two overs in a row.
    if (name.equals(lastOver)) return "refused: " + name + " bowled the last over";
    Bowler b = bowlers.get(name);
    if (b == null) {
      b = new Bowler(name);
      bowlers.put(name, b);
    }
    current = b;
    return name + " to bowl over " + (legal / 6 + 1);
  }

  String deliver(Ball ball) {
    Bowler bowler = current;
    if (bowler == null) return "refused: choose a bowler for over " + (legal / 6 + 1);
    if (ball.extra != null && ball.out != null && !"runout".equals(ball.out)) return "refused: a " + ("wide".equals(ball.extra) ? "wide" : "no-ball") + " can only end in a run out";
    if (freeHit && ("bowled".equals(ball.out) || "caught".equals(ball.out))) return "refused: free hit, the batter cannot be " + ball.out;
    // A no-ball makes the next delivery a free hit; a wide keeps it; a legal ball uses it up.
    if ("noball".equals(ball.extra)) freeHit = true;
    else freeHit = false;
    String label = (legal / 6) + "." + (legal % 6 + 1);
    Batter batter = at(striker);
    batter.face(ball);
    bowler.bowl(ball);
    runs += ball.total();
    extras += ball.total() - ball.batterRuns();
    if (ball.legal()) legal += 1;
    if (ball.out != null) {
      batter.out = ball.out;
      wickets += 1;
    }
    StringBuilder lb = new StringBuilder();
    BallEvent e = new BallEvent(label, bowler.name, batter, ball);
    for (BallListener l : listeners) lb.append(l.onBall(e));
    String line = lb.toString();
    if (done()) return line;
    if (ball.out != null) {
      if (batters.size() >= batting.players.size()) throw new IllegalArgumentException("No batter left");
      batters.add(new Batter(batting.players.get(batters.size())));
      striker = batters.size() - 1;
    }
    if (ball.runs % 2 == 1) swap();
    // End of over: the batters stay where they are, so the other one faces the next over.
    if (ball.legal() && legal % 6 == 0) {
      swap();
      lastOver = bowler.name;
      current = null;
      return line + "; end of over " + (legal / 6) + ": " + score();
    }
    return line;
  }

  boolean done() {
    return wickets == batting.players.size() - 1 || legal == maxOvers * 6 || (target != null && runs >= target);
  }

  String score() {
    return batting.name + " " + runs + "/" + wickets + " (" + Format.oversText(legal) + " ov)";
  }

  String card() {
    List<String> bat = new ArrayList<>();
    for (Batter b : batters) bat.add(b.card());
    List<String> bowl = new ArrayList<>();
    for (Bowler b : bowlers.values()) bowl.add(b.figures());
    return score() + ": " + String.join(", ", bat) + ", extras " + extras + " | " + String.join(", ", bowl);
  }

  void swap() {
    int t = striker;
    striker = nonStriker;
    nonStriker = t;
  }

  Batter at(int i) {
    if (i < 0 || i >= batters.size()) throw new IllegalArgumentException("No batter");
    return batters.get(i);
  }
}
