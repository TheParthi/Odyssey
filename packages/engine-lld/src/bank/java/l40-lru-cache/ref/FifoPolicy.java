public class FifoPolicy extends ListPolicy {
  public String name() {
    return "FIFO";
  }

  public void accessed(String key) {
    // Insertion order only: reads and updates do not change who leaves first.
  }
}
