public class Seat {
  final String code;
  final long row;
  final String cabin;
  final boolean window;
  Booking holder = null;

  Seat(String code, long row, String cabin, boolean window) {
    this.code = code;
    this.row = row;
    this.cabin = cabin;
    this.window = window;
  }

  boolean isFree() {
    return holder == null;
  }
}
