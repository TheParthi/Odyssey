import java.util.List;

/** Arranges a context's tracks for playing, starting from first. */
public interface PlayOrder {
  List<Track> arrange(List<Track> tracks, Track first);
}
