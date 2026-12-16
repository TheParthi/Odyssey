// Planted bug: each family member gets a fresh FamilyPlan, so the skips are not shared across the family.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class StreamingService {
  private final Map<String, Track> tracks = new LinkedHashMap<>();
  private final Map<String, User> users = new LinkedHashMap<>();
  private final Map<String, Playlist> playlists = new LinkedHashMap<>();
  private final Map<User, Player> players = new HashMap<>();
  private final PlayCounter counter = new PlayCounter();
  private final Map<String, FamilyPlan> plans = new LinkedHashMap<>();

  String addTrack(String id, String title, String artist, long secs, boolean secsWhole) {
    if (!secsWhole || secs < 1) throw new IllegalArgumentException("Track length must be positive");
    Track tr = new Track(id, title, artist, secs);
    tracks.put(id, tr);
    return "track " + id + " \"" + title + "\" by " + artist + " (" + tr.length() + ")";
  }

  String addUser(String name, String tier, String plan) {
    Tier t;
    if ("family".equals(tier)) {
      if (plan == null) throw new IllegalArgumentException("A family user needs a plan");
      plans.put(plan, new FamilyPlan(plan));
      t = new FamilyTier(plans.get(plan));
    } else t = "free".equals(tier) ? new FreeTier() : new PremiumTier();
    User u = new User(name, t);
    users.put(name, u);
    return u.describe();
  }

  String createPlaylist(String user, String name, List<String> ids) {
    User u = user(user);
    if (playlists.containsKey(name)) return "refused: playlist " + name + " exists";
    List<Track> list = new ArrayList<>();
    for (String id : ids) list.add(track(id));
    playlists.put(name, new Playlist(name, u, list));
    return user + " created " + name + " (" + ids.size() + " tracks)";
  }

  String share(String owner, String name, String other) {
    User o = user(owner);
    Playlist p = playlist(name);
    if (p.owner != o) return "refused: only " + p.owner.name + " can share " + name;
    p.share(user(other));
    return owner + " shared " + name + " with " + other;
  }

  String add(String user, String name, String trackId) {
    User u = user(user);
    Playlist p = playlist(name);
    Track tr = track(trackId);
    if (!p.canEdit(u)) return "refused: " + user + " cannot edit " + name;
    return user + " added " + trackId + " to " + name + " (" + p.add(tr) + " tracks)";
  }

  Player player(String user) {
    User u = user(user);
    Player p = players.get(u);
    if (p == null) {
      p = new Player(u, counter);
      players.put(u, p);
    }
    return p;
  }

  Playlist playlist(String name) {
    Playlist p = playlists.get(name);
    if (p == null) throw new IllegalArgumentException("Unknown playlist " + name);
    return p;
  }

  Track track(String id) {
    Track tr = tracks.get(id);
    if (tr == null) throw new IllegalArgumentException("Unknown track " + id);
    return tr;
  }

  String plays() {
    return counter.report(new ArrayList<>(tracks.values()));
  }

  User user(String name) {
    User u = users.get(name);
    if (u == null) throw new IllegalArgumentException("Unknown user " + name);
    return u;
  }
}
