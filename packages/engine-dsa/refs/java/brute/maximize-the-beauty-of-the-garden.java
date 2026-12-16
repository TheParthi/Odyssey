import java.util.*;

class Solution {
    public int solve(int[] flowers) {
        long best = Long.MIN_VALUE;
        int n = flowers.length;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                if (flowers[i] == flowers[j]) {
                    long sum = (long) flowers[i] + flowers[j];
                    for (int m = i + 1; m < j; m++) sum += Math.max(flowers[m], 0);
                    best = Math.max(best, sum);
                }
            }
        }
        return (int) best;
    }
}
