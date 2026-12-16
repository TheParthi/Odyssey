import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int v : nums) count.merge(v, 1, Integer::sum);
        List<Integer> out = new ArrayList<>();
        for (Map.Entry<Integer, Integer> e : count.entrySet()) if (e.getValue() == 1) out.add(e.getKey());
        Collections.sort(out);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
