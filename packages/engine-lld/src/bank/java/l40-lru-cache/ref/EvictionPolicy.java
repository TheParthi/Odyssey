import java.util.List;

public interface EvictionPolicy {
  String name();

  void inserted(String key);

  void removed(String key);

  void accessed(String key);

  /** The key to evict next, or null. */
  String victim();

  List<String> order();
}
