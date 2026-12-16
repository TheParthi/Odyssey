import java.util.List;

public class FreePlacement implements Placement {
  public long[] place(Board board, long row, long col) {
    return new long[] { row, col };
  }

  public List<long[]> playable(Board board) {
    return board.free();
  }

  public String label() {
    return "";
  }
}
