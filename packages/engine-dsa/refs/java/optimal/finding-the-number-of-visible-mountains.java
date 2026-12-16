import java.util.*;

class Solution {
    public int solve(int[][] peaks) {
        int n = peaks.length;
        long[][] sp = new long[n][2];
        for (int i = 0; i < n; i++) { sp[i][0] = (long) peaks[i][0] - peaks[i][1]; sp[i][1] = (long) peaks[i][0] + peaks[i][1]; }
        Arrays.sort(sp, (a, b) -> a[0] != b[0] ? Long.compare(a[0], b[0]) : Long.compare(b[1], a[1]));
        int count = 0;
        long reach = 0;
        for (int i = 0; i < n; i++) {
            boolean same = i > 0 && sp[i - 1][0] == sp[i][0] && sp[i - 1][1] == sp[i][1];
            boolean dup = same || (i + 1 < n && sp[i + 1][0] == sp[i][0] && sp[i + 1][1] == sp[i][1]);
            if (sp[i][1] > reach) { reach = sp[i][1]; if (!dup) count++; }
        }
        return count;
    }
}
