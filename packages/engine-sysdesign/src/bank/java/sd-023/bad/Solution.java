// Planted bug: the leeway is applied the wrong way round for exp (now >= exp - leeway).
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-023 JWT time claims: exp, nbf and iat checked against now with a symmetric leeway. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double skew = Json.num(in.get("leewaySeconds"));
    if (!(skew >= 0)) throw new IllegalArgumentException("leewaySeconds must not be negative");
    for (String name : new String[] {"now", "exp", "nbf", "iat"}) {
      Object v = in.get(name);
      if (v != null && (Json.num(v) != Math.rint(Json.num(v)) || Double.isInfinite(Json.num(v)))) throw new IllegalArgumentException(name + " must be a whole number of seconds");
    }
    double now = Json.num(in.get("now"));
    List<Object> problems = new ArrayList<>();
    if (in.get("exp") == null) {
      if (Json.bool(in.get("requireExp"))) problems.add("missing-exp");
    } else if (now >= Json.num(in.get("exp")) - skew) problems.add("expired");
    if (in.get("nbf") != null && now < Json.num(in.get("nbf")) - skew) problems.add("not-yet-valid");
    if (in.get("iat") != null && Json.num(in.get("iat")) > now + skew) problems.add("issued-in-future");
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("valid", problems.isEmpty());
    out.put("problems", problems);
    return out;
  }
}
