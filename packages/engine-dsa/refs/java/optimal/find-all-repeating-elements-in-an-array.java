import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        Map<Integer, Integer> freq = new HashMap<>();
        for (int x : nums) freq.merge(x, 1, Integer::sum);
        List<Integer> out = new ArrayList<>();
        for (int x : nums) {
            if (freq.get(x) > 1) {
                out.add(x);
                freq.put(x, 0);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
