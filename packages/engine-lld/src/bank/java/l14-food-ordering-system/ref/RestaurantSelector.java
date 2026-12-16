import java.util.List;
import java.util.Map;

public interface RestaurantSelector {
  Restaurant select(List<Restaurant> candidates, Map<String, Long> items);
}
