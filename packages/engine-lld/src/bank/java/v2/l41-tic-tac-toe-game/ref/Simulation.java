import java.util.ArrayList;
import java.util.List;

public class Simulation {
  private static Game need(Game g) {
    if (g == null) throw new IllegalArgumentException("Start a game first");
    return g;
  }

  public static List<String> simulate(List<Op> script) {
    Game g = null;
    RuleBot bot = new RuleBot();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "start": {
          List<Player> players = new ArrayList<>();
          for (Object raw : o.list("players")) {
            Op p = new Op(raw);
            players.add(new Player(p.str("name"), p.str("mark"), p.has("bot") && p.bool("bot") ? bot : null));
          }
          g = new Game(o.num("n"), o.isWhole("n"), o.num("k"), o.isWhole("k"), players, o.has("gravity") && o.bool("gravity") ? new GravityPlacement() : new FreePlacement());
          out.add(g.describe());
          break;
        }
        case "move":
          out.add(need(g).move(o.num("row"), o.num("col")));
          break;
        case "bot":
          out.add(need(g).bot());
          break;
        case "undo":
          out.add(need(g).undo());
          break;
        case "board":
          out.add(need(g).render());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
