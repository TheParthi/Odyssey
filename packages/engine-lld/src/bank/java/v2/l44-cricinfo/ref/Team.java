import java.util.List;

public class Team {
  final String name;
  final List<String> players;

  Team(String name, List<String> players) {
    this.name = name;
    this.players = players;
  }

  boolean has(String player) {
    return players.contains(player);
  }
}
