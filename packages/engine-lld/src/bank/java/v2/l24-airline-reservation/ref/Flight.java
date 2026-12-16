import java.util.ArrayList;
import java.util.List;

public class Flight {
  final String id;
  final String route;
  final long economyFare;
  final List<Seat> seats = new ArrayList<>();
  final List<Booking> waitlist = new ArrayList<>();

  private static boolean isInteger(double x) {
    return !Double.isInfinite(x) && x == Math.floor(x);
  }

  Flight(String id, String route, double rows, double business, double width, long economyFare) {
    this.id = id;
    this.route = route;
    this.economyFare = economyFare;
    if (!isInteger(width) || width < 2 || width > 6) throw new IllegalArgumentException("Width must be 2 to 6 seats");
    if (!isInteger(rows) || rows < 1 || !isInteger(business) || business < 0 || business > rows) throw new IllegalArgumentException("Rows and business rows do not fit");
    String letters = "ABCDEF".substring(0, (int) width);
    for (long r = 1; r <= (long) rows; r += 1) {
      for (int i = 0; i < letters.length(); i++) {
        seats.add(new Seat(r + "" + letters.charAt(i), r, r <= (long) business ? "business" : "economy", i == 0 || i == letters.length() - 1));
      }
    }
  }

  long fare(String cabin) {
    return cabin.equals("business") ? economyFare * 3 : economyFare;
  }

  Seat seat(String code) {
    for (Seat s : seats) if (s.code.equals(code)) return s;
    throw new IllegalArgumentException("No seat " + code + " on " + id);
  }
}
