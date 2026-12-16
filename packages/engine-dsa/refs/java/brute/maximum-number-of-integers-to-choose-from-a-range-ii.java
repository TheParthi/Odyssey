import java.util.*;

class Solution {
    public int solve(int[] banned, int n, int maxSum) {
        Set<Integer> ban = new HashSet<>();
        for (int b : banned) {
            ban.add(b);
        }
        long sum = 0;
        int count = 0;
        for (int x = 1; x <= n; x++) {
            if (ban.contains(x)) {
                continue;
            }
            if (sum + x > maxSum) {
                break;
            }
            sum += x;
            count++;
        }
        return count;
    }
}
