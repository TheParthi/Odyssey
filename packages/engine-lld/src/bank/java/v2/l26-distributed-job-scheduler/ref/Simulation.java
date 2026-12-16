import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Scheduler s = new Scheduler(new LeastLoaded(), new ExponentialBackoff(10));
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "worker":
          out.add(s.addWorker(o.str("id"), o.num("slots"), o.isWhole("slots")));
          break;
        case "submit": {
          Long every = o.has("every") ? Long.valueOf(o.num("every")) : null;
          out.add(s.submit(new Job(o.str("id"), o.num("runAt"), o.num("priority"), every, o.num("maxAttempts")), o.isWhole("maxAttempts")));
          break;
        }
        case "tick":
          out.add(s.tick(o.num("at"), o.isWhole("at")));
          break;
        case "finish":
          out.add(s.finish(o.str("job"), o.str("worker"), o.bool("ok"), o.num("at"), o.isWhole("at")));
          break;
        case "heartbeat":
          out.add(s.heartbeat(o.str("job"), o.str("worker"), o.num("at"), o.isWhole("at")));
          break;
        case "crash":
          out.add(s.crash(o.str("worker"), o.num("at"), o.isWhole("at")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
