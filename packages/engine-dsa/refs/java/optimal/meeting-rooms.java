import java.util.*;

class Solution {
    public boolean solve(int[][] intervals) {
        int[][] s = intervals.clone();
        Arrays.sort(s, (a, b) -> Integer.compare(a[0], b[0]));
        for (int i = 1; i < s.length; i++) if (s[i][0] < s[i - 1][1]) return false;
        return true;
    }
}
