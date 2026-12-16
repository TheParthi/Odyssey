public class OnlyMeAudience implements Audience {
  public boolean allows(User viewer, User author, FriendGraph graph) {
    return false;
  }

  public String label() {
    return "only me";
  }
}
