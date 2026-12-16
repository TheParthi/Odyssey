public class CloseFriendsAudience implements Audience {
  public boolean allows(User viewer, User author, FriendGraph graph) {
    return author.hasCloseFriend(viewer.name) && graph.areFriends(viewer.name, author.name);
  }

  public String label() {
    return "close friends";
  }
}
