import java.util.*;

class Solution {
    public long solve(String s, String t, int flipCost, int swapCost, int crossCost) {
        long a = 0, b = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) != t.charAt(i) && s.charAt(i) == '0') a++;
            else if (s.charAt(i) != t.charAt(i)) b++;
        }
        long pairs = Math.min(a, b);
        long extra = Math.abs(a - b);
        long mixed = pairs * Math.min((long) swapCost, 2L * flipCost);
        long alike = (extra / 2) * Math.min((long) swapCost + crossCost, 2L * flipCost);
        long lone = (extra % 2) * (long) flipCost;
        return mixed + alike + lone;
    }
}
