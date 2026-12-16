/** One expense policy: the violation for an item, or null. */
public interface PolicyRule {
  String violation(LineItem item);
}
