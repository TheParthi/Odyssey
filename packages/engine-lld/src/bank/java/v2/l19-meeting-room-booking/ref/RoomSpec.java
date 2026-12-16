/** A criterion a room meets or not. */
public interface RoomSpec {
  boolean matches(Room room);
}
