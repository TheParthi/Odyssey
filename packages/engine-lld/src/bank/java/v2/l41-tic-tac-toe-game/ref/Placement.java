import java.util.List;

/** Which cell a chosen (row, col) becomes, and which cells can be played at all. */
public interface Placement {
  /** The cell actually played, or null when the choice cannot be played. */
  long[] place(Board board, long row, long col);

  List<long[]> playable(Board board);

  /** Text added to the game description. */
  String label();
}
