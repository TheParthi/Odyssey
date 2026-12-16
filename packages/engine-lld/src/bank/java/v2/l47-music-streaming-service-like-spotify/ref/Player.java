import java.util.ArrayList;
import java.util.List;

public class Player {
  private final User user;
  private final PlayCounter counter;
  private List<Track> order = new ArrayList<>();
  private int pos = 0;
  private Track current = null;
  private String contextName = "";
  private final List<Track> queue = new ArrayList<>();
  private String repeat = "off";
  private long skipsUsed = 0;
  private long sinceAd = 0;

  Player(User user, PlayCounter counter) {
    this.user = user;
    this.counter = counter;
  }

  String play(Playlist p) {
    if (p.tracks.isEmpty()) return "refused: " + p.name + " is empty";
    // Playing takes a snapshot of the playlist; later edits apply to the next play.
    order = new SequentialOrder().arrange(p.tracks, p.tracks.get(0));
    pos = 0;
    contextName = p.name;
    current = order.isEmpty() ? null : order.get(0);
    skipsUsed = 0;
    return user.name + ": now playing " + playing().label();
  }

  String enqueue(Track t) {
    queue.add(t);
    return user.name + " queued " + t.id + " (" + queue.size() + " in queue)";
  }

  String end() {
    Track cur = current;
    if (cur == null) return "refused: " + user.name + " is not playing anything";
    boolean counted = counter.record(cur, null);
    return user.name + ": " + cur.id + " played" + advance(true, counted);
  }

  String skip(long listened, boolean listenedWhole) {
    Track cur = current;
    if (cur == null) return "refused: " + user.name + " is not playing anything";
    if (!listenedWhole || listened < 0 || listened > cur.secs) throw new IllegalArgumentException("Invalid listen time");
    FamilyPlan plan = user.tier.plan();
    if (plan != null && !plan.takeSkip()) return "refused: " + user.name + " has no skips left (family " + plan.name + ": " + FamilyTier.SHARED_SKIPS + " shared)";
    Long limit = user.tier.skipsPerSession();
    if (limit != null && skipsUsed >= limit) return "refused: " + user.name + " has no skips left (" + user.tier.name() + " tier: " + limit + " per session)";
    skipsUsed += 1;
    boolean counted = counter.record(cur, listened);
    return user.name + ": skipped " + cur.id + " after " + listened + " s (" + (counted ? "counted" : "not counted") + ")" + advance(false, counted);
  }

  String setRepeat(String mode) {
    repeat = mode;
    return user.name + ": repeat " + mode;
  }

  String shuffle(long seed) {
    Track cur = current;
    if (cur == null) return "refused: " + user.name + " is not playing anything";
    order = new ShuffledOrder(seed).arrange(order, cur);
    pos = 0;
    List<String> next = new ArrayList<>();
    for (int i = 1; i < order.size(); i++) next.add(order.get(i).id);
    return user.name + ": shuffle on (seed " + seed + "), up next " + String.join(", ", next);
  }

  // Next track: repeat-one (natural end only), then the user's queue, then the context, wrapping on repeat-all.
  String advance(boolean natural, boolean counted) {
    Track next = null;
    if (natural && "one".equals(repeat)) next = current;
    else if (!queue.isEmpty()) next = queue.remove(0);
    else if (pos + 1 < order.size()) {
      pos += 1;
      next = order.get(pos);
    } else if ("all".equals(repeat)) {
      pos = 0;
      next = order.isEmpty() ? null : order.get(0);
    }
    current = next;
    if (next == null) return "; end of " + contextName;
    Long every = user.tier.adEvery();
    String ad = "";
    if (counted && every != null) {
      sinceAd += 1;
      if (sinceAd >= every) {
        sinceAd = 0;
        ad = "; ad break";
      }
    }
    return ad + "; now playing " + next.label();
  }

  Track playing() {
    if (current == null) throw new IllegalArgumentException("Nothing playing");
    return current;
  }
}
