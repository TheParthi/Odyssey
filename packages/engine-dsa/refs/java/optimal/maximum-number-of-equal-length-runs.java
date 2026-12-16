import java.util.*;

class Solution {
    public int solve(String s) {
        Map<Integer, Integer> freq = new HashMap<>();
        int best = 0;
        for (int i = 0; i < s.length(); ) {
            int j = i;
            while (j < s.length() && s.charAt(j) == s.charAt(i)) j++;
            best = Math.max(best, freq.merge(j - i, 1, Integer::sum));
            i = j;
        }
        return best;
    }
}
