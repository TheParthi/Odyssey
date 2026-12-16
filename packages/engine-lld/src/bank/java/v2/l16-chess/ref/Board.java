import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Board {
  private final Map<String, Piece> squares = new LinkedHashMap<>();

  static int[] parseSquare(String s) {
    if (s.length() != 2) throw new IllegalArgumentException("Bad square \"" + s + "\"");
    char file = s.charAt(0);
    char rank = s.charAt(1);
    if (file < 'a' || file > 'h' || rank < '1' || rank > '8') throw new IllegalArgumentException("Bad square \"" + s + "\"");
    return new int[] {file - 'a', rank - '1'};
  }

  static String name(int[] s) {
    return String.valueOf((char) (97 + s[0])) + (s[1] + 1);
  }

  Piece at(int[] s) {
    return squares.get(name(s));
  }

  void put(int[] s, Piece p) {
    if (p == null) squares.remove(name(s));
    else squares.put(name(s), p);
  }

  /** Every square strictly between from and to (on a line) is empty. */
  boolean pathClear(int[] from, int[] to) {
    int sx = Integer.signum(to[0] - from[0]);
    int sy = Integer.signum(to[1] - from[1]);
    for (int x = from[0] + sx, y = from[1] + sy; x != to[0] || y != to[1]; x += sx, y += sy) if (at(new int[] {x, y}) != null) return false;
    return true;
  }

  /** The squares holding this colour's pieces, in board order. */
  List<int[]> pieces(String color) {
    List<int[]> out = new ArrayList<>();
    for (Map.Entry<String, Piece> e : squares.entrySet()) if (e.getValue().color.equals(color)) out.add(parseSquare(e.getKey()));
    return out;
  }

  boolean attacked(int[] s, String by) {
    for (int[] from : pieces(by)) if (at(from).canMove(this, from, s)) return true;
    return false;
  }

  int[] kingOf(String color) {
    for (int[] s : pieces(color)) if (at(s) instanceof King) return s;
    throw new IllegalArgumentException("No " + color + " king");
  }
}
