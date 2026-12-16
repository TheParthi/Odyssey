import java.util.*;

class Solution {
    private String num(Object v) {
        double d = ((Number) v).doubleValue();
        if (d == Math.rint(d) && Math.abs(d) < 1e21 && !Double.isInfinite(d)) return String.valueOf((long) d);
        return String.valueOf(d);
    }

    @SuppressWarnings("unchecked")
    private void write(StringBuilder b, Object v) {
        if (v == null) { b.append("null"); return; }
        if (v instanceof Boolean) { b.append(v); return; }
        if (v instanceof Number) { b.append(num(v)); return; }
        if (v instanceof String) { b.append('"').append(v).append('"'); return; }
        if (v instanceof List) {
            b.append('[');
            List<Object> l = (List<Object>) v;
            for (int i = 0; i < l.size(); i++) { if (i > 0) b.append(','); write(b, l.get(i)); }
            b.append(']');
            return;
        }
        b.append('{');
        boolean first = true;
        for (Map.Entry<String, Object> e : ((Map<String, Object>) v).entrySet()) {
            if (!first) b.append(',');
            first = false;
            b.append('"').append(e.getKey()).append("\":");
            write(b, e.getValue());
        }
        b.append('}');
    }

    private String text(Object v) { StringBuilder b = new StringBuilder(); write(b, v); return b.toString(); }

    private String kind(Object x) {
        if (x instanceof List) return "array";
        if (x == null) return "null";
        if (x instanceof Boolean) return "boolean";
        if (x instanceof Number) return "number";
        if (x instanceof String) return "string";
        return "object";
    }

    @SuppressWarnings("unchecked")
    private List<String> keys(Object x) {
        List<String> out = new ArrayList<>();
        if (x instanceof List) { for (int i = 0; i < ((List<Object>) x).size(); i++) out.add(String.valueOf(i)); }
        else out.addAll(((Map<String, Object>) x).keySet());
        return out;
    }

    @SuppressWarnings("unchecked")
    private Object at(Object x, String key) {
        if (x instanceof List) return ((List<Object>) x).get(Integer.parseInt(key));
        return ((Map<String, Object>) x).get(key);
    }

    private Object diff(Object a, Object b) {
        if (text(a).equals(text(b))) return new LinkedHashMap<String, Object>();
        String ka = kind(a), kb = kind(b);
        if (!ka.equals(kb) || (!ka.equals("object") && !ka.equals("array"))) return new ArrayList<>(Arrays.asList(a, b));
        LinkedHashMap<String, Object> out = new LinkedHashMap<>();
        List<String> keysB = keys(b);
        for (String key : keys(a)) {
            boolean shared = false;
            for (String other : keysB) if (other.equals(key)) shared = true;
            if (shared) {
                Object sub = diff(at(a, key), at(b, key));
                int size = sub instanceof List ? ((List<?>) sub).size() : ((Map<?, ?>) sub).size();
                if (size > 0) out.put(key, sub);
            }
        }
        return out;
    }

    public Object solve(Object obj1, Object obj2) { return diff(obj1, obj2); }
}
