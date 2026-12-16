import java.util.*;

class Solution {
    public int[] solve(int[] deadline, int[] profit) {
        int n = profit.length, bestCount = 0, bestProfit = 0;
        for (int mask = 1; mask < (1 << n); mask++) {
            List<Integer> ds = new ArrayList<>();
            int sum = 0;
            for (int j = 0; j < n; j++)
                if ((mask & (1 << j)) != 0) { ds.add(deadline[j]); sum += profit[j]; }
            Collections.sort(ds);
            boolean fits = true;
            for (int k = 0; k < ds.size(); k++) if (ds.get(k) < k + 1) fits = false;
            if (fits && sum > bestProfit) { bestProfit = sum; bestCount = ds.size(); }
        }
        return new int[] { bestCount, bestProfit };
    }
}
