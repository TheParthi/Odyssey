public class Bowler {
  final String name;
  private long balls = 0;
  private long runs = 0;
  private long wickets = 0;

  Bowler(String name) {
    this.name = name;
  }

  void bowl(Ball b) {
    if (b.legal()) balls += 1;
    runs += b.total();
    if (b.bowlerWicket()) wickets += 1;
  }

  String figures() {
    return name + " " + Format.oversText(balls) + "-" + runs + "-" + wickets;
  }
}
