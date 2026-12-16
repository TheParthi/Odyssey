import java.util.*;

class Solution {
    String[][] lists; Map<String, Boolean> memo = new HashMap<>();
    boolean wins(String word, int player) {
        Boolean got = memo.get(word);
        if (got != null) return got;
        boolean result = false;
        for (String w : lists[player]) {
            if (w.compareTo(word) > 0 && (w.charAt(0) == word.charAt(0) || w.charAt(0) == word.charAt(0) + 1)) {
                if (!wins(w, 1 - player)) { result = true; break; }
            }
        }
        memo.put(word, result);
        return result;
    }
    public boolean solve(String[] a, String[] b) { lists = new String[][] {a, b}; return !wins(a[0], 1); }
}
