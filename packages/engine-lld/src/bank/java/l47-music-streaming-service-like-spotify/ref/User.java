public class User {
  final String name;
  final Tier tier;

  User(String name, Tier tier) {
    this.name = name;
    this.tier = tier;
  }

  String describe() {
    return name + " joined (" + tier.name() + ")";
  }
}
