import java.util.*;

class Solution {
    public int solve(int[] people, int limit) {
        int n = people.length;
        int[] w = people.clone();
        Arrays.sort(w);
        for (int l = 0, r = n - 1; l < r; l++, r--) { int t = w[l]; w[l] = w[r]; w[r] = t; }
        boolean[] used = new boolean[n];
        int boats = 0;
        for (int i = 0; i < n; i++) {
            if (used[i]) continue;
            used[i] = true;
            boats++;
            for (int j = i + 1; j < n; j++) {
                if (!used[j] && w[i] + w[j] <= limit) { used[j] = true; break; }
            }
        }
        return boats;
    }
}
