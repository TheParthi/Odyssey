public class CapacitySpec implements RoomSpec {
  private final long people;

  CapacitySpec(long people) {
    this.people = people;
  }

  public boolean matches(Room room) {
    return room.capacity >= people;
  }
}
