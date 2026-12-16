import java.util.*;

class Solution {
    public Object solve(Object obj) {
        return fix(obj);
    }

    @SuppressWarnings("unchecked")
    private Object fix(Object value) {
        if (value instanceof String && value.equals("<undefined>")) return null;
        if (value instanceof List) {
            List<Object> out = new ArrayList<>();
            for (Object x : (List<Object>) value) out.add(fix(x));
            return out;
        }
        if (value instanceof Map) {
            LinkedHashMap<String, Object> out = new LinkedHashMap<>();
            for (Map.Entry<String, Object> e : ((Map<String, Object>) value).entrySet()) out.put(e.getKey(), fix(e.getValue()));
            return out;
        }
        return value;
    }
}
