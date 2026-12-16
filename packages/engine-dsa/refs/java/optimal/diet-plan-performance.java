import java.util.*;

class Solution {
    public int solve(int[] calories, int k, int lower, int upper) {
        int points = 0;
        long total = 0;
        for (int i = 0; i < calories.length; i++) {
            total += calories[i];
            if (i >= k) total -= calories[i - k];
            if (i < k - 1) continue;
            if (total < lower) points--;
            else if (total > upper) points++;
        }
        return points;
    }
}
