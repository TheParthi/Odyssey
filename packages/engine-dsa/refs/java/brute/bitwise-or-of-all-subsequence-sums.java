import java.util.*;

class Solution {
    public int solve(int[] nums) {
        List<Long> sums = new ArrayList<>();
        sums.add(0L);
        for (int x : nums) {
            int sz = sums.size();
            for (int i = 0; i < sz; i++) sums.add(sums.get(i) + x);
        }
        long ans = 0;
        for (long s : sums) ans |= s;
        return (int) ans;
    }
}
