import java.util.ArrayList;
import java.util.List;

public class SequentialOrder implements PlayOrder {
  public List<Track> arrange(List<Track> tracks, Track first) {
    return new ArrayList<>(tracks);
  }
}
