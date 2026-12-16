public class Batter {
  final String name;
  long runs = 0;
  long balls = 0;
  String out = null;

  Batter(String name) {
    this.name = name;
  }

  void face(Ball b) {
    if (b.faced()) balls += 1;
    runs += b.batterRuns();
  }

  String card() {
    return name + " " + runs + (out == null ? "*" : "") + " (" + balls + ")";
  }
}
