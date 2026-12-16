import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Board {
  final long size;
  private final Map<Long, Jump> jumps = new LinkedHashMap<>();

  Board(long size, List<Jump> list) {
    this.size = size;
    for (Jump j : list) {
      String wrongWay = j.wrongWay();
      if (wrongWay != null) throw new IllegalArgumentException(wrongWay);
      if (j.start <= 1 || j.start >= size || j.end < 1 || j.end > size) throw new IllegalArgumentException("Jump " + j.start + "→" + j.end + " is off the board");
      if (jumps.containsKey(j.start)) throw new IllegalArgumentException("Two jumps start at " + j.start);
      jumps.put(j.start, j);
    }
    // No chains: a jump may not end where another starts, so one move has at most one jump.
    for (Jump j : jumps.values()) if (!(j instanceof Portal) && jumps.containsKey(j.end)) throw new IllegalArgumentException("A jump ends at " + j.end + ", where another starts");
  }

  Jump jumpAt(long square) {
    return jumps.get(square);
  }
}
