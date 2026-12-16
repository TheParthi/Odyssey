import java.util.*;

/** Cuts a file into blocks and sends only those never sent before. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> answers = new ArrayList<>();
    int size = (int) Json.lng(in.get("size"));
    Set<String> sent = new LinkedHashSet<>(); // every block that was ever sent

    for (Object one : Json.list(in.get("requests"))) {
      Map<String, Object> request = Json.map(one);
      String content = Json.str(request.get("content"));
      List<Object> send = new ArrayList<>();
      for (int from = 0; from < content.length(); from += size) {
        String block = content.substring(from, Math.min(from + size, content.length()));
        if (!sent.contains(block)) {
          sent.add(block);
          send.add(block);
        }
      }
      answers.add(send);
    }
    return answers;
  }
}
