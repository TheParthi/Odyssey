import java.util.ArrayList;
import java.util.List;

public class FirstReachable implements RoutingStrategy {
  public List<Channel> route(UserProfile user, ChannelRegistry registry) {
    List<Channel> all = registry.reachable(user.channels);
    List<Channel> out = new ArrayList<>();
    if (!all.isEmpty()) out.add(all.get(0));
    return out;
  }
}
