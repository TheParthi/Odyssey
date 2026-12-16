import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        Map<Integer, Integer> count = new HashMap<>();
        List<Integer> res = new ArrayList<>();
        int need = nums.length / 3 + 1;
        for (int x : nums) if (count.merge(x, 1, Integer::sum) == need) res.add(x);
        Collections.sort(res);
        return res.stream().mapToInt(Integer::intValue).toArray();
    }
}
