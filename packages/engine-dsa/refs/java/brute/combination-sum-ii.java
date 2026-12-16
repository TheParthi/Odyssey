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

    public int[][] solve(int[] candidates, int target) {
        int[] a = candidates.clone();
        Arrays.sort(a);
        Set<String> seen = new HashSet<>();
        List<int[]> out = new ArrayList<>();
        for (long mask = 0; mask < (1L << a.length); mask++) {
            int cnt = Long.bitCount(mask), t = 0;
            int[] pick = new int[cnt];
            long sum = 0;
            for (int k = 0; k < a.length; k++)
                if (((mask >> k) & 1) == 1) {
                    pick[t++] = a[k];
                    sum += a[k];
                }
            if (sum != target) continue;
            if (seen.add(join(pick))) out.add(pick);
        }
        out.sort(Comparator.comparing(Solution::join));
        return out.toArray(new int[0][]);
    }
}
