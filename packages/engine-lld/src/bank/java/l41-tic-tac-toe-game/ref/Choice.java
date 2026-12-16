/** A cell a bot chose, with a short reason. */
public class Choice {
  final long row;
  final long col;
  final String why;

  Choice(long row, long col, String why) {
    this.row = row;
    this.col = col;
    this.why = why;
  }
}
