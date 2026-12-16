import java.util.*;

class Solution {
    public int solve(int[] stalls, int cows) {
        int[] s = stalls.clone();
        Arrays.sort(s);
        int best = 0;
        for (int d = 1; d <= s[s.length - 1] - s[0]; d++) {
            int placed = 1, last = s[0];
            for (int i = 1; i < s.length; i++)
                if (s[i] - last >= d) {
                    placed++;
                    last = s[i];
                }
            if (placed < cows) break;
            best = d;
        }
        return best;
    }
}
