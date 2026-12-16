import java.util.*;

class Solution {
    private String pattern, s;
    private Map<Character, String> map = new HashMap<>();
    private Set<String> used = new HashSet<>();

    public boolean solve(String pattern, String s) {
        this.pattern = pattern;
        this.s = s;
        return match(0, 0);
    }

    private boolean match(int i, int j) {
        if (i == pattern.length()) return j == s.length();
        char c = pattern.charAt(i);
        if (map.containsKey(c)) {
            String w = map.get(c);
            if (!s.startsWith(w, j)) return false;
            return match(i + 1, j + w.length());
        }
        for (int end = j + 1; end <= s.length() - (pattern.length() - i - 1); end++) {
            String w = s.substring(j, end);
            if (used.contains(w)) continue;
            map.put(c, w);
            used.add(w);
            if (match(i + 1, end)) return true;
            map.remove(c);
            used.remove(w);
        }
        return false;
    }
}
