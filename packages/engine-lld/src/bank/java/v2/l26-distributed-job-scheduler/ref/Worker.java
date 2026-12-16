import java.util.LinkedHashSet;
import java.util.Set;

public class Worker {
  boolean alive = true;
  private final Set<String> running = new LinkedHashSet<>();
  final String id;
  final long slots;

  Worker(String id, long slots) {
    this.id = id;
    this.slots = slots;
  }

  int load() {
    return running.size();
  }

  void take(String jobId) {
    running.add(jobId);
  }

  void free(String jobId) {
    running.remove(jobId);
  }

  boolean hasRoom() {
    return alive && running.size() < slots;
  }
}
