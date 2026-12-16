import java.util.*;

class Solution {
    int[] digits; Map<Integer, Long> memo = new HashMap<>();
    long count(int pos, int ones, boolean tight) {
        if (pos == digits.length) return ones;
        int key = pos * 100 + ones;
        if (!tight && memo.containsKey(key)) return memo.get(key);
        int top = tight ? digits[pos] : 9;
        long total = 0;
        for (int d = 0; d <= top; d++) total += count(pos + 1, ones + (d == 1 ? 1 : 0), tight && d == top);
        if (!tight) memo.put(key, total);
        return total;
    }
    public int solve(int n) {
        String s = String.valueOf(n);
        digits = new int[s.length()];
        for (int i = 0; i < s.length(); i++) digits[i] = s.charAt(i) - '0';
        return (int) count(0, 0, true);
    }
}
