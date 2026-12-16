public class User {
  final String id;
  private long rep = 1;

  User(String id) {
    this.id = id;
  }

  long rep() {
    return rep;
  }

  // Reputation never drops below 1.
  void adjust(long delta) {
    rep = Math.max(1, rep + delta);
  }
}
