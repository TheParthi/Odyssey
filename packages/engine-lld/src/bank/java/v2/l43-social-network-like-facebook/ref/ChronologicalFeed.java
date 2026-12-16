import java.util.ArrayList;
import java.util.List;

public class ChronologicalFeed {
  List<Post> rank(List<Post> posts) {
    List<Post> out = new ArrayList<>(posts);
    out.sort((a, b) -> a.at != b.at ? Long.compare(b.at, a.at) : Long.compare(b.seq, a.seq));
    return out;
  }
}
