import java.util.*;

class Solution {
    Map<String, String> value = new HashMap<>();
    Map<String, String> done = new HashMap<>();

    String expandText(String text) {
        String[] parts = text.split("%", -1);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < parts.length; i++) sb.append(i % 2 == 1 ? expand(parts[i]) : parts[i]);
        return sb.toString();
    }

    String expand(String key) {
        if (done.containsKey(key)) return done.get(key);
        String out = expandText(value.get(key));
        done.put(key, out);
        return out;
    }

    public String solve(String[][] replacements, String text) {
        for (String[] r : replacements) value.put(r[0], r[1]);
        return expandText(text);
    }
}
