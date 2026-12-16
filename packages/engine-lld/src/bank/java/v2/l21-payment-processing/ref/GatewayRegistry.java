import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

public class GatewayRegistry {
  final WalletGateway wallet = new WalletGateway();
  private final Map<String, Gateway> byMethod = new LinkedHashMap<>();
  private final Set<String> down = new LinkedHashSet<>();

  GatewayRegistry() {
    byMethod.put("card", new CardGateway());
    byMethod.put("upi", new UpiGateway());
    byMethod.put("wallet", wallet);
  }

  Gateway get(String method) {
    Gateway gateway = byMethod.get(method);
    if (gateway == null) throw new IllegalArgumentException("Unknown method " + method);
    return gateway;
  }

  void setDown(String method, boolean isDown) {
    get(method);
    if (isDown) down.add(method);
    else down.remove(method);
  }

  boolean isDown(String method) {
    return down.contains(method);
  }
}
