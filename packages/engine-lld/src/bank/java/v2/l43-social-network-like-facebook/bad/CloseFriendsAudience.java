// Planted bug: the close-friends audience lets every friend see the post, ignoring the author's close-friends list.
public class CloseFriendsAudience implements Audience {
  public boolean allows(User viewer, User author, FriendGraph graph) {
    return graph.areFriends(viewer.name, author.name);
  }

  public String label() {
    return "close friends";
  }
}
