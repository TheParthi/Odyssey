import java.util.*;

class Solution {
    String s; Map<Long, Integer> memo = new HashMap<>();
    int longest(int i, int j, char last) {
        if (i >= j) return 0;
        long key = ((long) i * 1000 + j) * 70000 + last;
        Integer got = memo.get(key);
        if (got != null) return got;
        int best;
        if (s.charAt(i) == s.charAt(j) && s.charAt(i) != last) best = 2 + longest(i + 1, j - 1, s.charAt(i));
        else best = Math.max(longest(i + 1, j, last), longest(i, j - 1, last));
        memo.put(key, best);
        return best;
    }
    public int solve(String s) { this.s = s; return longest(0, s.length() - 1, '\0'); }
}
