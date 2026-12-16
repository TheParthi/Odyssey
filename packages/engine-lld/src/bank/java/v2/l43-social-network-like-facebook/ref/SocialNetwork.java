import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class SocialNetwork {
  private final Map<String, User> users = new LinkedHashMap<>();
  private final FriendGraph graph = new FriendGraph();
  private final Map<String, Post> posts = new LinkedHashMap<>();
  private final ChronologicalFeed ranking = new ChronologicalFeed();

  private static String plural(long n, String word) {
    return n + " " + word + (n == 1 ? "" : "s");
  }

  String join(String name) {
    if (users.containsKey(name)) return "refused: " + name + " already exists";
    users.put(name, new User(name));
    graph.add(name);
    return name + " joined";
  }

  String request(String from, String to) {
    User a = user(from);
    User b = user(to);
    if (from.equals(to)) return "refused: cannot befriend yourself";
    if (a.blocks(to) || b.blocks(from)) return "refused: " + from + " cannot reach " + to;
    if (graph.areFriends(from, to)) return "refused: " + from + " and " + to + " are already friends";
    if (graph.hasPending(from, to)) return "refused: request " + from + " → " + to + " already pending";
    // Crossed requests: if the other person already asked, asking back is the same as accepting.
    if (graph.accept(from, to)) return from + " → " + to + ": " + to + " had already asked; now friends";
    graph.request(from, to);
    return from + " → " + to + ": friend request sent";
  }

  String accept(String user, String from) {
    user(user);
    user(from);
    return graph.accept(user, from) ? user + " accepted " + from + "; now friends" : "refused: no request from " + from + " to " + user;
  }

  String unfriend(String user, String other) {
    user(user);
    user(other);
    return graph.remove(user, other) ? user + " and " + other + " are no longer friends" : "refused: " + user + " and " + other + " are not friends";
  }

  String block(String user, String other) {
    User u = user(user);
    user(other);
    if (u.blocks(other)) return "refused: " + user + " already blocked " + other;
    u.block(other);
    return user + " blocked " + other + (graph.remove(user, other) ? "; friendship removed" : "");
  }

  String addCloseFriend(String user, String friend) {
    User u = user(user);
    user(friend);
    if (!graph.areFriends(user, friend)) return "refused: " + friend + " is not a friend of " + user;
    u.addCloseFriend(friend);
    return user + " added " + friend + " to close friends";
  }

  String post(String user, String text, String audience, long at, boolean atWhole) {
    User u = user(user);
    if (!atWhole || at < 0) throw new IllegalArgumentException("Invalid time");
    Audience policy = "public".equals(audience) ? new PublicAudience() : "friends".equals(audience) ? new FriendsAudience() : "close".equals(audience) ? new CloseFriendsAudience() : new OnlyMeAudience();
    long seq = posts.size() + 1;
    Post p = new Post("p" + seq, seq, u, text, at, policy);
    posts.put(p.id, p);
    return p.id + " by " + user + " (" + policy.label() + ")";
  }

  String like(String user, String postId) {
    User u = user(user);
    Post p = postById(postId);
    if (!canSee(u, p)) return "refused: " + user + " cannot see " + postId;
    long n = p.like(user);
    return n < 0 ? "refused: " + user + " already liked " + postId : user + " liked " + postId + " (" + plural(n, "like") + ")";
  }

  String comment(String user, String postId, String text) {
    User u = user(user);
    Post p = postById(postId);
    if (!canSee(u, p)) return "refused: " + user + " cannot see " + postId;
    return user + " commented on " + postId + " (" + plural(p.addComment(new Comment(u, text)), "comment") + ")";
  }

  String comments(String viewer, String postId) {
    User v = user(viewer);
    Post p = postById(postId);
    if (!canSee(v, p)) return "refused: " + viewer + " cannot see " + postId;
    List<String> shown = new ArrayList<>();
    for (Comment c : p.comments) if (!c.hiddenFrom(v)) shown.add(c.author.name + " \"" + c.text + "\"");
    return postId + " comments for " + viewer + ": " + (shown.isEmpty() ? "none" : String.join(", ", shown));
  }

  String profile(String viewer, String user) {
    User v = user(viewer);
    User u = user(user);
    List<Post> mine = new ArrayList<>();
    for (Post p : posts.values()) if (p.author == u && canSee(v, p)) mine.add(p);
    List<String> visible = new ArrayList<>();
    for (Post p : ranking.rank(mine)) visible.add(p.shortText(false));
    return user + " as seen by " + viewer + ": " + (visible.isEmpty() ? "nothing visible" : String.join(", ", visible));
  }

  String feed(String user, long limit, boolean limitWhole) {
    User v = user(user);
    if (!limitWhole || limit < 1) throw new IllegalArgumentException("Invalid limit");
    List<Post> candidates = new ArrayList<>();
    for (Post p : posts.values()) if ((p.author == v || graph.areFriends(user, p.author.name)) && canSee(v, p)) candidates.add(p);
    List<Post> ranked = ranking.rank(candidates);
    List<String> top = new ArrayList<>();
    for (int i = 0; i < ranked.size() && i < limit; i++) top.add(ranked.get(i).shortText(true));
    return "feed for " + user + ": " + (top.isEmpty() ? "empty" : String.join(", ", top));
  }

  boolean canSee(User viewer, Post p) {
    if (viewer == p.author) return true;
    if (viewer.blocks(p.author.name) || p.author.blocks(viewer.name)) return false;
    return p.audience.allows(viewer, p.author, graph);
  }

  User user(String name) {
    User u = users.get(name);
    if (u == null) throw new IllegalArgumentException("Unknown user " + name);
    return u;
  }

  Post postById(String id) {
    Post p = posts.get(id);
    if (p == null) throw new IllegalArgumentException("Unknown post " + id);
    return p;
  }
}
