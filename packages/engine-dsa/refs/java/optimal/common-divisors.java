import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int top = 0;
        for (int x : nums) top = Math.max(top, x);
        int[] cnt = new int[top + 1];
        for (int x : nums) cnt[x]++;
        int g = top + 1, hits = 0;
        while (hits < 2) {
            g--;
            hits = 0;
            for (int m = g; m <= top; m += g) hits += cnt[m];
        }
        return g;
    }
}
