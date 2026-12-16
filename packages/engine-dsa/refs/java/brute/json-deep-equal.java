import java.util.*;

class Solution {
    public Object solve(Object o1, Object o2) {
        String left = canon(o1);
        String right = canon(o2);
        return left.equals(right);
    }

    private static String quote(String s) {
        StringBuilder sb = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            if (c == '"' || c == '\\') sb.append('\\').append(c);
            else if (c < 0x20) sb.append(String.format("\\u%04x", (int) c));
            else sb.append(c);
        }
        return sb.append('"').toString();
    }

    @SuppressWarnings("unchecked")
    private String canon(Object x) {
        if (x == null) return "null";
        if (x instanceof Boolean) return x.toString();
        if (x instanceof String) return quote((String) x);
        if (x instanceof Number) {
            // JavaScript has one number type: 1 and 1.0 are written the same way.
            double d = ((Number) x).doubleValue();
            return Double.toString(d == 0 ? 0.0 : d);
        }
        if (x instanceof List) {
            List<String> items = new ArrayList<>();
            for (Object item : (List<Object>) x) items.add(canon(item));
            return "[" + String.join(",", items) + "]";
        }
        Map<String, Object> m = (Map<String, Object>) x;
        List<String> keys = new ArrayList<>(m.keySet());
        Collections.sort(keys);
        List<String> parts = new ArrayList<>();
        for (String key : keys) parts.add(quote(key) + ":" + canon(m.get(key)));
        return "{" + String.join(",", parts) + "}";
    }
}
