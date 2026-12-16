import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class Match {
  private final Team home;
  private final Team away;
  private final long overs;
  private final List<Innings> innings = new ArrayList<>();
  private String result = null;

  Match(Team home, Team away, long overs, boolean oversWhole) {
    this.home = home;
    this.away = away;
    this.overs = overs;
    if (!oversWhole || overs < 1 || overs > 50) throw new IllegalArgumentException("Overs must be 1–50");
    if (home.players.size() < 2 || away.players.size() < 2) throw new IllegalArgumentException("Each team needs at least two players");
    Set<String> all = new HashSet<>(home.players);
    all.addAll(away.players);
    if (all.size() != home.players.size() + away.players.size()) throw new IllegalArgumentException("Player names must be unique");
    innings.add(new Innings(home, away, overs, null));
  }

  String describe() {
    return home.name + " vs " + away.name + ", " + overs + " over" + (overs == 1 ? "" : "s") + " a side; " + home.name + " bat first";
  }

  String bowler(String name) {
    if (result != null) return "refused: match over";
    return now().setBowler(name);
  }

  String ball(Ball b) {
    if (result != null) return "refused: match over";
    Innings inn = now();
    String line = inn.deliver(b);
    if (line.startsWith("refused") || !inn.done()) return line;
    if (innings.size() == 1) {
      long target = inn.runs + 1;
      innings.add(new Innings(away, home, overs, target));
      return line + "; innings over: " + inn.score() + "; " + away.name + " need " + target + " from " + (overs * 6) + " balls";
    }
    result = decide(inn);
    return line + "; innings over: " + inn.score() + "; " + result;
  }

  String score() {
    Innings inn = now();
    String tail = result != null ? " — " + result : inn.target != null ? "; need " + (inn.target - inn.runs) + " from " + (overs * 6 - inn.legal) + " balls" : "";
    List<String> parts = new ArrayList<>();
    for (Innings i : innings) parts.add(i.score());
    return String.join(" | ", parts) + tail;
  }

  String card(long n) {
    if (n < 1 || n > innings.size()) throw new IllegalArgumentException("No innings " + n);
    return innings.get((int) (n - 1)).card();
  }

  // The chasing side wins by wickets in hand; the side batting first wins by the run margin.
  String decide(Innings chase) {
    long target = chase.target == null ? 0 : chase.target;
    if (chase.runs >= target) {
      long left = chase.batting.players.size() - 1 - chase.wickets;
      return chase.batting.name + " won by " + left + " wicket" + (left == 1 ? "" : "s");
    }
    if (chase.runs == target - 1) return "match tied";
    long margin = target - 1 - chase.runs;
    return chase.bowling.name + " won by " + margin + " run" + (margin == 1 ? "" : "s");
  }

  Innings now() {
    if (innings.isEmpty()) throw new IllegalArgumentException("No innings");
    return innings.get(innings.size() - 1);
  }
}
