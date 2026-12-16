import java.util.*;

class Solution {
    public Object solve(Object obj1, Object obj2) {
        return merge(obj1, obj2);
    }

    private boolean isBox(Object x) { return x instanceof Map || x instanceof List; }

    @SuppressWarnings("unchecked")
    private Object merge(Object a, Object b) {
        if (!isBox(a) || !isBox(b) || (a instanceof List) != (b instanceof List)) return b;
        if (a instanceof List) {
            List<Object> x = (List<Object>) a, y = (List<Object>) b;
            for (int i = 0; i < y.size(); i++) {
                if (i < x.size()) x.set(i, merge(x.get(i), y.get(i)));
                else x.add(y.get(i));
            }
            return x;
        }
        Map<String, Object> x = (Map<String, Object>) a, y = (Map<String, Object>) b;
        for (Map.Entry<String, Object> e : y.entrySet()) {
            x.put(e.getKey(), x.containsKey(e.getKey()) ? merge(x.get(e.getKey()), e.getValue()) : e.getValue());
        }
        return x;
    }
}
