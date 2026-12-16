import java.util.List;

/** Chooses a worker with room for one more job. */
public interface WorkerSelector {
  Worker pick(List<Worker> workers);
}
