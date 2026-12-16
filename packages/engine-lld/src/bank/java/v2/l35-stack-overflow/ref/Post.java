import java.util.LinkedHashMap;
import java.util.Map;

public abstract class Post {
  final String id;
  final User author;
  final Map<String, Long> votes = new LinkedHashMap<>();

  Post(String id, User author) {
    this.id = id;
    this.author = author;
  }

  long score() {
    long s = 0;
    for (long v : votes.values()) s += v;
    return s;
  }

  abstract long upvoteWorth();
}
