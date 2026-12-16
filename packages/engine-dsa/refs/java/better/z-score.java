import java.util.*;

class Solution {
    public int solve(int[] marks, int k) {
        int[] sorted = marks.clone();
        Arrays.sort(sorted);
        int n = sorted.length;
        int[] desc = new int[n];
        for (int i = 0; i < n; i++) desc[i] = sorted[n - 1 - i];
        int x = 0;
        while (x < n && desc[x] >= (x + 1) * k) x += 1;
        return x;
    }
}
