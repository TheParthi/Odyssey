import java.util.*;

class Solution {
    public int solve(int k, String s) {
        String pattern = "RGB";
        int best = k;
        for (int shift = 0; shift < 3; shift++) {
            int wrong = 0;
            for (int i = 0; i < s.length(); i++) {
                if (s.charAt(i) != pattern.charAt((i + shift) % 3)) wrong++;
                if (i >= k && s.charAt(i - k) != pattern.charAt((i - k + shift) % 3)) wrong--;
                if (i >= k - 1) best = Math.min(best, wrong);
            }
        }
        return best;
    }
}
