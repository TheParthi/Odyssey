// Planted bug: a nacked message goes to the tail of the queue, so later messages overtake it.
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

public class Subscription {
  private static final long MAX_ATTEMPTS = 3;

  final String name;
  final String topic;
  final MessageFilter filter;
  private final Deque<Message> queue = new ArrayDeque<>();
  private Message inFlight = null;
  private final Map<String, Long> attempts = new HashMap<>();
  private long acked = 0;
  private long dead = 0;

  Subscription(String name, String topic, MessageFilter filter) {
    this.name = name;
    this.topic = topic;
    this.filter = filter;
  }

  boolean offer(Message m) {
    if (!filter.matches(m)) return false;
    queue.addLast(m);
    return true;
  }

  String pull() {
    if (inFlight != null) return "refused: " + name + " must ack or nack " + inFlight.id + " first";
    Message m = queue.pollFirst();
    if (m == null) return name + ": nothing to pull";
    Long prev = attempts.get(m.id);
    long n = (prev == null ? 0 : prev) + 1;
    attempts.put(m.id, n);
    inFlight = m;
    return name + " ← " + m.id + " \"" + m.body + "\" (attempt " + n + ")";
  }

  String ack() {
    Message m = inFlight;
    if (m == null) return "refused: " + name + " has nothing in flight";
    inFlight = null;
    acked += 1;
    return name + " acked " + m.id;
  }

  String nack(DeadLetterQueue dlq) {
    Message m = inFlight;
    if (m == null) return "refused: " + name + " has nothing in flight";
    inFlight = null;
    Long prev = attempts.get(m.id);
    long n = prev == null ? 0 : prev;
    if (n >= MAX_ATTEMPTS) {
      dlq.add(name, m);
      dead += 1;
      return name + " nacked " + m.id + "; dead-lettered after " + n + " attempts";
    }
    // Back to the head, not the tail, so this subscription still sees messages in publish order.
    queue.addLast(m);
    return name + " nacked " + m.id + "; redeliver (attempt " + n + " of " + MAX_ATTEMPTS + ")";
  }

  long undelivered() {
    return queue.size() + (inFlight == null ? 0 : 1);
  }

  String stats() {
    return name + ": " + queue.size() + " queued, " + (inFlight == null ? "0" : "1") + " in flight, " + acked + " acked, " + dead + " dead-lettered";
  }
}
