import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int x : nums) count.merge(x, 1, Integer::sum);
        List<Integer> all = new ArrayList<>(count.keySet());
        all.sort((p, q) -> !count.get(q).equals(count.get(p)) ? Integer.compare(count.get(q), count.get(p)) : Integer.compare(p, q));
        int cnt = Math.min(k, all.size());
        int[] out = new int[cnt];
        for (int i = 0; i < cnt; i++) out[i] = all.get(i);
        return out;
    }
}
