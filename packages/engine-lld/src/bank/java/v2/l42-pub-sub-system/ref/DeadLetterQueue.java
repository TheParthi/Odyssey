import java.util.ArrayList;
import java.util.List;

public class DeadLetterQueue {
  private final List<DeadLetter> items = new ArrayList<>();

  void add(String sub, Message msg) {
    items.add(new DeadLetter(sub, msg));
  }

  String list() {
    if (items.isEmpty()) return "dead letters: none";
    StringBuilder b = new StringBuilder("dead letters: ");
    for (int i = 0; i < items.size(); i++) {
      if (i > 0) b.append(", ");
      DeadLetter x = items.get(i);
      b.append(x.sub).append("/").append(x.msg.id).append(" \"").append(x.msg.body).append("\"");
    }
    return b.toString();
  }
}
