import java.util.*;

class Solution {
    private String kindOf(Object x) {
        if (x instanceof List) return "array";
        if (x instanceof Map) return "object";
        return "leaf";
    }

    @SuppressWarnings("unchecked")
    private Object copy(Object x) {
        if (x instanceof List) {
            List<Object> out = new ArrayList<>();
            for (Object v : (List<Object>) x) out.add(copy(v));
            return out;
        }
        if (x instanceof Map) {
            LinkedHashMap<String, Object> out = new LinkedHashMap<>();
            for (Map.Entry<String, Object> e : ((Map<String, Object>) x).entrySet()) out.put(e.getKey(), copy(e.getValue()));
            return out;
        }
        return x;
    }

    @SuppressWarnings("unchecked")
    private Object merge(Object a, Object b) {
        String ka = kindOf(a), kb = kindOf(b);
        if (!ka.equals(kb) || ka.equals("leaf")) return copy(b);
        if (ka.equals("array")) {
            List<Object> x = (List<Object>) a, y = (List<Object>) b, out = new ArrayList<>();
            for (int i = 0; i < x.size(); i++) {
                boolean found = false;
                for (int j = 0; j < y.size(); j++) if (j == i) found = true;
                out.add(found ? merge(x.get(i), y.get(i)) : copy(x.get(i)));
            }
            for (int j = x.size(); j < y.size(); j++) out.add(copy(y.get(j)));
            return out;
        }
        Map<String, Object> x = (Map<String, Object>) a, y = (Map<String, Object>) b;
        LinkedHashMap<String, Object> out = new LinkedHashMap<>();
        List<String> keysA = new ArrayList<>(x.keySet()), keysB = new ArrayList<>(y.keySet());
        for (String key : keysA) {
            boolean found = false;
            for (String other : keysB) if (other.equals(key)) found = true;
            out.put(key, found ? merge(x.get(key), y.get(key)) : copy(x.get(key)));
        }
        for (String key : keysB) if (!keysA.contains(key)) out.put(key, copy(y.get(key)));
        return out;
    }

    public Object solve(Object obj1, Object obj2) { return merge(obj1, obj2); }
}
