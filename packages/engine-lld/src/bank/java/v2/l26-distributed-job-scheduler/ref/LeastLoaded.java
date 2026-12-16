import java.util.ArrayList;
import java.util.List;

public class LeastLoaded implements WorkerSelector {
  public Worker pick(List<Worker> workers) {
    List<Worker> open = new ArrayList<>();
    for (Worker w : workers) if (w.hasRoom()) open.add(w);
    open.sort((a, b) -> {
      int d = Integer.compare(a.load(), b.load());
      return d != 0 ? d : a.id.compareTo(b.id);
    });
    return open.isEmpty() ? null : open.get(0);
  }
}
