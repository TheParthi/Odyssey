import java.util.*;

class Solution {
    private final Map<Integer, Integer> memo = new HashMap<>();

    private int fib(int k) {
        if (k <= 1) return k;
        Integer hit = memo.get(k);
        if (hit != null) return hit;
        int value = fib(k - 1) + fib(k - 2);
        memo.put(k, value);
        return value;
    }

    public int solve(int n) {
        return fib(n);
    }
}
