import java.util.*;

class Solution {
    public String solve(String s) {
        for (int end = s.length(); end > 1; end--) {
            int lo = 0, hi = end - 1;
            while (lo < hi && s.charAt(lo) == s.charAt(hi)) {
                lo++;
                hi--;
            }
            if (lo >= hi) return new StringBuilder(s.substring(end)).reverse().toString() + s;
        }
        return new StringBuilder(s.length() > 0 ? s.substring(1) : "").reverse().toString() + s;
    }
}
