import java.util.HashMap;
import java.util.Map;

public class SpaceCounter {
  private final Map<String, Long> free = new HashMap<>();

  SpaceCounter(long car, long bike, long truck) {
    free.put("car", car);
    free.put("bike", bike);
    free.put("truck", truck);
  }

  private long count(String type) {
    Long n = free.get(type);
    if (n == null) throw new IllegalArgumentException("Unknown vehicle type " + type);
    return n;
  }

  public boolean take(String type) {
    if (count(type) == 0) return false;
    free.put(type, count(type) - 1);
    return true;
  }

  public void release(String type) {
    free.put(type, count(type) + 1);
  }
}
