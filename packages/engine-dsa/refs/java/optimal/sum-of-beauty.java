import java.util.*;

class Solution {
    public int solve(String s) {
        int total = 0;
        for (int i = 0; i < s.length(); i++) {
            int[] freq = new int[26];
            for (int j = i; j < s.length(); j++) {
                freq[s.charAt(j) - 'a']++;
                int mx = 0, mn = Integer.MAX_VALUE;
                for (int f : freq) if (f > 0) { mx = Math.max(mx, f); mn = Math.min(mn, f); }
                total += mx - mn;
            }
        }
        return total;
    }
}
