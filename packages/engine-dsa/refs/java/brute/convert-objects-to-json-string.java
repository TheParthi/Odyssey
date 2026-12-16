import java.util.*;

class Solution {
    private String num(Object v) {
        double d = ((Number) v).doubleValue();
        if (d == Math.rint(d) && Math.abs(d) < 1e21 && !Double.isInfinite(d)) return String.valueOf((long) d);
        return String.valueOf(d);
    }

    @SuppressWarnings("unchecked")
    private String str(Object v) {
        if (v == null) return "null";
        if (v instanceof String) return "\"" + v + "\"";
        if (v instanceof Boolean) return ((Boolean) v) ? "true" : "false";
        if (v instanceof Number) return num(v);
        if (v instanceof List) {
            List<Object> l = (List<Object>) v;
            String text = "[";
            for (int i = 0; i < l.size(); i++) { if (i > 0) text += ","; text += str(l.get(i)); }
            return text + "]";
        }
        Map<String, Object> m = (Map<String, Object>) v;
        String text = "{";
        boolean first = true;
        for (Map.Entry<String, Object> e : m.entrySet()) {
            if (!first) text += ",";
            first = false;
            text += "\"" + e.getKey() + "\":" + str(e.getValue());
        }
        return text + "}";
    }

    public Object solve(Object value) { return str(value); }
}
