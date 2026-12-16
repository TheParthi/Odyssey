import java.util.List;

public class AndSpec implements RoomSpec {
  private final List<RoomSpec> specs;

  AndSpec(List<RoomSpec> specs) {
    this.specs = specs;
  }

  public boolean matches(Room room) {
    for (RoomSpec s : specs) if (!s.matches(room)) return false;
    return true;
  }
}
