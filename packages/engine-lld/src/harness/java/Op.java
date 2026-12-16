import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * One operation of a scenario script (provided; you do not edit it). `op` names the operation; the
 * other fields are read by name, for example `o.str("code")` or `o.num("price")`.
 */
public final class Op {
  public final String op;
  private final Map<String, Object> fields;

  @SuppressWarnings("unchecked")
  Op(Object value) {
    if (!(value instanceof Map)) throw new IllegalArgumentException("Each script entry must be an object");
    this.fields = (Map<String, Object>) value;
    Object name = fields.get("op");
    this.op = name instanceof String ? (String) name : "";
  }

  /** True when the operation has this field (and it is not null). */
  public boolean has(String key) {
    return fields.get(key) != null;
  }

  public String str(String key) {
    Object v = need(key);
    return v instanceof String ? (String) v : String.valueOf(v);
  }

  /** A whole number. */
  public long num(String key) {
    Object v = need(key);
    if (v instanceof Long) return (Long) v;
    if (v instanceof Double) return (long) (double) (Double) v;
    throw new IllegalArgumentException("Field " + key + " is not a number");
  }

  /** Any number, as a double (also for fields that may be fractional). */
  public double dbl(String key) {
    Object v = need(key);
    if (v instanceof Long) return (double) (long) (Long) v;
    if (v instanceof Double) return (Double) v;
    throw new IllegalArgumentException("Field " + key + " is not a number");
  }

  /** True when the number is whole (a script may send 2.5 where a whole number is required). */
  public boolean isWhole(String key) {
    return need(key) instanceof Long;
  }

  public boolean bool(String key) {
    Object v = need(key);
    return Boolean.TRUE.equals(v);
  }

  /** A list field: its items as raw JSON values (String, Long, Double, Boolean, List, Map). */
  @SuppressWarnings("unchecked")
  public List<Object> list(String key) {
    Object v = need(key);
    if (!(v instanceof List)) throw new IllegalArgumentException("Field " + key + " is not a list");
    return (List<Object>) v;
  }

  /** A list of strings. */
  public List<String> strings(String key) {
    List<String> out = new ArrayList<>();
    for (Object x : list(key)) out.add(String.valueOf(x));
    return out;
  }

  /** A list of whole numbers. */
  public List<Long> nums(String key) {
    List<Long> out = new ArrayList<>();
    for (Object x : list(key)) out.add(x instanceof Long ? (Long) x : (long) (double) (Double) x);
    return out;
  }

  /** A nested object field, read the same way as an operation. */
  public Op obj(String key) {
    return new Op(need(key));
  }

  /** The raw JSON value of a field, or null. */
  public Object raw(String key) {
    return fields.get(key);
  }

  private Object need(String key) {
    Object v = fields.get(key);
    if (v == null) throw new IllegalArgumentException("Missing field " + key + " in " + op);
    return v;
  }
}
