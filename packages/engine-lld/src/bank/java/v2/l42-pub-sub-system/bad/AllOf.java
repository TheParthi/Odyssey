// Planted bug: the AllOf filter accepts a message when any one attribute matches, not all of them.
import java.util.List;

/** Composite: a message passes only when every part matches. */
public class AllOf implements MessageFilter {
  private final List<AttributeFilter> parts;

  AllOf(List<AttributeFilter> parts) {
    this.parts = parts;
  }

  public boolean matches(Message m) {
    for (AttributeFilter p : parts) if (p.matches(m)) return true;
    return false;
  }

  public String describe() {
    StringBuilder b = new StringBuilder("only ");
    for (int i = 0; i < parts.size(); i++) {
      if (i > 0) b.append(" and ");
      b.append(parts.get(i).condition());
    }
    return b.toString();
  }
}
