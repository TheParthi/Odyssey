import java.util.*;

class Solution {
    public Object solve(Object o1, Object o2) {
        return equal(o1, o2);
    }

    @SuppressWarnings("unchecked")
    private boolean equal(Object a, Object b) {
        boolean ab = a instanceof Boolean, bb = b instanceof Boolean;
        if (ab != bb) return false;
        if (ab) return a.equals(b);
        if (a == null || b == null) return a == null && b == null;
        if (a instanceof String || b instanceof String) return a instanceof String && b instanceof String && a.equals(b);
        if (a instanceof Number || b instanceof Number) {
            if (!(a instanceof Number) || !(b instanceof Number)) return false;
            // JavaScript has one number type: 1.0 and 1 are the same value.
            return ((Number) a).doubleValue() == ((Number) b).doubleValue();
        }
        boolean al = a instanceof List, bl = b instanceof List;
        if (al != bl) return false;
        if (al) {
            List<Object> x = (List<Object>) a, y = (List<Object>) b;
            if (x.size() != y.size()) return false;
            for (int i = 0; i < x.size(); i++) if (!equal(x.get(i), y.get(i))) return false;
            return true;
        }
        if (!(a instanceof Map) || !(b instanceof Map)) return a == b;
        Map<String, Object> x = (Map<String, Object>) a, y = (Map<String, Object>) b;
        if (x.size() != y.size()) return false;
        for (Map.Entry<String, Object> e : x.entrySet()) {
            if (!y.containsKey(e.getKey()) || !equal(e.getValue(), y.get(e.getKey()))) return false;
        }
        return true;
    }
}
