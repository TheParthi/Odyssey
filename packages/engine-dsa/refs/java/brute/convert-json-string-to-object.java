import java.util.*;

class Solution {
    public Object solve(Object str) {
        return readValue((String) str)[0];
    }

    // Each reader returns { value, a new copy of the text left after it }.
    private Object[] readValue(String s) {
        String t = s.stripLeading();
        if (t.charAt(0) == '{') return readObject(t.substring(1));
        if (t.charAt(0) == '[') return readArray(t.substring(1));
        if (t.charAt(0) == '"') {
            int end = t.indexOf('"', 1);
            return new Object[] { t.substring(1, end), t.substring(end + 1) };
        }
        if (t.startsWith("true")) return new Object[] { Boolean.TRUE, t.substring(4) };
        if (t.startsWith("false")) return new Object[] { Boolean.FALSE, t.substring(5) };
        if (t.startsWith("null")) return new Object[] { null, t.substring(4) };
        int k = 0;
        while (k < t.length() && "0123456789.eE+-".indexOf(t.charAt(k)) >= 0) k++;
        double x = Double.parseDouble(t.substring(0, k));
        Object num = x == Math.rint(x) && Math.abs(x) < 9007199254740992.0 ? (Object) (long) x : (Object) x;
        return new Object[] { num, t.substring(k) };
    }

    private Object[] readArray(String s) {
        List<Object> arr = new ArrayList<>();
        String rest = s.stripLeading();
        if (rest.charAt(0) == ']') return new Object[] { arr, rest.substring(1) };
        while (true) {
            Object[] r = readValue(rest);
            arr.add(r[0]);
            rest = ((String) r[1]).stripLeading();
            if (rest.charAt(0) == ']') return new Object[] { arr, rest.substring(1) };
            rest = rest.substring(1);
        }
    }

    private Object[] readObject(String s) {
        Map<String, Object> obj = new LinkedHashMap<>();
        String rest = s.stripLeading();
        if (rest.charAt(0) == '}') return new Object[] { obj, rest.substring(1) };
        while (true) {
            Object[] k = readValue(rest);
            Object[] v = readValue(((String) k[1]).stripLeading().substring(1));
            obj.put((String) k[0], v[0]);
            rest = ((String) v[1]).stripLeading();
            if (rest.charAt(0) == '}') return new Object[] { obj, rest.substring(1) };
            rest = rest.substring(1);
        }
    }
}
