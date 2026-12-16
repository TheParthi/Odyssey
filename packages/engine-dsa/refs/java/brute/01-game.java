import java.util.*;

class Solution {
    private final Map<String, Boolean> memo = new HashMap<>();

    public boolean solve(String s) {
        memo.clear();
        return wins(s);
    }

    private boolean wins(String t) {
        Boolean known = memo.get(t);
        if (known != null) return known;
        boolean result = false;
        for (int i = 0; i + 1 < t.length(); i++) {
            if (t.charAt(i) == t.charAt(i + 1)) continue;
            String next = t.substring(0, i) + t.substring(i + 2);
            if (!wins(next)) {
                result = true;
                break;
            }
        }
        memo.put(t, result);
        return result;
    }
}
