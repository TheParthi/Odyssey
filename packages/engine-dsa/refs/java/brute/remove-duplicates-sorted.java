import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        List<Integer> out = new ArrayList<>();
        for (int x : nums) if (!out.contains(x)) out.add(x);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
