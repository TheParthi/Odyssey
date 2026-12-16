import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    ScriptedDice dice = new ScriptedDice();
    ScriptedSquares squares = new ScriptedSquares();
    Game game = null;
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "game": {
          List<Jump> jumps = new ArrayList<>();
          for (Map.Entry<String, Object> e : entries(o, "snakes")) jumps.add(new Snake(start(e), end(e)));
          for (Map.Entry<String, Object> e : entries(o, "ladders")) jumps.add(new Ladder(start(e), end(e)));
          if (o.has("portals")) for (long s : o.nums("portals")) jumps.add(new Portal(s, o.num("size"), squares));
          Board board = new Board(o.num("size"), jumps);
          List<Player> players = new ArrayList<>();
          for (String n : o.strings("players")) players.add(new Player(n));
          game = new Game(board, players, dice);
          out.add("board " + o.num("size") + ", " + players.size() + " players");
          break;
        }
        case "roll":
          if (game == null) throw new IllegalArgumentException("Start a game first");
          dice.set(o.dbl("value"));
          if (o.has("portalTo")) squares.set(o.dbl("portalTo"));
          out.add(game.playTurn());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }

  /**
   * An object's entries in JavaScript's Object.entries order: keys that are array indices
   * ("0", "17", ...) first in ascending numeric order, then the other keys in the order given.
   */
  @SuppressWarnings("unchecked")
  private static List<Map.Entry<String, Object>> entries(Op o, String key) {
    Object raw = o.raw(key);
    if (!(raw instanceof Map)) throw new IllegalArgumentException("Field " + key + " must be an object");
    List<Map.Entry<String, Object>> indices = new ArrayList<>();
    List<Map.Entry<String, Object>> rest = new ArrayList<>();
    for (Map.Entry<String, Object> e : ((Map<String, Object>) raw).entrySet()) (isIndex(e.getKey()) ? indices : rest).add(e);
    indices.sort((a, b) -> Long.compare(Long.parseLong(a.getKey()), Long.parseLong(b.getKey())));
    indices.addAll(rest);
    return indices;
  }

  private static boolean isIndex(String k) {
    if (k.isEmpty() || k.length() > 10) return false;
    for (int i = 0; i < k.length(); i++) if (k.charAt(i) < '0' || k.charAt(i) > '9') return false;
    if (k.length() > 1 && k.charAt(0) == '0') return false;
    return Long.parseLong(k) < 4294967295L;
  }

  private static long start(Map.Entry<String, Object> e) {
    String k = e.getKey();
    int first = k.startsWith("-") ? 1 : 0;
    boolean whole = k.length() > first && k.length() <= 15;
    for (int i = first; i < k.length() && whole; i++) if (k.charAt(i) < '0' || k.charAt(i) > '9') whole = false;
    if (!whole) throw new IllegalArgumentException("Jump " + k + "→" + e.getValue() + " is off the board");
    return Long.parseLong(k);
  }

  private static long end(Map.Entry<String, Object> e) {
    Object v = e.getValue();
    if (v instanceof Long) return (Long) v;
    if (v instanceof Double && (Double) v == Math.floor((Double) v)) return (long) (double) (Double) v;
    throw new IllegalArgumentException("Jump " + e.getKey() + "→" + v + " is off the board");
  }
}
