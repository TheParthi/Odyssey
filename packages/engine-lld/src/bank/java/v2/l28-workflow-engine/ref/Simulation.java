import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    WorkflowEngine engine = new WorkflowEngine();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "define": {
          List<Op> specs = new ArrayList<>();
          for (Object x : o.list("steps")) specs.add(new Op(x));
          out.add(engine.define(o.str("workflow"), specs));
          break;
        }
        case "start":
          out.add(engine.start(o.str("run"), o.str("workflow"), outcomes(o.raw("outcomes"))));
          break;
        case "step":
          out.add(engine.step(o.str("run")));
          break;
        case "status":
          out.add(engine.status(o.str("run")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }

  /** The outcomes object: step id to its scripted results, in the script's order. */
  private static Map<String, List<String>> outcomes(Object raw) {
    if (!(raw instanceof Map)) throw new IllegalArgumentException("Field outcomes is not an object");
    Map<String, List<String>> out = new LinkedHashMap<>();
    for (Map.Entry<?, ?> e : ((Map<?, ?>) raw).entrySet()) {
      List<String> results = new ArrayList<>();
      if (e.getValue() instanceof List) for (Object v : (List<?>) e.getValue()) results.add(String.valueOf(v));
      out.put(String.valueOf(e.getKey()), results);
    }
    return out;
  }
}
