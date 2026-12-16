import java.util.List;

public class Version {
  final long number;
  final List<String> chunks;
  final long size;

  Version(long number, List<String> chunks, long size) {
    this.number = number;
    this.chunks = chunks;
    this.size = size;
  }

  public String content() {
    return String.join("", chunks);
  }
}
