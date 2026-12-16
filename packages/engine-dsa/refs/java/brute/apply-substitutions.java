import java.util.*;

class Solution {
    public String solve(String[][] replacements, String text) {
        Map<String, String> value = new HashMap<>();
        for (String[] r : replacements) value.put(r[0], r[1]);
        String s = text;
        int at = s.indexOf('%');
        while (at != -1) {
            String key = s.substring(at + 1, at + 2);
            s = s.substring(0, at) + value.get(key) + s.substring(at + 3);
            at = s.indexOf('%');
        }
        return s;
    }
}
