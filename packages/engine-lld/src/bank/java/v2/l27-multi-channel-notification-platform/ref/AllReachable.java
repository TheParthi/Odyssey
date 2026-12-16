import java.util.List;

public class AllReachable implements RoutingStrategy {
  public List<Channel> route(UserProfile user, ChannelRegistry registry) {
    return registry.reachable(user.channels);
  }
}
