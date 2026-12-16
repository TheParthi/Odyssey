import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        List<Integer> rest = new ArrayList<>();
        for (int x : nums) rest.add(x);
        int[] out = new int[nums.length];
        int o = 0;
        while (!rest.isEmpty()) {
            int m = 0;
            for (int k = 1; k < rest.size(); k++) if (rest.get(k) < rest.get(m)) m = k;
            out[o++] = rest.remove(m);
        }
        return out;
    }
}
