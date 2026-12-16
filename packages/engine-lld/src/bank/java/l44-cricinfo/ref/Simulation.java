import java.util.ArrayList;
import java.util.List;

public class Simulation {
  private static Match need(Match m) {
    if (m == null) throw new IllegalArgumentException("Start a match first");
    return m;
  }

  private static Team team(Op spec) {
    return new Team(spec.str("name"), spec.strings("players"));
  }

  public static List<String> simulate(List<Op> script) {
    Match m = null;
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "start":
          m = new Match(team(o.obj("home")), team(o.obj("away")), o.num("overs"), o.isWhole("overs"));
          out.add(m.describe());
          break;
        case "bowler":
          out.add(need(m).bowler(o.str("name")));
          break;
        case "ball": {
          if (!o.has("runs") || !o.isWhole("runs") || o.num("runs") < 0 || o.num("runs") > 6) throw new IllegalArgumentException("Runs must be 0–6");
          Ball b = new Ball(o.num("runs"), o.has("extra") ? o.str("extra") : null, o.has("out") ? o.str("out") : null);
          out.add(need(m).ball(b));
          break;
        }
        case "score":
          out.add(need(m).score());
          break;
        case "card":
          out.add(need(m).card(o.num("innings")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
