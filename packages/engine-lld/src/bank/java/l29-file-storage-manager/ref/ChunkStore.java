import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Content-addressed chunks with reference counts: identical chunks are stored once. */
public class ChunkStore {
  static final int CHUNK = 4;

  private final Map<String, Long> refs = new HashMap<>();

  private long refsOf(String c) {
    Long n = refs.get(c);
    return n == null ? 0 : n;
  }

  public long put(List<String> chunks) {
    long fresh = 0;
    for (String c : chunks) {
      long n = refsOf(c);
      if (n == 0) fresh += c.length();
      refs.put(c, n + 1);
    }
    return fresh;
  }

  public long release(List<String> chunks) {
    long freed = 0;
    for (String c : chunks) {
      long n = refsOf(c) - 1;
      if (n <= 0) {
        refs.remove(c);
        freed += c.length();
      } else refs.put(c, n);
    }
    return freed;
  }

  public static List<String> split(String content) {
    List<String> out = new ArrayList<>();
    for (int i = 0; i < content.length(); i += CHUNK) out.add(content.substring(i, Math.min(content.length(), i + CHUNK)));
    return out;
  }
}
