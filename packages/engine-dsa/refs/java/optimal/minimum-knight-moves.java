import java.util.*;

class Solution {
    private final Map<Long, Integer> memo = new HashMap<>();
    private int best(int a, int b) {
        a = Math.abs(a); b = Math.abs(b);
        if (a + b == 0) return 0;
        if (a + b == 2) return 2;
        long key = (long) a * 100000L + b;
        Integer m = memo.get(key);
        if (m != null) return m;
        int moves = Math.min(best(a - 1, b - 2), best(a - 2, b - 1)) + 1;
        memo.put(key, moves);
        return moves;
    }
    public int solve(int x, int y) {
        return best(x, y);
    }
}
