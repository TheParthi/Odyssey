import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-017 Drain backends: round robin over non-draining backends; a draining backend is removable once idle. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<String> backends = new ArrayList<>();
    for (Object b : Json.list(in.get("backends"))) backends.add(Json.str(b));
    if (new HashSet<>(backends).size() != backends.size()) throw new IllegalArgumentException("Backend names must be unique");
    Map<String, Set<String>> inFlight = new LinkedHashMap<>();
    for (String b : backends) inFlight.put(b, new LinkedHashSet<>());
    Set<String> draining = new HashSet<>();
    Map<String, Object> assignments = new LinkedHashMap<>();
    List<Object> refused = new ArrayList<>();
    Map<String, Object> removableAt = new LinkedHashMap<>();
    long cursor = 0;
    double last = Double.NEGATIVE_INFINITY;
    for (Object o : Json.list(in.get("events"))) {
      Map<String, Object> e = Json.map(o);
      Object tRaw = e.get("t");
      double t = Json.num(tRaw);
      if (t < last) throw new IllegalArgumentException("Events must be in time order");
      last = t;
      String type = Json.str(e.get("type"));
      if (type.equals("drain")) {
        String backend = Json.str(e.get("backend"));
        if (!inFlight.containsKey(backend)) throw new IllegalArgumentException("Unknown backend " + backend);
        draining.add(backend);
        if (inFlight.get(backend).isEmpty()) removableAt.put(backend, tRaw);
      } else if (type.equals("start")) {
        String request = Json.str(e.get("request"));
        if (assignments.containsKey(request) || refused.contains(request)) throw new IllegalArgumentException("Request " + request + " started twice");
        List<String> active = new ArrayList<>();
        for (String b : backends) if (!draining.contains(b)) active.add(b);
        if (active.isEmpty()) {
          refused.add(request);
          continue;
        }
        String backend = active.get((int) (cursor % active.size()));
        cursor++;
        assignments.put(request, backend);
        inFlight.get(backend).add(request);
      } else {
        String request = Json.str(e.get("request"));
        String backend = (String) assignments.get(request);
        if (backend == null) throw new IllegalArgumentException("Request " + request + " ended without starting");
        inFlight.get(backend).remove(request);
        if (draining.contains(backend) && inFlight.get(backend).isEmpty() && !removableAt.containsKey(backend)) removableAt.put(backend, tRaw);
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("assignments", assignments);
    out.put("refused", refused);
    out.put("removableAt", removableAt);
    return out;
  }
}
