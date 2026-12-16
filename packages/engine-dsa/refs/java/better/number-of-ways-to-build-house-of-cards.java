import java.util.*;

class Solution {
    Map<Long, Long> memo = new HashMap<>();
    long count(int k, int left) {
        if (left == 0) return 1;
        if (3 * k - 1 > left) return 0;
        long key = (long) k * 100000 + left;
        Long got = memo.get(key);
        if (got != null) return got;
        long ways = count(k + 1, left - (3 * k - 1)) + count(k + 1, left);
        memo.put(key, ways);
        return ways;
    }
    public int solve(int n) { return (int) count(1, n); }
}
