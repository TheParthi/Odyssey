/** Who may see a post, besides its author. */
public interface Audience {
  boolean allows(User viewer, User author, FriendGraph graph);
  String label();
}
