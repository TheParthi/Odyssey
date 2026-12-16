import java.util.*;

class Solution {
    public int solve(int[][] intervals, int k) {
        int[][] sorted = intervals.clone();
        Arrays.sort(sorted, (a, b) -> Integer.compare(a[0], b[0]));
        List<long[]> groups = new ArrayList<>();
        for (int[] s : sorted) {
            if (!groups.isEmpty() && s[0] <= groups.get(groups.size() - 1)[1]) {
                long[] g = groups.get(groups.size() - 1);
                g[1] = Math.max(g[1], s[1]);
            } else groups.add(new long[] { s[0], s[1] });
        }
        int most = 0, j = 0;
        for (int i = 0; i < groups.size(); i++) {
            while (j + 1 < groups.size() && groups.get(j + 1)[0] <= groups.get(i)[1] + k) j++;
            most = Math.max(most, j - i);
        }
        return groups.size() - most;
    }
}
