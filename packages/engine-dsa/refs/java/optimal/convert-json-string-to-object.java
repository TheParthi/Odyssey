import java.util.*;

class Solution {
    /** One open container: its box (a list or a map) and the key waiting for a value. */
    private static final class Box {
        Object box;
        String key;
        Box(Object box) { this.box = box; }
    }

    private final ArrayList<Box> stack = new ArrayList<>();
    private Object result = null;

    @SuppressWarnings("unchecked")
    private void attach(Object v) {
        if (stack.isEmpty()) { result = v; return; }
        Box top = stack.get(stack.size() - 1);
        if (top.box instanceof List) { ((List<Object>) top.box).add(v); return; }
        ((Map<String, Object>) top.box).put(top.key, v);
        top.key = null;
    }

    public Object solve(Object str) {
        String s = (String) str;
        int i = 0;
        while (i < s.length()) {
            char c = s.charAt(i);
            if (c == '{') { stack.add(new Box(new LinkedHashMap<String, Object>())); i++; }
            else if (c == '[') { stack.add(new Box(new ArrayList<Object>())); i++; }
            else if (c == '}' || c == ']') { attach(stack.remove(stack.size() - 1).box); i++; }
            else if (c == '"') {
                int j = s.indexOf('"', i + 1);
                Box top = stack.isEmpty() ? null : stack.get(stack.size() - 1);
                if (top != null && !(top.box instanceof List) && top.key == null) top.key = s.substring(i + 1, j);
                else attach(s.substring(i + 1, j));
                i = j + 1;
            }
            else if (c == 't') { attach(Boolean.TRUE); i += 4; }
            else if (c == 'f') { attach(Boolean.FALSE); i += 5; }
            else if (c == 'n') { attach(null); i += 4; }
            else if (c == '-' || (c >= '0' && c <= '9')) {
                int j = i + 1;
                while (j < s.length() && "0123456789.eE+-".indexOf(s.charAt(j)) >= 0) j++;
                double x = Double.parseDouble(s.substring(i, j));
                attach(x == Math.rint(x) && Math.abs(x) < 9007199254740992.0 ? (Object) (long) x : (Object) x);
                i = j;
            }
            else i++;
        }
        return result;
    }
}
