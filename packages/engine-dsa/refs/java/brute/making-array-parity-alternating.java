import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        List<List<Integer>> wrongs = new ArrayList<>();
        wrongs.add(new ArrayList<>());
        wrongs.add(new ArrayList<>());
        for (int i = 0; i < n; i++) wrongs.get(Math.abs(nums[i] % 2) == i % 2 ? 1 : 0).add(i);
        int ops = Math.min(wrongs.get(0).size(), wrongs.get(1).size());
        int range = Integer.MAX_VALUE;
        for (List<Integer> wrong : wrongs) {
            if (wrong.size() != ops) continue;
            for (int mask = 0; mask < (1 << wrong.size()); mask++) {
                int[] b = nums.clone();
                for (int k = 0; k < wrong.size(); k++) b[wrong.get(k)] += ((mask >> k) & 1) == 1 ? 1 : -1;
                int hi = Integer.MIN_VALUE, lo = Integer.MAX_VALUE;
                for (int x : b) {
                    hi = Math.max(hi, x);
                    lo = Math.min(lo, x);
                }
                range = Math.min(range, hi - lo);
            }
        }
        return new int[] {ops, range};
    }
}
