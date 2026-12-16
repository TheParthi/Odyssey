import java.util.*;

class Solution {
    private static String join(int[] p) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < p.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(p[i]);
        }
        return sb.toString();
    }

    public int[][] solve(int k, int n) {
        List<int[]> out = new ArrayList<>();
        for (int mask = 0; mask < 512; mask++) {
            if (Integer.bitCount(mask) != k) continue;
            int[] pick = new int[k];
            int t = 0, sum = 0;
            for (int d = 1; d <= 9; d++)
                if ((mask & (1 << (d - 1))) != 0) {
                    pick[t++] = d;
                    sum += d;
                }
            if (sum == n) out.add(pick);
        }
        out.sort(Comparator.comparing(Solution::join));
        return out.toArray(new int[0][]);
    }
}
