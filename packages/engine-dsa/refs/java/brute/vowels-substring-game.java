import java.util.*;

class Solution {
    HashMap<String, Boolean> memo = new HashMap<>();
    boolean wins(String t, boolean alice) {
        String key = (alice ? "A:" : "B:") + t;
        Boolean m = memo.get(key);
        if (m != null) return m;
        boolean result = false;
        for (int i = 0; i < t.length() && !result; i++) {
            int vowels = 0;
            for (int j = i; j < t.length() && !result; j++) {
                if ("aeiou".indexOf(t.charAt(j)) >= 0) vowels++;
                if (vowels % 2 == (alice ? 1 : 0)) result = !wins(t.substring(0, i) + t.substring(j + 1), !alice);
            }
        }
        memo.put(key, result);
        return result;
    }
    public boolean solve(String s) {
        return wins(s, true);
    }
}
