import java.util.Set;

public class Room {
  final String name;
  final long capacity;
  final Set<String> equipment;

  Room(String name, long capacity, Set<String> equipment) {
    this.name = name;
    this.capacity = capacity;
    this.equipment = equipment;
  }
}
