import java.util.*;

class Solution {
    public Object solve(Object obj1, Object obj2) {
        return diff(obj1, obj2);
    }

    private String kind(Object x) {
        if (x instanceof List) return "array";
        if (x == null) return "null";
        if (x instanceof Boolean) return "boolean";
        if (x instanceof Number) return "number";
        if (x instanceof String) return "string";
        return "object";
    }

    /** A list is read as a map from its index to its element, as the listing does. */
    @SuppressWarnings("unchecked")
    private LinkedHashMap<String, Object> items(Object x) {
        LinkedHashMap<String, Object> out = new LinkedHashMap<>();
        if (x instanceof List) {
            List<Object> l = (List<Object>) x;
            for (int i = 0; i < l.size(); i++) out.put(String.valueOf(i), l.get(i));
            return out;
        }
        for (Map.Entry<String, Object> e : ((Map<String, Object>) x).entrySet()) out.put(e.getKey(), e.getValue());
        return out;
    }

    private boolean same(Object a, Object b) {
        if (a == null || b == null) return a == null && b == null;
        if (a instanceof Number && b instanceof Number) return ((Number) a).doubleValue() == ((Number) b).doubleValue();
        return a.equals(b);
    }

    private Object diff(Object a, Object b) {
        if (!kind(a).equals(kind(b))) return new ArrayList<>(Arrays.asList(a, b));
        if (!(a instanceof List) && !(a instanceof Map)) {
            return same(a, b) ? new LinkedHashMap<String, Object>() : new ArrayList<>(Arrays.asList(a, b));
        }
        LinkedHashMap<String, Object> bm = items(b);
        LinkedHashMap<String, Object> out = new LinkedHashMap<>();
        for (Map.Entry<String, Object> e : items(a).entrySet()) {
            if (!bm.containsKey(e.getKey())) continue;
            Object sub = diff(e.getValue(), bm.get(e.getKey()));
            int size = sub instanceof List ? ((List<?>) sub).size() : ((Map<?, ?>) sub).size();
            if (size > 0) out.put(e.getKey(), sub);
        }
        return out;
    }
}
