import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

public class Playlist {
  final String name;
  final User owner;
  private final Set<User> collaborators = new LinkedHashSet<>();
  final List<Track> tracks;

  Playlist(String name, User owner, List<Track> tracks) {
    this.name = name;
    this.owner = owner;
    this.tracks = new ArrayList<>(tracks);
  }

  boolean canEdit(User u) {
    return u == owner || collaborators.contains(u);
  }

  void share(User u) {
    collaborators.add(u);
  }

  long add(Track t) {
    tracks.add(t);
    return tracks.size();
  }
}
