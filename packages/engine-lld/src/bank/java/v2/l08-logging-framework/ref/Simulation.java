import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    LoggerRegistry reg = new LoggerRegistry();
    RequestScope.SCOPE.reset();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "level":
          reg.get(o.str("logger")).setLevel(Levels.parse(o.str("level")));
          out.add((o.str("logger").equals("") ? "root" : o.str("logger")) + " level " + o.str("level"));
          break;
        case "appender": {
          Formatter formatter = o.has("format") && o.str("format").equals("json") ? new JsonFormatter() : new PlainFormatter();
          reg.addAppender(o.str("logger"), new Appender(o.str("name"), formatter, Levels.parse(o.has("min") ? o.str("min") : "DEBUG")));
          out.add("appender " + o.str("name"));
          break;
        }
        case "break":
          reg.appender(o.str("appender")).breakDestination();
          out.add(o.str("appender") + " broken");
          break;
        case "begin":
          RequestScope.SCOPE.begin(o.str("request"));
          out.add("request " + o.str("request") + " begins");
          break;
        case "end":
          out.add("request " + RequestScope.SCOPE.end() + " ends");
          break;
        case "log":
          out.add(reg.get(o.str("logger")).log(Levels.parse(o.str("level")), o.str("msg")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
