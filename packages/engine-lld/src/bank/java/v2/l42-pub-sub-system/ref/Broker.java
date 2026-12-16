import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Broker {
  private final Map<String, Topic> topics = new LinkedHashMap<>();
  private final Map<String, Subscription> subs = new LinkedHashMap<>();
  private final DeadLetterQueue dlq = new DeadLetterQueue();
  private long seq = 0;

  String createTopic(String name) {
    if (topics.containsKey(name)) return "refused: topic " + name + " exists";
    topics.put(name, new Topic(name));
    return "topic " + name + " created";
  }

  /** filter is null for "all messages"; filters, when not null, must all match. */
  String subscribe(String name, String topicName, Op filter, List<Op> filters, boolean fromStart) {
    Topic topic = topic(topicName);
    if (subs.containsKey(name)) return "refused: subscription " + name + " exists";
    MessageFilter f;
    if (filters != null) {
      if (filters.isEmpty()) throw new IllegalArgumentException("A filter list needs at least one filter");
      List<AttributeFilter> parts = new ArrayList<>();
      for (Op x : filters) parts.add(new AttributeFilter(x.str("key"), x.raw("value")));
      f = new AllOf(parts);
    } else f = filter == null ? new AcceptAll() : new AttributeFilter(filter.str("key"), filter.raw("value"));
    Subscription s = new Subscription(name, topicName, f);
    long replayed = 0;
    if (fromStart) for (Message m : topic.retained()) if (s.offer(m)) replayed += 1;
    topic.subscribers.add(s);
    subs.put(name, s);
    return name + " subscribed to " + topicName + " (" + s.filter.describe() + ")" + (fromStart ? "; replayed " + replayed : "");
  }

  String publish(String topicName, String body, Op attrs) {
    Topic topic = topic(topicName);
    seq += 1;
    List<String> to = topic.append(new Message("m" + seq, topicName, body, attrs));
    return "m" + seq + " on " + topicName + " → " + (to.isEmpty() ? "no subscribers" : String.join(", ", to));
  }

  String unsubscribe(String name) {
    Subscription s = sub(name);
    Topic topic = topic(s.topic);
    topic.subscribers.remove(s);
    subs.remove(name);
    return name + " unsubscribed (" + s.undelivered() + " undelivered dropped)";
  }

  Subscription sub(String name) {
    Subscription s = subs.get(name);
    if (s == null) throw new IllegalArgumentException("Unknown subscription " + name);
    return s;
  }

  DeadLetterQueue deadLetters() {
    return dlq;
  }

  Topic topic(String name) {
    Topic x = topics.get(name);
    if (x == null) throw new IllegalArgumentException("Unknown topic " + name);
    return x;
  }
}
