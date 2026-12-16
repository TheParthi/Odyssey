public class PublicAudience implements Audience {
  public boolean allows(User viewer, User author, FriendGraph graph) {
    return true;
  }

  public String label() {
    return "public";
  }
}
