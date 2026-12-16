import java.util.*;

class Solution {
    public int[][] solve(int n, int[][] ranges) {
        int[][] sorted = new int[ranges.length][];
        for (int i = 0; i < ranges.length; i++) sorted[i] = new int[] { ranges[i][0], ranges[i][1] };
        Arrays.sort(sorted, (a, b) -> Integer.compare(a[0], b[0]));
        List<int[]> out = new ArrayList<>();
        int last = -1;
        for (int[] r : sorted) {
            if (r[0] > last + 1) out.add(new int[] { last + 1, r[0] - 1 });
            last = Math.max(last, r[1]);
        }
        if (last < n - 1) out.add(new int[] { last + 1, n - 1 });
        return out.toArray(new int[0][]);
    }
}
