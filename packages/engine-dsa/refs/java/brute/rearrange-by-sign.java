import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        List<Integer> pos = new ArrayList<>(), neg = new ArrayList<>();
        for (int x : nums) (x > 0 ? pos : neg).add(x);
        int[] out = new int[2 * pos.size()];
        for (int i = 0; i < pos.size(); i++) {
            out[2 * i] = pos.get(i);
            out[2 * i + 1] = neg.get(i);
        }
        return out;
    }
}
