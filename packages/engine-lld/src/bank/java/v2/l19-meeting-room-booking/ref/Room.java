import java.util.Set;

public class Room {
  final String name;
  final long capacity;
  final Set<String> equipment;
  final long floor;

  Room(String name, long capacity, Set<String> equipment, long floor) {
    this.name = name;
    this.capacity = capacity;
    this.equipment = equipment;
    this.floor = floor;
  }
}
