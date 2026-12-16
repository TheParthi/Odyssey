import java.util.*;

class Solution {
    public int[] solve(int k, int[] nums, int[] adds) {
        List<Integer> seen = new ArrayList<>();
        for (int x : nums) seen.add(x);
        int[] out = new int[adds.length];
        for (int t = 0; t < adds.length; t++) {
            seen.add(adds[t]);
            List<Integer> sorted = new ArrayList<>(seen);
            sorted.sort(Collections.reverseOrder());
            out[t] = sorted.get(k - 1);
        }
        return out;
    }
}
