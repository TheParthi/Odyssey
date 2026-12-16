import java.util.*;

class Solution {
    public int solve(String s) {
        List<Integer> lens = new ArrayList<>();
        int i = 0;
        while (i < s.length()) {
            int j = i;
            while (j < s.length() && s.charAt(j) == s.charAt(i)) j++;
            lens.add(j - i);
            i = j;
        }
        int best = 0;
        for (int a : lens) {
            int same = 0;
            for (int b : lens) if (b == a) same++;
            best = Math.max(best, same);
        }
        return best;
    }
}
