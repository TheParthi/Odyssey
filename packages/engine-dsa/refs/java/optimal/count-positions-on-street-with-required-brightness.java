import java.util.*;

class Solution {
    public int solve(int n, int[][] lights, int[] requirement) {
        int[] diff = new int[n + 1];
        for (int[] l : lights) {
            diff[Math.max(0, l[0] - l[1])]++;
            diff[Math.min(n - 1, l[0] + l[1]) + 1]--;
        }
        int bright = 0, count = 0;
        for (int pos = 0; pos < n; pos++) {
            bright += diff[pos];
            if (bright >= requirement[pos]) count++;
        }
        return count;
    }
}
