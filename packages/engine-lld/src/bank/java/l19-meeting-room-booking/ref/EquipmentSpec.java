public class EquipmentSpec implements RoomSpec {
  private final String item;

  EquipmentSpec(String name) {
    this.item = Scheduler.item(name);
  }

  public boolean matches(Room room) {
    return room.equipment.contains(item);
  }
}
