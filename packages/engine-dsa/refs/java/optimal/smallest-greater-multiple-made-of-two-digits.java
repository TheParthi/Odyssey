import java.util.*;

class Solution {
    public int solve(int k, int digit1, int digit2) {
        int[] ds = digit1 == digit2 ? new int[] { digit1 } : new int[] { Math.min(digit1, digit2), Math.max(digit1, digit2) };
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        Set<Integer> seen = new HashSet<>();
        for (int d : ds) if (d > 0) queue.add(d);
        while (!queue.isEmpty()) {
            int x = queue.poll();
            if (x > k && x % k == 0) return x;
            for (int d : ds) {
                int y = x * 10 + d;
                if (y > 99999) break;
                if (y > k && seen.contains(y % k)) continue;
                if (y > k) seen.add(y % k);
                queue.add(y);
            }
        }
        return -1;
    }
}
