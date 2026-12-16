import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    StreamingService s = new StreamingService();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "track":
          out.add(s.addTrack(o.str("id"), o.str("title"), o.str("artist"), o.num("secs"), o.isWhole("secs")));
          break;
        case "user":
          out.add(s.addUser(o.str("name"), o.str("tier"), o.has("plan") ? o.str("plan") : null));
          break;
        case "playlist":
          out.add(s.createPlaylist(o.str("user"), o.str("name"), o.strings("tracks")));
          break;
        case "share":
          out.add(s.share(o.str("owner"), o.str("playlist"), o.str("with")));
          break;
        case "add":
          out.add(s.add(o.str("user"), o.str("playlist"), o.str("track")));
          break;
        case "play": {
          Player p = s.player(o.str("user"));
          out.add(p.play(s.playlist(o.str("playlist"))));
          break;
        }
        case "queue": {
          Player p = s.player(o.str("user"));
          out.add(p.enqueue(s.track(o.str("track"))));
          break;
        }
        case "end":
          out.add(s.player(o.str("user")).end());
          break;
        case "skip": {
          Player p = s.player(o.str("user"));
          // A missing listen time is not a whole number, so skip() refuses it once it knows a track is playing.
          out.add(p.skip(o.has("listened") ? o.num("listened") : 0, o.has("listened") && o.isWhole("listened")));
          break;
        }
        case "repeat":
          out.add(s.player(o.str("user")).setRepeat(o.str("mode")));
          break;
        case "shuffle":
          out.add(s.player(o.str("user")).shuffle(o.num("seed")));
          break;
        case "plays":
          out.add(s.plays());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
