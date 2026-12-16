import java.util.*;

class Solution {
    private final StringBuilder parts = new StringBuilder();

    public Object solve(Object value) {
        write(value);
        return parts.toString();
    }

    /** JavaScript prints a whole number without a decimal point; the listing relies on that. */
    private String num(Object v) {
        double d = ((Number) v).doubleValue();
        if (d == Math.rint(d) && Math.abs(d) < 1e21 && !Double.isInfinite(d)) return String.valueOf((long) d);
        return String.valueOf(d);
    }

    @SuppressWarnings("unchecked")
    private void write(Object v) {
        if (v == null) { parts.append("null"); return; }
        if (v instanceof Boolean) { parts.append(((Boolean) v) ? "true" : "false"); return; }
        if (v instanceof Number) { parts.append(num(v)); return; }
        if (v instanceof String) { parts.append('"').append((String) v).append('"'); return; }
        if (v instanceof List) {
            List<Object> l = (List<Object>) v;
            parts.append('[');
            for (int i = 0; i < l.size(); i++) {
                if (i > 0) parts.append(',');
                write(l.get(i));
            }
            parts.append(']');
            return;
        }
        Map<String, Object> m = (Map<String, Object>) v;
        parts.append('{');
        boolean first = true;
        for (Map.Entry<String, Object> e : m.entrySet()) {
            if (!first) parts.append(',');
            first = false;
            parts.append('"').append(e.getKey()).append("\":");
            write(e.getValue());
        }
        parts.append('}');
    }
}
