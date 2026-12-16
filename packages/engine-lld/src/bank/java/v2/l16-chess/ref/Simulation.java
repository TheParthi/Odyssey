import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class Simulation {
  // As in the reference, every op other than 'setup' is treated as a move.
  public static List<String> simulate(List<Op> script) {
    Game game = Game.standard();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      if (o.op.equals("setup")) {
        game = setup(o, o.str("turn"));
        out.add("position set, " + o.str("turn") + " to move");
        continue;
      }
      out.add(game.move(o.str("from"), o.str("to")));
    }
    return out;
  }

  @SuppressWarnings("unchecked")
  private static Game setup(Op o, String turn) {
    Object raw = o.raw("pieces");
    if (!(raw instanceof Map)) throw new IllegalArgumentException("Field pieces must be an object");
    Board b = new Board();
    for (Map.Entry<String, Object> e : ((Map<String, Object>) raw).entrySet()) {
      String code = e.getValue() instanceof String ? (String) e.getValue() : "";
      Piece made = Makers.make(code.toLowerCase(), code.equals(code.toUpperCase()) ? "white" : "black");
      if (made == null) throw new IllegalArgumentException("Unknown piece \"" + code + "\"");
      b.put(Board.parseSquare(e.getKey()), made);
    }
    String[] colors = {"white", "black"};
    for (String c : colors) {
      int kings = 0;
      for (int[] s : b.pieces(c)) if (b.at(s) instanceof King) kings++;
      if (kings != 1) throw new IllegalArgumentException("Position needs one " + c + " king");
    }
    return new Game(b, turn);
  }
}
