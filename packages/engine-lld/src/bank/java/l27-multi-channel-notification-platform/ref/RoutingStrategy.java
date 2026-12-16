import java.util.List;

/** Chooses channels for a category. */
public interface RoutingStrategy {
  List<Channel> route(UserProfile user, ChannelRegistry registry);
}
