public class Player {
  final String name;
  final String mark;
  final RuleBot strategy;

  Player(String name, String mark, RuleBot strategy) {
    this.name = name;
    this.mark = mark;
    this.strategy = strategy;
  }
}
