import java.util.List;
import java.util.Map;

public class CheapestSelector implements RestaurantSelector {
  public Restaurant select(List<Restaurant> candidates, Map<String, Long> items) {
    Restaurant best = null;
    for (Restaurant r : candidates) if (r.canServe(items) && (best == null || r.quote(items) < best.quote(items))) best = r;
    return best;
  }
}
