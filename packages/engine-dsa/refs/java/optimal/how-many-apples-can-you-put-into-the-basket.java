import java.util.*;

class Solution {
    public int solve(int[] weight) {
        int[] w = weight.clone();
        Arrays.sort(w);
        int total = 0, count = 0;
        for (int x : w) {
            total += x;
            if (total > 5000) break;
            count++;
        }
        return count;
    }
}
