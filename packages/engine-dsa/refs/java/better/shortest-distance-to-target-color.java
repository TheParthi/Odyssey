import java.util.*;

class Solution {
    public int[] solve(int[] colors, int[][] queries) {
        List<List<Integer>> pos = new ArrayList<>();
        for (int c = 0; c < 4; c++) {
            pos.add(new ArrayList<>());
        }
        for (int j = 0; j < colors.length; j++) {
            pos.get(colors[j]).add(j);
        }
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int i = queries[q][0];
            int c = queries[q][1];
            List<Integer> list = pos.get(c);
            int lo = 0;
            int hi = list.size();
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                if (list.get(mid) < i) {
                    lo = mid + 1;
                } else {
                    hi = mid;
                }
            }
            int best = -1;
            if (lo < list.size()) {
                best = list.get(lo) - i;
            }
            if (lo > 0 && (best == -1 || i - list.get(lo - 1) < best)) {
                best = i - list.get(lo - 1);
            }
            ans[q] = best;
        }
        return ans;
    }
}
