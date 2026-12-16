import java.util.ArrayList;
import java.util.List;

public class Topic {
  private final String name;
  private final List<Message> log = new ArrayList<>();
  final List<Subscription> subscribers = new ArrayList<>();

  Topic(String name) {
    this.name = name;
  }

  List<String> append(Message m) {
    log.add(m);
    List<String> to = new ArrayList<>();
    for (Subscription s : subscribers) if (s.offer(m)) to.add(s.name);
    return to;
  }

  List<Message> retained() {
    return log;
  }
}
