import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length();
        int[] first = new int[128], last = new int[128];
        Arrays.fill(first, -1);
        for (int i = 0; i < n; i++) { char c = s.charAt(i); if (first[c] == -1) first[c] = i; last[c] = i; }
        int best = -1;
        for (int i = 0; i < n; i++)
            for (int j = i; j < n; j++) {
                boolean ok = j - i + 1 < n;
                for (int k = i; k <= j && ok; k++) {
                    char c = s.charAt(k);
                    if (first[c] < i || last[c] > j) ok = false;
                }
                if (ok && j - i + 1 > best) best = j - i + 1;
            }
        return best;
    }
}
