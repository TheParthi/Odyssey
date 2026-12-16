import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        Set<Integer> seen = new HashSet<>();
        List<Integer> twice = new ArrayList<>();
        for (int x : nums) {
            if (seen.contains(x)) twice.add(x);
            else seen.add(x);
        }
        int[] out = new int[twice.size()];
        for (int i = 0; i < out.length; i++) out[i] = twice.get(i);
        return out;
    }
}
