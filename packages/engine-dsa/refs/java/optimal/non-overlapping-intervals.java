import java.util.*;

class Solution {
    public int solve(int[][] intervals) {
        int[][] order = intervals.clone();
        Arrays.sort(order, (a, b) -> Integer.compare(a[1], b[1]));
        int kept = 0;
        long freeFrom = Long.MIN_VALUE;
        for (int[] iv : order) {
            if (iv[0] >= freeFrom) {
                kept++;
                freeFrom = iv[1];
            }
        }
        return intervals.length - kept;
    }
}