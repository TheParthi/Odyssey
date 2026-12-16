public class FriendsAudience implements Audience {
  public boolean allows(User viewer, User author, FriendGraph graph) {
    return graph.areFriends(viewer.name, author.name);
  }

  public String label() {
    return "friends only";
  }
}
