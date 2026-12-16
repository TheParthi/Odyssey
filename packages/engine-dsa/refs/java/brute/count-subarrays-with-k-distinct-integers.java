import java.util.*;

class Solution {
    public int solve(int[] nums, int k, int m) {
        int n = nums.length, total = 0;
        for (int l = 0; l < n; l++) {
            Map<Integer, Integer> freq = new HashMap<>();
            int atLeastM = 0;
            for (int r = l; r < n; r++) {
                int v = nums[r];
                int c = freq.getOrDefault(v, 0) + 1;
                freq.put(v, c);
                if (c == m) atLeastM++;
                if (freq.size() > k) break;
                if (freq.size() == k && atLeastM == k) total++;
            }
        }
        return total;
    }
}
