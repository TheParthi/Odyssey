import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int mx = Integer.MIN_VALUE;
        for (int x : nums) mx = Math.max(mx, x);
        int bits = Math.max(1, 32 - Integer.numberOfLeadingZeros(mx));
        long limit = 1L << ((bits + 1) / 2);
        List<Long> pals = new ArrayList<>();
        for (long h = 1; h < limit; h++) {
            long full = h, odd;
            for (long t = h; t > 0; t >>= 1) full = (full << 1) | (t & 1);
            odd = h;
            for (long t = h >> 1; t > 0; t >>= 1) odd = (odd << 1) | (t & 1);
            pals.add(full);
            pals.add(odd);
        }
        Collections.sort(pals);
        int[] ans = new int[nums.length];
        for (int i = 0; i < nums.length; i++) {
            long x = nums[i];
            int lo = 0, hi = pals.size() - 1;
            while (lo < hi) {
                int mid = (lo + hi) >> 1;
                if (pals.get(mid) < x) lo = mid + 1; else hi = mid;
            }
            long above = pals.get(lo) - x;
            long below = lo > 0 ? x - pals.get(lo - 1) : above;
            ans[i] = (int) Math.min(above, below);
        }
        return ans;
    }
}
