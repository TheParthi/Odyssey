import java.util.*;

class Solution {
    public int solve(String source, String target) {
        int m = source.length(), n = target.length(), pieces = 0, j = 0;
        while (j < n) {
            int start = j;
            for (int i = 0; i < m && j < n; i++) if (source.charAt(i) == target.charAt(j)) j++;
            if (j == start) return -1;
            pieces++;
        }
        return pieces;
    }
}
