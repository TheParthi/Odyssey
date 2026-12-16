public class Message {
  final String id;
  private final String topic;
  final String body;
  private final Op attrs;

  Message(String id, String topic, String body, Op attrs) {
    this.id = id;
    this.topic = topic;
    this.body = body;
    this.attrs = attrs;
  }

  /** The attribute's raw value, or null when the message does not have it. */
  Object attr(String key) {
    return attrs == null ? null : attrs.raw(key);
  }
}
