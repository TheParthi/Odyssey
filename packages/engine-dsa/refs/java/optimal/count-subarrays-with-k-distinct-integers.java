import java.util.*;

class Solution {
    public int solve(int[] nums, int k, int m) {
        int n = nums.length;
        Map<Integer, List<Integer>> pos = new HashMap<>();
        Map<Integer, Integer> inBig = new HashMap<>(), inSmall = new HashMap<>();
        int lo = 0, mid = 0;
        long total = 0;
        for (int r = 0; r < n; r++) {
            int v = nums[r];
            pos.computeIfAbsent(v, z -> new ArrayList<>()).add(r);
            inBig.merge(v, 1, Integer::sum);
            inSmall.merge(v, 1, Integer::sum);
            while (inBig.size() > k) {
                int u = nums[lo++];
                if (inBig.merge(u, -1, Integer::sum) == 0) inBig.remove(u);
            }
            while (inSmall.size() > k - 1) {
                int u = nums[mid++];
                if (inSmall.merge(u, -1, Integer::sum) == 0) inSmall.remove(u);
            }
            if (inBig.size() < k) continue;
            int limit = mid - 1;
            for (int u : inBig.keySet()) {
                List<Integer> p = pos.get(u);
                limit = Math.min(limit, p.size() >= m ? p.get(p.size() - m) : -1);
            }
            if (limit >= lo) total += limit - lo + 1;
        }
        return (int) total;
    }
}
