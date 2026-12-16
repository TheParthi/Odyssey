import java.util.*;

class Solution {
    public int solve(int[] nums) {
        TreeMap<Integer, Long> cnt = new TreeMap<>();
        for (int x : nums) cnt.merge(x, 1L, Long::sum);
        long count = 0;
        for (int a : cnt.keySet()) for (int b : cnt.keySet()) for (int c : cnt.keySet()) {
            int s = a + b + c;
            int hits = (s % a == 0 ? 1 : 0) + (s % b == 0 ? 1 : 0) + (s % c == 0 ? 1 : 0);
            if (hits != 1) continue;
            count += cnt.get(a) * (cnt.get(b) - (a == b ? 1 : 0)) * (cnt.get(c) - (a == c ? 1 : 0) - (b == c ? 1 : 0));
        }
        return (int) count;
    }
}
