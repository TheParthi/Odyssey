public class Game {
  private final Board board;
  private String turn;
  private boolean over = false;

  Game(Board board, String turn) {
    this.board = board;
    this.turn = turn;
  }

  private static String other(String c) {
    return c.equals("white") ? "black" : "white";
  }

  static Game standard() {
    Board b = new Board();
    String back = "rnbqkbnr";
    for (int x = 0; x < 8; x++) {
      String kind = String.valueOf(back.charAt(x));
      b.put(new int[] {x, 0}, Makers.make(kind, "white"));
      b.put(new int[] {x, 1}, new Pawn("white"));
      b.put(new int[] {x, 6}, new Pawn("black"));
      b.put(new int[] {x, 7}, Makers.make(kind, "black"));
    }
    return new Game(b, "white");
  }

  /** Why a move is not allowed, or null if it is legal. The same check generates moves for mate detection. */
  private String problem(int[] from, int[] to) {
    Piece piece = board.at(from);
    if (piece == null) return "no piece on " + Board.name(from);
    if (!piece.color.equals(turn)) return "it is " + turn + "'s turn";
    Piece target = board.at(to);
    if (target != null && target.color.equals(piece.color)) return Board.name(to) + " holds your own piece";
    if (!piece.canMove(board, from, to)) return "illegal move for " + piece.title;
    // Try the move, look for check on our own king, then undo it.
    board.put(to, piece);
    board.put(from, null);
    boolean exposed = board.attacked(board.kingOf(piece.color), other(piece.color));
    board.put(from, piece);
    board.put(to, target);
    return exposed ? "king would be in check" : null;
  }

  private boolean hasLegalMove() {
    for (int[] square : board.pieces(turn))
      for (int x = 0; x < 8; x++)
        for (int y = 0; y < 8; y++) if (problem(square, new int[] {x, y}) == null) return true;
    return false;
  }

  String move(String fromName, String toName) {
    int[] from = Board.parseSquare(fromName);
    int[] to = Board.parseSquare(toName);
    if (over) return "refused: game over";
    String why = problem(from, to);
    if (why != null) return "refused: " + why;
    Piece piece = board.at(from);
    boolean capture = board.at(to) != null;
    boolean promotes = piece instanceof Pawn && (to[1] == 7 || to[1] == 0);
    board.put(to, promotes ? new Queen(piece.color) : piece);
    board.put(from, null);
    String mover = turn;
    turn = other(mover);
    boolean check = board.attacked(board.kingOf(turn), mover);
    boolean canMove = hasLegalMove();
    String status = "";
    if (!canMove) {
      over = true;
      status = check ? " checkmate" : " stalemate";
    } else if (check) status = " check";
    return mover + " " + piece.letter + fromName + (capture ? "x" : "-") + toName + (promotes ? "=Q" : "") + status;
  }
}
